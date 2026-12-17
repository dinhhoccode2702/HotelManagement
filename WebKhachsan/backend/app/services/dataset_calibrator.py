import io
import numpy as np
import pandas as pd

from app.core.config import HORIZON_DAYS
from app.domain.schemas import ChannelConfig, HotelDatasetProfile, SegmentId, SegmentStats

SEGMENT_META: dict[SegmentId, dict] = {
    "direct": {
        "name": "Direct (Đặt trực tiếp)",
        "short_name": "Direct",
        "color": "#4f46e5",
        "description": "Khách đặt qua website riêng hoặc trực tiếp tại khách sạn, không mất hoa hồng.",
        "fallback_price": 3785000.0,
        "fallback_lead": 68.0,
    },
    "online_ta": {
        "name": "Online TA (OTA)",
        "short_name": "Online TA",
        "color": "#0284c7",
        "description": "Booking.com, Agoda, Traveloka. Giá thực nhận đã trừ hoa hồng OTA.",
        "fallback_price": 3113000.0,
        "fallback_lead": 70.0,
    },
    "groups": {
        "name": "Groups (Khách đoàn)",
        "short_name": "Groups",
        "color": "#d97706",
        "description": "Đoàn sự kiện, hội nghị đặt sớm.",
        "fallback_price": 2643000.0,
        "fallback_lead": 124.0,
    },
    "offline_ta": {
        "name": "Offline TA/TO (Đại lý)",
        "short_name": "Offline TA",
        "color": "#ea580c",
        "description": "Công ty lữ hành truyền thống & tour operator, giá hợp đồng.",
        "fallback_price": 2554000.0,
        "fallback_lead": 88.0,
    },
    "corporate": {
        "name": "Corporate (Doanh nghiệp)",
        "short_name": "Corporate",
        "color": "#64748b",
        "description": "Khách công tác đặt sát ngày, giá thỏa thuận doanh nghiệp.",
        "fallback_price": 2452000.0,
        "fallback_lead": 6.0,
    },
}

DEFAULT_CHANNELS: list[ChannelConfig] = [
    ChannelConfig(
        id="web_direct",
        name="Website riêng khách sạn",
        segment_id="direct",
        badge="Direct · 0% phí",
        commission_rate=0.0,
        sync_target="hotel-booking-engine",
    ),
    ChannelConfig(
        id="booking_com",
        name="Booking.com",
        segment_id="online_ta",
        badge="OTA · Hoa hồng",
        commission_rate=0.15,
        sync_target="booking-extranet-api",
    ),
    ChannelConfig(
        id="agoda",
        name="Agoda",
        segment_id="online_ta",
        badge="OTA · Hoa hồng",
        commission_rate=0.15,
        sync_target="agoda-ycs-api",
    ),
    ChannelConfig(
        id="traveloka",
        name="Traveloka",
        segment_id="online_ta",
        badge="OTA · Hoa hồng",
        commission_rate=0.15,
        sync_target="traveloka-tera-api",
    ),
    ChannelConfig(
        id="ta_groups",
        name="Đại lý Lữ hành & Đoàn (TA/TO)",
        segment_id="offline_ta",
        badge="B2B Hợp đồng",
        commission_rate=0.0,
        sync_target="gds-b2b-portal",
    ),
    ChannelConfig(
        id="b2b_corp",
        name="Khách Doanh nghiệp (Corporate)",
        segment_id="corporate",
        badge="Corp Rate",
        commission_rate=0.0,
        sync_target="corporate-ibe",
    ),
]


_MONTH_MAP: dict[str, int] = {
    "january": 1, "jan": 1, "1": 1, "01": 1,
    "february": 2, "feb": 2, "2": 2, "02": 2,
    "march": 3, "mar": 3, "3": 3, "03": 3,
    "april": 4, "apr": 4, "4": 4, "04": 4,
    "may": 5, "5": 5, "05": 5,
    "june": 6, "jun": 6, "6": 6, "06": 6,
    "july": 7, "jul": 7, "7": 7, "07": 7,
    "august": 8, "aug": 8, "8": 8, "08": 8,
    "september": 9, "sep": 9, "sept": 9, "9": 9, "09": 9,
    "october": 10, "oct": 10, "10": 10,
    "november": 11, "nov": 11, "11": 11,
    "december": 12, "dec": 12, "12": 12,
}


def _parse_month_value(raw: object) -> int | None:
    s = str(raw or "").strip().lower()
    if not s or s == "nan":
        return None
    if s in _MONTH_MAP:
        return _MONTH_MAP[s]
    for prefix in ("tháng ", "thang "):
        if s.startswith(prefix):
            s = s[len(prefix):].strip()
    try:
        m = int(float(s))
        return m if 1 <= m <= 12 else None
    except ValueError:
        return None


def _extract_months(df: pd.DataFrame) -> pd.Series | None:
    cols = list(df.columns)
    month_col = _pick_column(cols, ["arrival_date_month", "month", "thang"])
    if month_col:
        parsed = df[month_col].map(_parse_month_value)
        if parsed.notna().any():
            return parsed

    date_col = _pick_column(cols, ["arrival_date", "check_in", "checkin", "date", "ngay_den"])
    if date_col:
        dt = pd.to_datetime(df[date_col], errors="coerce")
        if dt.notna().any():
            return dt.dt.month
    return None


def _pick_column(columns: list[str], candidates: list[str]) -> str | None:
    lower_map = {c.strip().lower(): c for c in columns}
    for cand in candidates:
        if cand in lower_map:
            return lower_map[cand]
    return None


def _normalize_segment(raw: object) -> SegmentId:
    s = str(raw or "").strip().lower()
    if any(k in s for k in ["online", "ota", "booking", "agoda", "traveloka", "expedia"]):
        return "online_ta"
    if any(k in s for k in ["group", "doan", "đoàn", "mice", "event", "hoi nghi"]):
        return "groups"
    if any(k in s for k in ["offline", "ta/to", "tour", "agency", "dai ly", "đại lý"]):
        return "offline_ta"
    if any(k in s for k in ["corp", "b2b", "business", "company", "doanh nghiep", "doanh nghiệp"]):
        return "corporate"
    if any(k in s for k in ["direct", "web", "truc tiep", "trực tiếp", "walk", "complementary"]):
        return "direct"
    return "online_ta"


def calibrate_csv_bytes(
    content: bytes,
    dataset_id: str,
    name: str,
    location: str,
    capacity: int,
    currency: str = "VND",
    ota_commission: float = 0.15,
    source: str = "uploaded",
) -> HotelDatasetProfile:
    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as exc:
        raise ValueError(f"Không đọc được file CSV: {exc}") from exc

    if df.empty:
        raise ValueError("File CSV không có dữ liệu.")

    cols = list(df.columns)
    seg_col = _pick_column(cols, ["market_segment", "segment", "phan_khuc", "channel", "customer_type"])
    price_col = _pick_column(cols, ["adr", "price", "rate", "net_price", "gia", "room_rate"])
    lead_col = _pick_column(cols, ["lead_time", "lead_days", "so_ngay_dat_truoc", "booking_lead_time"])
    cancel_col = _pick_column(cols, ["is_canceled", "canceled", "cancelled", "status"])
    rooms_col = _pick_column(cols, ["rooms", "room_count", "so_phong", "qty"])

    if not seg_col or not price_col:
        raise ValueError(
            "CSV cần có ít nhất cột phân khúc ('market_segment' / 'segment') và cột giá ('adr' / 'price')."
        )

    is_already_net = price_col.strip().lower() == "net_price"
    total_rows = int(len(df))

    work = pd.DataFrame()
    work["seg"] = df[seg_col].map(_normalize_segment)
    work["price"] = pd.to_numeric(df[price_col], errors="coerce")
    work["lead"] = (
        pd.to_numeric(df[lead_col], errors="coerce").fillna(30).clip(lower=1, upper=365)
        if lead_col
        else 30.0
    )
    if cancel_col:
        cancel_vals = pd.to_numeric(df[cancel_col], errors="coerce").fillna(0)
        work["canceled"] = (cancel_vals > 0).astype(int)
    else:
        work["canceled"] = 0

    work["rooms"] = (
        pd.to_numeric(df[rooms_col], errors="coerce").fillna(1).clip(lower=1, upper=20)
        if rooms_col
        else 1
    )
    extracted_months = _extract_months(df)
    work["month"] = extracted_months if extracted_months is not None else np.nan

    canceled_rows = int((work["canceled"] == 1).sum())
    valid = work[(work["canceled"] == 0) & (work["price"] > 0)].copy()
    if valid.empty:
        raise ValueError("Không có dòng đặt phòng hợp lệ (chưa hủy và giá > 0).")

    month_series = valid["month"].dropna()
    month_rooms: dict[int, float] = {}
    if not month_series.empty:
        valid_with_m = valid.loc[month_series.index]
        grouped = valid_with_m.groupby(valid_with_m["month"].astype(int))["rooms"].sum()
        for m_val, r_sum in grouped.items():
            if 1 <= int(m_val) <= 12:
                month_rooms[int(m_val)] = float(r_sum)

    months_covered = len(month_rooms)
    monthly_booking_counts = {int(m): int(round(v)) for m, v in sorted(month_rooms.items())}
    if months_covered >= 6:
        avg_rooms = max(1.0, sum(month_rooms.values()) / months_covered)
        monthly_demand_index = {
            int(m): round(float(np.clip(v / avg_rooms, 0.55, 1.65)), 2)
            for m, v in sorted(month_rooms.items())
        }
    else:
        monthly_demand_index = {}

    # Keep small preview of original CSV rows
    sample_df = df.head(8).fillna("")
    sample_rows = sample_df.to_dict(orient="records")

    # Pre-T30 ratio from empirical lead_time > 30
    total_rooms_booked = float(valid["rooms"].sum())
    pre_t30_rooms = float(valid.loc[valid["lead"] > HORIZON_DAYS, "rooms"].sum())
    pre_t30_ratio = float(np.clip(pre_t30_rooms / max(1.0, total_rooms_booked), 0.25, 0.85))

    # Calibrate 30-day total expected demand proportional to hotel capacity (~20% of capacity in last 30 days)
    target_last30_total = max(12.0, round(capacity * 0.20, 1))

    # Empirical last-30 weights per segment
    last30_valid = valid[valid["lead"] <= HORIZON_DAYS]
    if last30_valid.empty:
        last30_valid = valid

    seg_ids: list[SegmentId] = ["direct", "online_ta", "groups", "offline_ta", "corporate"]
    seg_stats: list[SegmentStats] = []
    daily_lambdas: dict[SegmentId, list[float]] = {}

    # Compute raw last-30 share per segment with Laplace smoothing
    raw_shares: dict[SegmentId, float] = {}
    for sid in seg_ids:
        sub_l30 = last30_valid[last30_valid["seg"] == sid]
        raw_shares[sid] = float(sub_l30["rooms"].sum()) + 2.0
    total_raw_share = sum(raw_shares.values())

    for sid in seg_ids:
        meta = SEGMENT_META[sid]
        sub = valid[valid["seg"] == sid]
        comm = ota_commission if sid == "online_ta" else 0.0

        if not sub.empty:
            avg_retail = float(sub["price"].mean())
            if is_already_net:
                net_price = avg_retail
                retail_price = net_price / (1.0 - comm) if comm > 0 else net_price
            else:
                retail_price = avg_retail
                net_price = retail_price * (1.0 - comm) if comm > 0 else retail_price
            median_lead = float(sub["lead"].median())
            count = int(len(sub))
            share_pct = float((sub["rooms"].sum() / max(1.0, total_rooms_booked)) * 100.0)
        else:
            net_price = float(meta["fallback_price"])
            retail_price = net_price / (1.0 - comm) if comm > 0 else net_price
            median_lead = float(meta["fallback_lead"])
            count = 0
            share_pct = 0.0

        seg_last30_total = target_last30_total * (raw_shares[sid] / total_raw_share)

        # Build smoothed 30-day arrival profile (index 0 = days_left=1, index 29 = days_left=30)
        sub_l30 = last30_valid[last30_valid["seg"] == sid]
        hist = np.ones(HORIZON_DAYS, dtype=float) * 0.6  # smooth prior
        if not sub_l30.empty:
            for lead_val, r_cnt in zip(sub_l30["lead"], sub_l30["rooms"]):
                d_idx = int(np.clip(round(lead_val) - 1, 0, HORIZON_DAYS - 1))
                hist[d_idx] += float(r_cnt)
        # Light 3-day moving smoothing
        kernel = np.array([0.25, 0.5, 0.25])
        padded = np.pad(hist, (1, 1), mode="edge")
        smoothed = np.convolve(padded, kernel, mode="valid")
        lambdas = (smoothed / smoothed.sum()) * seg_last30_total
        daily_lambdas[sid] = [round(float(v), 4) for v in lambdas]

        seg_stats.append(
            SegmentStats(
                id=sid,
                name=meta["name"],
                short_name=meta["short_name"],
                net_price=round(net_price, 2),
                retail_price=round(retail_price, 2),
                commission=comm,
                median_lead_days=round(median_lead, 1),
                share_pct=round(share_pct, 1),
                bookings_count=count,
                last30_expected_demand=round(float(seg_last30_total), 2),
                color=meta["color"],
                description=meta["description"],
            )
        )

    # Sort segments descending by net_price (required for Littlewood / EMSR-b nesting)
    seg_stats.sort(key=lambda s: s.net_price, reverse=True)

    return HotelDatasetProfile(
        id=dataset_id,
        name=name,
        location=location,
        capacity=capacity,
        currency=currency,
        ota_commission=ota_commission,
        source="uploaded" if source == "uploaded" else "builtin",
        total_rows=total_rows,
        valid_bookings=int(len(valid)),
        canceled_rows=canceled_rows,
        pre_t30_ratio=round(pre_t30_ratio, 3),
        expected_last30_demand=round(float(target_last30_total), 1),
        segments=seg_stats,
        daily_lambdas=daily_lambdas,
        sample_rows=sample_rows,
        months_covered=months_covered,
        monthly_demand_index=monthly_demand_index,
        monthly_booking_counts=monthly_booking_counts,
    )


def generate_csv_template() -> str:
    lines = [
        "booking_id,arrival_date,lead_time,market_segment,adr,is_canceled,rooms,channel",
        "BK-001,2026-04-30,72,Direct,3900000,0,1,Website rieng",
        "BK-002,2026-04-30,45,Online TA,3650000,0,1,Booking.com",
        "BK-003,2026-04-30,110,Groups,2650000,0,2,Doan MICE",
        "BK-004,2026-04-30,85,Offline TA/TO,2550000,0,1,Dai ly",
        "BK-005,2026-04-30,5,Corporate,2480000,0,1,Cong ty ABC",
        "BK-006,2026-04-30,12,Online TA,3780000,0,1,Agoda",
        "BK-007,2026-04-30,8,Direct,4050000,0,1,Website rieng",
        "BK-008,2026-04-30,18,Online TA,3600000,1,1,Traveloka",
        "BK-009,2026-04-30,4,Corporate,2450000,0,1,B2B",
        "BK-010,2026-04-30,22,Direct,3880000,0,1,Website rieng",
    ]
    return "\n".join(lines) + "\n"
