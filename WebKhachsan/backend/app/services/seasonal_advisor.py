from datetime import date
import unicodedata

from app.domain.schemas import HotelDatasetProfile, HotelState, PolicyId
from app.services.rms_engine import POLICY_LABELS, evaluate_rms_decision

# 12-month profile tuples: (demand_scale, pre_t30_occ_pct, seasonal_note)
_BEACH_VN_MONTHS: dict[int, tuple[float, int, str]] = {
    1: (1.08, 72, "Cận Tết Nguyên Đán & du lịch nghỉ dưỡng đầu năm"),
    2: (1.12, 75, "Cao điểm du xuân Tết Nguyên Đán, khách gia đình tăng cao"),
    3: (0.98, 65, "Thời tiết nắng đẹp đầu mùa, nhu cầu ổn định"),
    4: (1.18, 78, "Giao mùa hè + kỳ nghỉ Giỗ Tổ & 30/4–1/5"),
    5: (1.04, 69, "Bắt đầu kỳ nghỉ hè học sinh, khách nội địa tăng"),
    6: (1.30, 84, "Siêu cao điểm du lịch biển mùa hè"),
    7: (1.35, 87, "Đỉnh cao mùa hè toàn quốc, phòng trống khan hiếm"),
    8: (1.26, 82, "Cao điểm cuối hè & chuẩn bị nghỉ lễ Quốc Khánh"),
    9: (0.78, 50, "Đầu mùa mưa miền Trung, khách du lịch biển giảm mạnh"),
    10: (0.72, 44, "Mùa thấp điểm mưa bão, công suất trống lớn"),
    11: (0.76, 48, "Thấp điểm cuối thu, tập trung khách công tác & kích cầu"),
    12: (0.96, 63, "Khách quốc tế trú đông & lễ hội cuối năm"),
}

_URBAN_VN_MONTHS: dict[int, tuple[float, int, str]] = {
    1: (0.94, 64, "Công tác tổng kết năm cũ & đón Tết dương lịch"),
    2: (0.86, 56, "Kỳ nghỉ Tết dài ngày, khách doanh nhân trung tâm tạm lắng"),
    3: (1.10, 74, "Mùa hội nghị, triển lãm và khởi động quý mới"),
    4: (1.16, 77, "Cao điểm công tác kết hợp du lịch lễ 30/4"),
    5: (0.98, 66, "Nhu cầu ổn định giữa quý II"),
    6: (0.82, 54, "Giảm nhẹ khách doanh nhân vào giữa mùa hè"),
    7: (0.80, 52, "Thấp điểm đô thị mùa nắng nóng"),
    8: (0.88, 58, "Chuẩn bị trở lại chu kỳ làm việc & sự kiện mùa thu"),
    9: (1.06, 71, "Bắt đầu mùa công tác, MICE và khách quốc tế"),
    10: (1.18, 79, "Cao điểm hội thảo quốc tế & du lịch thu Hà Nội/Sài Gòn"),
    11: (1.24, 83, "Siêu cao điểm sự kiện cuối năm & khách doanh nghiệp"),
    12: (1.20, 81, "Cao điểm tổng kết năm, Giáng sinh & khách quốc tế"),
}

_EURO_SLIDE14_MONTHS: dict[int, tuple[float, int, str]] = {
    1: (0.72, 45, "Mùa đông thấp điểm châu Âu (theo dữ liệu gốc Slide 14–15)"),
    2: (0.78, 50, "Cuối đông, nhu cầu còn thấp hơn nhiều so với công suất"),
    3: (0.95, 62, "Đầu xuân, nhu cầu bắt đầu phục hồi đều"),
    4: (1.14, 76, "Cao điểm mùa xuân (Slide 8–12: phòng trống ít, cạnh tranh mạnh)"),
    5: (1.18, 79, "Thời tiết lý tưởng, khách du lịch & hội nghị tăng mạnh"),
    6: (1.28, 84, "Đầu hè châu Âu, cầu vượt cung rõ rệt"),
    7: (1.34, 88, "Siêu cao điểm hè châu Âu, khách đặt sớm gần kín trước T-30"),
    8: (1.36, 89, "Đỉnh điểm mùa hè du lịch biển & thành phố di sản"),
    9: (1.16, 78, "Giao mùa thu, vẫn đông khách công tác & khách đoàn"),
    10: (1.02, 68, "Thu muộn, nhu cầu vừa phải"),
    11: (0.79, 52, "Chuyển sang mùa thấp điểm cuối thu"),
    12: (0.82, 54, "Mùa đông (trừ tuần Giáng sinh & Giao thừa)"),
}


def _norm(text: str) -> str:
    s = unicodedata.normalize("NFD", text.lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return s.replace("đ", "d")


def _select_regional_calendar(profile: HotelDatasetProfile) -> tuple[str, dict[int, tuple[float, int, str]]]:
    hay = _norm(f"{profile.id} {profile.name} {profile.location}")
    if any(k in hay for k in ["da nang", "nha trang", "phu quoc", "quy nhon", "bien", "resort", "algarve"]):
        return "Chu kỳ Biển & Nghỉ dưỡng (Việt Nam / Resort)", _BEACH_VN_MONTHS
    if any(k in hay for k in ["ha noi", "hanoi", "sai gon", "saigon", "ho chi minh", "hcm", "business"]):
        return "Chu kỳ Đô thị & Công tác MICE (Hà Nội / TP.HCM)", _URBAN_VN_MONTHS
    return "Chu kỳ Thành phố Quốc tế (Chuẩn Slide 14–15)", _EURO_SLIDE14_MONTHS


def _detect_holiday(target_date: str | None) -> str | None:
    if not target_date:
        return None
    try:
        d = date.fromisoformat(target_date)
    except ValueError:
        return None
    md = (d.month, d.day)
    if (d.month == 12 and d.day >= 30) or (d.month == 1 and d.day <= 2):
        return "Kỳ nghỉ Tết Dương lịch"
    if (1, 25) <= md <= (2, 15):
        return "Cao điểm Tết Nguyên Đán"
    if (4, 27) <= md <= (5, 3):
        return "Kỳ nghỉ Giỗ Tổ & Lễ 30/4 – 1/5"
    if (8, 31) <= md <= (9, 3):
        return "Kỳ nghỉ Lễ Quốc Khánh 2/9"
    if (12, 23) <= md <= (12, 29):
        return "Tuần lễ Giáng sinh & Cuối năm"
    return None


def _classify_month(
    demand_scale: float,
    pre_t30_occ_pct: int,
    holiday_note: str | None = None,
) -> dict:
    if holiday_note or demand_scale >= 1.22:
        tier = "super_peak"
        tier_label = "Siêu cao điểm / Dịp Lễ"
        policy: PolicyId = "dp_pricing"
        secondary: PolicyId = "emsrb"
        lift = "+3.5% ~ +5.4%"
        headline_reason = "Nhu cầu vượt xa công suất; khóa kênh giá thấp và nhân hệ số giá động r*."
    elif demand_scale >= 1.05:
        tier = "peak"
        tier_label = "Mùa cao điểm"
        policy = "dp"
        secondary = "dp_pricing"
        lift = "+1.8% ~ +3.2%"
        headline_reason = "Cầu bắt đầu vượt cung; dùng Quy hoạch động giữ phòng theo giá sàn Δ(t,x)."
    elif demand_scale >= 0.85:
        tier = "shoulder"
        tier_label = "Mùa giao mùa"
        policy = "emsrb"
        secondary = "dp"
        lift = "+0.8% ~ +1.5%"
        headline_reason = "Nhu cầu cân bằng; dùng EMSR-b cập nhật hằng ngày để chốt hạn ngạch hợp lý."
    else:
        tier = "low"
        tier_label = "Mùa thấp điểm"
        policy = "fcfs"
        secondary = "dp_pricing"
        lift = "0.0% (Mục tiêu lấp đầy)"
        headline_reason = "Phòng còn trống nhiều (>45%); giữ phòng gây lãng phí — nên bán tự do FCFS."

    return {
        "season_tier": tier,
        "season_label": tier_label,
        "recommended_policy": policy,
        "recommended_policy_label": POLICY_LABELS[policy],
        "secondary_policy": secondary,
        "secondary_policy_label": POLICY_LABELS[secondary],
        "expected_lift_range": lift,
        "headline_reason": headline_reason,
        "demand_scale": round(demand_scale, 2),
        "expected_occupancy_pct": pre_t30_occ_pct,
    }


def build_seasonal_advisor(
    profile: HotelDatasetProfile,
    month: int | None = None,
    target_date: str | None = None,
) -> dict:
    cal_label, cal_map = _select_regional_calendar(profile)

    resolved_date = target_date
    if target_date:
        try:
            parsed = date.fromisoformat(target_date)
            resolved_month = parsed.month
        except ValueError:
            resolved_month = month if month and 1 <= month <= 12 else 4
            resolved_date = f"2026-{resolved_month:02d}-15"
    elif month and 1 <= month <= 12:
        resolved_month = month
        resolved_date = f"2026-{resolved_month:02d}-30" if resolved_month == 4 else f"2026-{resolved_month:02d}-15"
    else:
        resolved_month = 4
        resolved_date = "2026-04-30"

    is_empirical = profile.months_covered >= 6 and len(profile.monthly_demand_index) >= 6
    if is_empirical:
        data_source = "empirical_csv"
        data_source_label = (
            f"Tính trực tiếp từ dữ liệu CSV ({profile.months_covered}/12 tháng · "
            f"{profile.valid_bookings:,} đơn hợp lệ)"
        )
    else:
        data_source = "regional_reference"
        data_source_label = (
            f"Ước lượng mùa vụ tham chiếu (CSV hiện có {profile.months_covered}/12 tháng)"
        )

    months_list = []
    month_lookup: dict[int, tuple[float, int, str]] = {}
    for m in range(1, 13):
        ref_scale, ref_occ_pct, ref_note = cal_map[m]
        b_count = profile.monthly_booking_counts.get(m)
        if is_empirical and m in profile.monthly_demand_index:
            scale = profile.monthly_demand_index[m]
            occ_pct = int(
                min(92, max(32, round(profile.pre_t30_ratio * 100 * (0.45 + 0.55 * scale))))
            )
            note = (
                f"Dữ liệu thực tế CSV: {b_count or 0:,} phòng đặt "
                f"(chỉ số {round(scale * 100)}% so với TB năm)"
            )
        else:
            scale, occ_pct, note = ref_scale, ref_occ_pct, ref_note

        month_lookup[m] = (scale, occ_pct, note)
        meta = _classify_month(scale, occ_pct)
        months_list.append(
            {
                "month": m,
                "month_label": f"Tháng {m}",
                "note": note,
                "bookings_count": b_count,
                **meta,
            }
        )

    base_scale, base_occ_pct, base_note = month_lookup[resolved_month]
    holiday_note = _detect_holiday(resolved_date)
    eff_scale = min(1.65, base_scale + 0.25) if holiday_note else base_scale
    eff_occ_pct = min(92, base_occ_pct + 12) if holiday_note else base_occ_pct
    sel_meta = _classify_month(eff_scale, eff_occ_pct, holiday_note=holiday_note)

    cap = profile.capacity
    rem_rooms = max(3, round(cap * (1.0 - eff_occ_pct / 100.0)))
    days_left = 18 if sel_meta["season_tier"] == "super_peak" else 25 if sel_meta["season_tier"] == "peak" else 30
    bias_low = 300000.0 if profile.currency.upper() == "VND" else 12.0
    occ_bias = bias_low if sel_meta["season_tier"] == "low" else 0.0

    preview_state = HotelState(
        dataset_id=profile.id,
        target_date=resolved_date,
        total_rooms=cap,
        remaining_rooms=rem_rooms,
        days_left=days_left,
        demand_scale=eff_scale,
        elasticity=1.0,
        occupancy_bias=occ_bias,
        active_policy=sel_meta["recommended_policy"],
    )
    preview_dec = evaluate_rms_decision(profile, preview_state)

    if sel_meta["season_tier"] == "low":
        reasons = [
            f"Tỉ lệ lấp đầy dự kiến trước kỳ T-30 chỉ đạt khoảng {eff_occ_pct}% (còn trống ~{rem_rooms}/{cap} phòng).",
            "Theo kết luận Slide 17, khi nguồn cung dư thừa thì giữ phòng chờ khách giá cao không mang lại thêm doanh thu.",
            "Bán tự do (FCFS) giúp mở tối đa 5/5 phân khúc, tránh bỏ sót khách đặt trên OTA & đại lý.",
        ]
        checklist = [
            "Mở bán đồng loạt 6/6 kênh trên Channel Manager.",
            "Có thể bật nhẹ khuyến mãi hoặc giảm hệ số giá ở mục Ưu tiên Lấp đầy.",
            "Theo dõi nếu cầu bất ngờ vượt 90% công suất mới chuyển sang EMSR-b.",
        ]
    elif sel_meta["season_tier"] == "shoulder":
        reasons = [
            f"Lượng đặt phòng ở mức trung bình khá (~{eff_occ_pct}% trước T-30), dễ phát sinh xung đột giữa khách đoàn sớm và khách lẻ sát ngày.",
            "EMSR-b giúp đặt giới hạn bán lồng nhau (booking limits) đơn giản, ổn định và không đẩy giá quá gắt.",
            "Theo Slide 17, EMSR-b cho mức tăng doanh thu ổn định +0.8% ~ +1.5% mà hiếm khi gây sụt giảm công suất.",
        ]
        checklist = [
            "Chạy EMSR-b hằng ngày để cập nhật booking limits theo số phòng trống thực tế.",
            "Chốt trước hạn ngạch khách đoàn (Groups) và đại lý (Offline TA).",
            "Giữ hệ số giá ở mức chuẩn ×1.00 để duy trì tỉ lệ chuyển đổi.",
        ]
    elif sel_meta["season_tier"] == "peak":
        reasons = [
            f"Cầu dự báo đạt {round(eff_scale * 100)}% mức chuẩn với ~{eff_occ_pct}% phòng đã bán sớm trước T-30.",
            "Quy hoạch động (QHĐ) tính được giá trị biên Δ(t,x) của từng phòng trống còn lại theo từng ngày.",
            "Chỉ những kênh có giá thực nhận Net ≥ Δ mới được mở, loại bỏ chính xác khách giá rẻ khi quỹ phòng thu hẹp.",
        ]
        checklist = [
            "Bật Quy hoạch động (QHĐ) hoặc QHĐ + Định giá động trên màn hình Vận hành.",
            "Kiểm tra biểu đồ giá sàn Δ hằng ngày trước khi nhận đơn đoàn mới.",
            "Đồng bộ lệnh đóng kênh giá thấp sang Booking.com / Agoda / Traveloka.",
        ]
    else:
        reasons = [
            f"{holiday_note + ': ' if holiday_note else ''}Nhu cầu tăng vọt ({round(eff_scale * 100)}%) trong khi chỉ còn ~{rem_rooms}/{cap} phòng trống.",
            "Chỉ giữ phòng (QHĐ cố định) là chưa đủ; cần kết hợp Định giá động để điều chỉnh hệ số nhân giá r* theo độ khan hiếm.",
            "Theo Slide 12 & Slide 17, QHĐ + Định giá động mang lại mức tăng doanh thu cao nhất (+3.5% đến +5.4% khi cầu tăng mạnh).",
        ]
        checklist = [
            "Kích hoạt ngay mô hình 5: QHĐ + Định giá động (Tối ưu).",
            "Ưu tiên mở Website riêng (Direct 0% phí) & khóa các kênh giá thấp khi chạm giá sàn Δ.",
            "Đồng bộ hệ số tăng giá r* lên toàn bộ các kênh OTA còn mở.",
        ]

    return {
        "dataset_id": profile.id,
        "hotel_name": profile.name,
        "location": profile.location,
        "currency": profile.currency,
        "seasonality_profile_label": cal_label,
        "data_source": data_source,
        "data_source_label": data_source_label,
        "months_covered": profile.months_covered,
        "selected_month": resolved_month,
        "selected_date": resolved_date,
        "months": months_list,
        "recommendation": {
            "month": resolved_month,
            "target_date": resolved_date,
            "holiday_note": holiday_note,
            "seasonal_note": base_note,
            **sel_meta,
            "suggested_remaining_rooms": rem_rooms,
            "suggested_days_left": days_left,
            "suggested_demand_scale": round(eff_scale, 2),
            "suggested_occupancy_bias": occ_bias,
            "preview_multiplier": preview_dec.headline_multiplier,
            "preview_shadow_price": preview_dec.shadow_price,
            "preview_open_segments": preview_dec.open_segments_count,
            "preview_expected_revenue": preview_dec.expected_future_revenue,
            "reasons": reasons,
            "action_checklist": checklist,
        },
    }
