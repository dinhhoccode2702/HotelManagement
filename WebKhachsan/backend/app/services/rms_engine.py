import math
import numpy as np
from scipy.special import ndtri

from app.core.config import HORIZON_DAYS
from app.domain.schemas import (
    CurvePoint,
    HotelDatasetProfile,
    HotelState,
    PolicyId,
    RmsDecision,
    SegmentDecision,
    SegmentId,
)

POLICY_LABELS: dict[PolicyId, str] = {
    "fcfs": "FCFS",
    "littlewood": "Littlewood",
    "emsrb": "EMSR-b",
    "dp": "Quy hoạch động",
    "dp_pricing": "QHĐ + Định giá động",
}

POLICY_PRICING_MODES: dict[PolicyId, str] = {
    "fcfs": "Giá cố định",
    "littlewood": "Giá cố định",
    "emsrb": "Giá cố định",
    "dp": "Giá cố định",
    "dp_pricing": "Giá động r*",
}


def get_expected_remaining_demand(
    profile: HotelDatasetProfile,
    segment_id: SegmentId,
    days_left: int,
    demand_scale: float = 1.0,
) -> float:
    d = max(1, min(HORIZON_DAYS, days_left))
    arr = profile.daily_lambdas[segment_id][:d]
    return float(sum(arr) * demand_scale)


def get_daily_lambda(
    profile: HotelDatasetProfile,
    segment_id: SegmentId,
    days_left: int,
    demand_scale: float = 1.0,
) -> float:
    d = max(1, min(HORIZON_DAYS, days_left))
    return float(profile.daily_lambdas[segment_id][d - 1] * demand_scale)


def solve_littlewood(
    profile: HotelDatasetProfile,
    remaining_rooms: int,
    days_left: int,
    demand_scale: float,
) -> tuple[int, int, float, float]:
    segs = profile.segments  # sorted descending by net_price
    high = segs[0]
    mu1 = get_expected_remaining_demand(profile, high.id, days_left, demand_scale)
    sigma1 = math.sqrt(max(0.25, mu1))

    low_dem = 0.0
    low_rev = 0.0
    for seg in segs[1:]:
        d = get_expected_remaining_demand(profile, seg.id, days_left, demand_scale)
        low_dem += d
        low_rev += d * seg.net_price

    p1 = high.net_price
    p2 = (low_rev / low_dem) if low_dem > 0 else segs[-1].net_price
    prob = float(np.clip(1.0 - p2 / max(0.01, p1), 0.01, 0.99))
    y1 = max(0, int(round(mu1 + sigma1 * float(ndtri(prob)))))
    bl_low = max(0, remaining_rooms - y1)
    return y1, bl_low, p1, p2


def solve_emsrb(
    profile: HotelDatasetProfile,
    remaining_rooms: int,
    days_left: int,
    demand_scale: float,
) -> tuple[dict[SegmentId, int], dict[SegmentId, int]]:
    segs = profile.segments
    means = [
        get_expected_remaining_demand(profile, s.id, days_left, demand_scale)
        for s in segs
    ]
    prices = [s.net_price for s in segs]

    protection: dict[SegmentId, int] = {s.id: 0 for s in segs}
    booking_limits: dict[SegmentId, int] = {s.id: remaining_rooms for s in segs}

    cum_dem = 0.0
    cum_rev = 0.0
    prev_y = 0

    for j in range(len(segs) - 1):
        cum_dem += means[j]
        cum_rev += means[j] * prices[j]
        p_bar = (cum_rev / cum_dem) if cum_dem > 0 else prices[j]
        sigma_bar = math.sqrt(max(0.25, cum_dem))
        next_price = prices[j + 1]

        prob = float(np.clip(1.0 - next_price / max(0.01, p_bar), 0.01, 0.99))
        yj = max(prev_y, int(round(cum_dem + sigma_bar * float(ndtri(prob)))))
        prev_y = yj

        next_id = segs[j + 1].id
        protection[next_id] = yj
        booking_limits[next_id] = max(0, remaining_rooms - yj)

    return protection, booking_limits


def compute_optimal_multiplier(
    net_price: float,
    delta: float,
    elasticity: float,
    occupancy_bias: float = 0.0,
) -> float:
    eps = max(0.25, elasticity)
    r_min = 0.85 if occupancy_bias > 0 else 1.0
    eff_delta = max(0.0, delta - occupancy_bias)
    r_star = 1.0 / eps + eff_delta / max(0.01, net_price)
    return round(float(np.clip(r_star, r_min, 2.0)), 2)


def solve_dp_table(
    profile: HotelDatasetProfile,
    max_rooms: int,
    demand_scale: float,
    dynamic_pricing: bool,
    elasticity: float = 1.0,
    occupancy_bias: float = 0.0,
) -> tuple[np.ndarray, np.ndarray]:
    """
    Vectorized backward induction from T-1 to T-30.
    Returns V[days_left, x] and Delta[days_left, x].
    """
    V = np.zeros((HORIZON_DAYS + 1, max_rooms + 1), dtype=np.float64)
    Delta = np.zeros((HORIZON_DAYS + 1, max_rooms + 1), dtype=np.float64)

    prev_v = np.zeros(max_rooms + 1, dtype=np.float64)
    prices = np.array([s.net_price for s in profile.segments], dtype=np.float64)
    seg_ids = [s.id for s in profile.segments]

    eps = max(0.25, elasticity)
    r_min = 0.85 if occupancy_bias > 0 else 1.0
    r_max = 2.0

    for d in range(1, HORIZON_DAYS + 1):
        lambdas = np.array(
            [get_daily_lambda(profile, sid, d, demand_scale) for sid in seg_ids],
            dtype=np.float64,
        )
        total_lam = float(lambdas.sum())
        sub_steps = max(4, int(math.ceil(total_lam * 1.35)))
        lam_slice = lambdas / sub_steps

        for _ in range(sub_steps):
            delta_vec = np.maximum(0.0, prev_v[1:] - prev_v[:-1])  # shape (max_rooms,)
            eff_delta = np.maximum(0.0, delta_vec - occupancy_bias)  # shape (max_rooms,)

            if not dynamic_pricing:
                # prices[:, None] shape (5, 1), eff_delta[None, :] shape (1, max_rooms)
                accept_mask = prices[:, None] >= eff_delta[None, :]
                margins = (prices[:, None] - delta_vec[None, :]) * accept_mask
                expected_gain = (lam_slice[:, None] * margins).sum(axis=0)
            else:
                r_star = np.clip(
                    1.0 / eps + eff_delta[None, :] / prices[:, None], r_min, r_max
                )
                adj_prob = lam_slice[:, None] * np.exp(-eps * (r_star - 1.0))
                margins = np.maximum(0.0, r_star * prices[:, None] - delta_vec[None, :])
                expected_gain = (adj_prob * margins).sum(axis=0)

            curr_v = np.zeros(max_rooms + 1, dtype=np.float64)
            curr_v[1:] = prev_v[1:] + expected_gain
            prev_v = curr_v

        V[d] = prev_v
        Delta[d, 1:] = np.maximum(0.0, prev_v[1:] - prev_v[:-1])

    return V, Delta


def evaluate_rms_decision(
    profile: HotelDatasetProfile,
    state: HotelState,
    dp_static: tuple[np.ndarray, np.ndarray] | None = None,
    dp_pricing: tuple[np.ndarray, np.ndarray] | None = None,
) -> RmsDecision:
    x = max(0, min(state.total_rooms, int(state.remaining_rooms)))
    d = max(1, min(HORIZON_DAYS, int(state.days_left)))

    if dp_static is None:
        dp_static = solve_dp_table(
            profile, state.total_rooms, state.demand_scale, False, state.elasticity, state.occupancy_bias
        )
    if dp_pricing is None:
        dp_pricing = solve_dp_table(
            profile, state.total_rooms, state.demand_scale, True, state.elasticity, state.occupancy_bias
        )

    active_v, active_delta = dp_pricing if state.active_policy == "dp_pricing" else dp_static
    fallback_shadow = round(float(profile.segments[0].net_price * 5.0), 0)
    shadow_price = round(float(active_delta[d, x]), 2) if x > 0 else fallback_shadow
    expected_future_rev = round(float(active_v[d, x]), 2)
    eff_threshold = max(0.0, shadow_price - state.occupancy_bias)

    y1_lw, bl_low_lw, _, _ = solve_littlewood(profile, x, d, state.demand_scale)
    emsrb_prot, emsrb_bl = solve_emsrb(profile, x, d, state.demand_scale)

    seg_decisions: list[SegmentDecision] = []
    highest_id = profile.segments[0].id

    for seg in profile.segments:
        exp_dem = round(get_expected_remaining_demand(profile, seg.id, d, state.demand_scale), 2)
        prot_lvl: int | None = None
        bl = x
        is_open = x > 0
        reason = "Còn phòng trống"
        mult = 1.0

        if x == 0:
            is_open = False
            bl = 0
            reason = "Hết phòng trống (0 phòng)"
        else:
            if state.active_policy == "fcfs":
                is_open = True
                bl = x
                reason = "FCFS: còn phòng là nhận"
            elif state.active_policy == "littlewood":
                if seg.id == highest_id:
                    prot_lvl = 0
                    bl = x
                    is_open = True
                    reason = f"Hạng cao nhất (giữ {y1_lw} phòng)"
                else:
                    prot_lvl = y1_lw
                    bl = bl_low_lw
                    is_open = bl > 0
                    reason = (
                        f"Còn {x} > y₁ ({y1_lw} phòng giữ)"
                        if is_open
                        else f"Chạm ngưỡng giữ {y1_lw} phòng cho {profile.segments[0].short_name}"
                    )
            elif state.active_policy == "emsrb":
                prot_lvl = emsrb_prot[seg.id]
                bl = emsrb_bl[seg.id]
                is_open = bl > 0
                reason = (
                    f"Hạn ngạch còn {bl} phòng (y = {prot_lvl})"
                    if is_open
                    else f"Chạm hạn ngạch bảo vệ (y = {prot_lvl} ≥ {x})"
                )
            elif state.active_policy == "dp":
                is_open = seg.net_price >= eff_threshold
                bl_cnt = 0
                for k in range(x, 0, -1):
                    if seg.net_price >= max(0.0, float(dp_static[1][d, k]) - state.occupancy_bias):
                        bl_cnt += 1
                    else:
                        break
                bl = bl_cnt
                reason = (
                    f"Thực nhận {seg.net_price:.1f} ≥ Δ ({eff_threshold:.1f})"
                    if is_open
                    else f"Khóa: {seg.net_price:.1f} < giá sàn Δ ({eff_threshold:.1f})"
                )
            elif state.active_policy == "dp_pricing":
                mult = compute_optimal_multiplier(
                    seg.net_price, shadow_price, state.elasticity, state.occupancy_bias
                )
                dyn_net = round(seg.net_price * mult, 2)
                is_fixed = seg.id in ("groups", "offline_ta", "corporate")
                if is_fixed and seg.net_price < eff_threshold:
                    is_open = False
                    bl = 0
                    mult = 1.0
                    reason = f"Khóa hợp đồng {seg.net_price:.1f} < Δ ({eff_threshold:.1f})"
                else:
                    is_open = dyn_net >= eff_threshold
                    bl_cnt = 0
                    for k in range(x, 0, -1):
                        dk = max(0.0, float(dp_pricing[1][d, k]) - state.occupancy_bias)
                        if (seg.net_price >= dk) if is_fixed else True:
                            bl_cnt += 1
                        else:
                            break
                    bl = bl_cnt
                    if mult > 1.01:
                        reason = f"Mở bán · tăng giá ×{mult:.2f} (Δ={shadow_price:.1f})"
                    elif mult < 0.99:
                        reason = f"Mở bán · kích cầu ×{mult:.2f}"
                    else:
                        reason = "Mở bán giá gốc ×1.00"

        dyn_net_price = round(seg.net_price * mult, 2)
        dyn_retail_price = round(
            dyn_net_price / (1.0 - seg.commission) if seg.commission > 0 else dyn_net_price, 2
        )

        seg_decisions.append(
            SegmentDecision(
                segment_id=seg.id,
                name=seg.name,
                short_name=seg.short_name,
                base_net_price=seg.net_price,
                base_retail_price=seg.retail_price,
                commission=seg.commission,
                expected_remaining_demand=exp_dem,
                protection_level=prot_lvl,
                booking_limit=bl,
                is_open=is_open,
                reason=reason,
                multiplier=mult,
                dynamic_net_price=dyn_net_price,
                dynamic_retail_price=dyn_retail_price,
            )
        )

    seg_by_id = {s.id: s for s in profile.segments}
    curve_limit = min(state.total_rooms, 120)
    curve: list[CurvePoint] = []
    for k in range(1, curve_limit + 1):
        dk = round(float(active_delta[d, k]), 2)
        is_dp_p = state.active_policy == "dp_pricing"
        curve.append(
            CurvePoint(
                remaining_rooms=k,
                delta=dk,
                direct_multiplier=(
                    compute_optimal_multiplier(
                        seg_by_id["direct"].net_price, dk, state.elasticity, state.occupancy_bias
                    )
                    if is_dp_p
                    else 1.0
                ),
                online_ta_multiplier=(
                    compute_optimal_multiplier(
                        seg_by_id["online_ta"].net_price, dk, state.elasticity, state.occupancy_bias
                    )
                    if is_dp_p
                    else 1.0
                ),
                corporate_multiplier=(
                    compute_optimal_multiplier(
                        seg_by_id["corporate"].net_price, dk, state.elasticity, state.occupancy_bias
                    )
                    if is_dp_p
                    else 1.0
                ),
            )
        )

    open_cnt = sum(1 for s in seg_decisions if s.is_open)
    closed_cnt = len(seg_decisions) - open_cnt
    ota_dec = next((s for s in seg_decisions if s.segment_id == "online_ta"), seg_decisions[0])
    direct_dec = next((s for s in seg_decisions if s.segment_id == "direct"), seg_decisions[0])
    headline_mult = ota_dec.multiplier

    closed_names = [s.short_name for s in seg_decisions if not s.is_open]
    cmd1 = (
        "Mở bán tất cả 5 phân khúc (chưa chạm hạn ngạch)"
        if not closed_names
        else f"Khóa tự động: {', '.join(closed_names)} (giữ {x} phòng cho kênh giá cao)"
    )
    cmd2 = (
        f"Áp hệ số giá động ×{headline_mult:.2f} trên OTA (Direct ×{direct_dec.multiplier:.2f})"
        if state.active_policy == "dp_pricing"
        else "Giữ nguyên giá gốc (×1.00) — mô hình giá cố định"
    )

    return RmsDecision(
        dataset_id=profile.id,
        policy=state.active_policy,
        policy_label=POLICY_LABELS[state.active_policy],
        shadow_price=shadow_price,
        expected_future_revenue=expected_future_rev,
        headline_multiplier=headline_mult,
        open_segments_count=open_cnt,
        closed_segments_count=closed_cnt,
        segments=seg_decisions,
        curve=curve,
        summary_command_1=cmd1,
        summary_command_2=cmd2,
    )
