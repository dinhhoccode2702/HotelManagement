import math
import time
import numpy as np

from app.core.config import HORIZON_DAYS
from app.domain.schemas import (
    HotelDatasetProfile,
    PolicyId,
    PolicySimResult,
    SegmentId,
    SimulationRequest,
    SimulationResponse,
    TradeoffPoint,
)
from app.services.rms_engine import (
    POLICY_LABELS,
    POLICY_PRICING_MODES,
    compute_optimal_multiplier,
    get_daily_lambda,
    solve_dp_table,
    solve_emsrb,
    solve_littlewood,
)


def run_monte_carlo(
    profile: HotelDatasetProfile,
    req: SimulationRequest,
) -> list[PolicySimResult]:
    capacity = req.capacity if req.capacity is not None else profile.capacity
    sold_ratio = (
        req.initial_sold_ratio
        if req.initial_sold_ratio is not None
        else profile.pre_t30_ratio
    )
    base_sold = round(capacity * sold_ratio)
    sold_std = max(6, round(24 * (capacity / 225.0)))

    rng = np.random.default_rng(req.seed)
    _, dp_static_delta = solve_dp_table(
        profile, capacity, req.demand_scale, False, req.elasticity, req.occupancy_bias
    )
    _, dp_pricing_delta = solve_dp_table(
        profile, capacity, req.demand_scale, True, req.elasticity, req.occupancy_bias
    )

    segs = profile.segments
    seg_by_id = {s.id: s for s in segs}
    seg_index = {s.id: idx for idx, s in enumerate(segs)}
    max_boost = math.exp(req.elasticity * 0.15) if req.occupancy_bias > 0 else 1.0

    lw_y1_by_day: dict[int, int] = {}
    emsrb_prot_by_day: dict[int, dict[SegmentId, int]] = {}
    for d in range(1, HORIZON_DAYS + 1):
        y1, _, _, _ = solve_littlewood(profile, capacity, d, req.demand_scale)
        lw_y1_by_day[d] = y1
        prot, _ = solve_emsrb(profile, capacity, d, req.demand_scale)
        emsrb_prot_by_day[d] = prot

    night_initial_sold: list[int] = []
    all_streams: list[list[tuple[int, SegmentId, float]]] = []

    for _ in range(req.nights):
        sold_before = int(
            np.clip(
                round(base_sold + rng.normal(0.0, sold_std)),
                round(capacity * 0.35),
                capacity - 5,
            )
        )
        night_initial_sold.append(sold_before)

        events: list[tuple[int, SegmentId, float]] = []
        for d in range(HORIZON_DAYS, 0, -1):
            day_events: list[tuple[int, SegmentId, float]] = []
            for seg in segs:
                lam = get_daily_lambda(profile, seg.id, d, req.demand_scale)
                cnt = int(rng.poisson(lam * max_boost))
                for _ in range(cnt):
                    day_events.append((d, seg.id, float(rng.random())))
            if len(day_events) > 1:
                perm = rng.permutation(len(day_events))
                day_events = [day_events[i] for i in perm]
            events.extend(day_events)
        all_streams.append(events)

    policies: list[PolicyId] = ["fcfs", "littlewood", "emsrb", "dp", "dp_pricing"]
    totals = [{"rev": 0.0, "sold": 0, "rej": 0} for _ in policies]

    for n in range(req.nights):
        stream = all_streams[n]
        init_rem = max(1, capacity - night_initial_sold[n])

        for p_idx, policy in enumerate(policies):
            remaining = init_rem
            night_rev = 0.0
            night_sold = 0
            night_rej = 0

            curr_day = -1
            lw_low = remaining
            emsrb_bl: dict[SegmentId, int] = {}

            for d, sid, u_el in stream:
                if d != curr_day:
                    curr_day = d
                    if policy == "littlewood":
                        lw_low = max(0, remaining - lw_y1_by_day[curr_day])
                    elif policy == "emsrb":
                        prot = emsrb_prot_by_day[curr_day]
                        emsrb_bl = {s.id: max(0, remaining - prot[s.id]) for s in segs}

                if policy != "dp_pricing" and u_el > 1.0 / max_boost:
                    continue

                if remaining <= 0:
                    night_rej += 1
                    continue

                seg = seg_by_id[sid]
                accept = False
                price_paid = seg.net_price

                if policy == "fcfs":
                    accept = True
                elif policy == "littlewood":
                    if sid == segs[0].id:
                        accept = True
                    else:
                        accept = lw_low > 0
                        if accept:
                            lw_low -= 1
                elif policy == "emsrb":
                    bl = emsrb_bl.get(sid, remaining)
                    accept = bl > 0
                    if accept:
                        idx_start = seg_index[sid]
                        for k in range(idx_start, len(segs)):
                            k_id = segs[k].id
                            emsrb_bl[k_id] = max(0, emsrb_bl[k_id] - 1)
                elif policy == "dp":
                    delta = float(dp_static_delta[curr_day, remaining])
                    eff_delta = max(0.0, delta - req.occupancy_bias)
                    accept = seg.net_price >= eff_delta
                elif policy == "dp_pricing":
                    delta = float(dp_pricing_delta[curr_day, remaining])
                    eff_delta = max(0.0, delta - req.occupancy_bias)
                    is_fixed = sid in ("groups", "offline_ta", "corporate")
                    if is_fixed:
                        if u_el > 1.0 / max_boost:
                            continue
                        accept = seg.net_price >= eff_delta
                    else:
                        r_star = compute_optimal_multiplier(
                            seg.net_price, delta, req.elasticity, req.occupancy_bias
                        )
                        prob_buy = min(1.0, math.exp(-req.elasticity * (r_star - 1.0)) / max_boost)
                        if u_el > prob_buy:
                            continue
                        price_paid = seg.net_price * r_star
                        accept = price_paid >= eff_delta

                if accept:
                    remaining -= 1
                    night_sold += 1
                    night_rev += price_paid
                else:
                    night_rej += 1

            totals[p_idx]["rev"] += night_rev
            totals[p_idx]["sold"] += night_sold
            totals[p_idx]["rej"] += night_rej

    fcfs_avg = totals[0]["rev"] / req.nights
    avg_init_sold = sum(night_initial_sold) / req.nights

    results: list[PolicySimResult] = []
    for idx, policy in enumerate(policies):
        avg_rev = totals[idx]["rev"] / req.nights
        avg_sold = totals[idx]["sold"] / req.nights
        occ_pct = ((avg_init_sold + avg_sold) / capacity) * 100.0
        delta_pct = ((avg_rev - fcfs_avg) / fcfs_avg * 100.0) if fcfs_avg > 0 else 0.0
        adr = (avg_rev / avg_sold) if avg_sold > 0 else 0.0

        results.append(
            PolicySimResult(
                policy=policy,
                label=POLICY_LABELS[policy],
                pricing_mode=POLICY_PRICING_MODES[policy],
                avg_last30_revenue=round(avg_rev),
                avg_occupancy_pct=round(occ_pct, 2),
                delta_vs_fcfs_pct=round(delta_pct, 2),
                avg_adr_net=round(adr, 2),
                avg_rejected=round(totals[idx]["rej"] / req.nights, 2),
            )
        )
    return results


def run_frontier(
    profile: HotelDatasetProfile,
    req: SimulationRequest,
) -> list[TradeoffPoint]:
    avg_price = sum(s.net_price for s in profile.segments) / max(1, len(profile.segments))
    biases = [round(avg_price * pct, 0) for pct in (0.0, 0.08, 0.16, 0.28, 0.40, 0.55)]
    labels = [
        "Ưu tiên Doanh thu tối đa",
        "Cân bằng (nghiêng Doanh thu)",
        "Cân bằng trung tính",
        "Nghiêng Lấp đầy",
        "Ưu tiên Lấp đầy cao",
        "Lấp đầy tối đa",
    ]
    sub_nights = min(150, req.nights)
    base_res = run_monte_carlo(
        profile,
        req.model_copy(update={"occupancy_bias": 0.0, "nights": sub_nights}),
    )
    fcfs_rev = base_res[0].avg_last30_revenue

    points: list[TradeoffPoint] = []
    for bias, lbl in zip(biases, labels):
        res = run_monte_carlo(
            profile,
            req.model_copy(update={"occupancy_bias": bias, "nights": sub_nights}),
        )
        dp_p = next(r for r in res if r.policy == "dp_pricing")
        delta_pct = (
            ((dp_p.avg_last30_revenue - fcfs_rev) / fcfs_rev) * 100.0
            if fcfs_rev > 0
            else 0.0
        )
        points.append(
            TradeoffPoint(
                bias=bias,
                label=lbl,
                revenue_delta_pct=round(delta_pct, 2),
                avg_revenue=dp_p.avg_last30_revenue,
                occupancy_pct=dp_p.avg_occupancy_pct,
            )
        )
    return points


def run_full_simulation(
    profile: HotelDatasetProfile,
    req: SimulationRequest,
) -> SimulationResponse:
    t0 = time.perf_counter()
    results = run_monte_carlo(profile, req)
    frontier = run_frontier(profile, req)
    elapsed_ms = round((time.perf_counter() - t0) * 1000)
    cap_used = req.capacity if req.capacity is not None else profile.capacity

    return SimulationResponse(
        dataset_id=profile.id,
        dataset_name=profile.name,
        capacity_used=cap_used,
        elapsed_ms=elapsed_ms,
        results=results,
        frontier=frontier,
    )
