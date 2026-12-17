from datetime import date, datetime, timedelta
import random
import uuid

from app.core.config import DATA_DIR, HORIZON_DAYS
from app.core.security import hash_password, verify_password
from app.domain.schemas import (
    AdminHotelSummary,
    AdminOverviewResponse,
    BookingCreateRequest,
    BookingRecord,
    HotelDatasetProfile,
    HotelState,
    HotelStatePatch,
    PublicChannelOffer,
    PublicHotelOfferResponse,
    RmsDecision,
    Role,
    RoomTypeId,
    SyncLogEntry,
    UserAccount,
)
from app.services.dataset_calibrator import DEFAULT_CHANNELS, calibrate_csv_bytes
from app.services.rms_engine import evaluate_rms_decision

HOTEL_ROOM_TIERS: dict[str, dict[RoomTypeId, dict]] = {
    "lisbon_city_hotel": {
        "superior": {"label": "Phòng Superior Phố Cổ Baixa", "factor": 1.0},
        "deluxe": {"label": "Phòng Deluxe Hướng Sông Tagus", "factor": 1.25},
        "suite": {"label": "Suite Hoàng Gia Alfama Panorama", "factor": 1.6},
    },
    "danang_beach_resort": {
        "superior": {"label": "Phòng Superior Vườn Dừa Nhiệt Đới", "factor": 1.0},
        "deluxe": {"label": "Phòng Deluxe Hướng Biển Mỹ Khê", "factor": 1.25},
        "suite": {"label": "Oceanfront Villa Suite Sơn Trà", "factor": 1.6},
    },
    "hanoi_business_hotel": {
        "superior": {"label": "Phòng Superior Phố Cổ Hoàn Kiếm", "factor": 1.0},
        "deluxe": {"label": "Phòng Deluxe Di Sản Đông Dương", "factor": 1.25},
        "suite": {"label": "Executive Suite Thăng Long", "factor": 1.6},
    },
    "saigon_boutique_hotel": {
        "superior": {"label": "Phòng Superior Boutique Quận 1", "factor": 1.0},
        "deluxe": {"label": "Phòng Deluxe Ban Công Sông Sài Gòn", "factor": 1.25},
        "suite": {"label": "Penthouse Suite Sài Gòn Skyline", "factor": 1.6},
    },
}

DEFAULT_ROOM_TIERS: dict[RoomTypeId, dict] = {
    "superior": {"label": "Phòng Superior Tiêu Chuẩn", "factor": 1.0},
    "deluxe": {"label": "Phòng Deluxe Ban Công", "factor": 1.25},
    "suite": {"label": "Phòng Suite Thượng Hạng", "factor": 1.6},
}


def _get_room_tier(dataset_id: str, room_type: RoomTypeId) -> dict:
    hotel_map = HOTEL_ROOM_TIERS.get(dataset_id, DEFAULT_ROOM_TIERS)
    return hotel_map.get(room_type, DEFAULT_ROOM_TIERS["superior"])


BUILTIN_CATALOG = [
    {
        "id": "lisbon_city_hotel",
        "filename": "lisbon_city_hotel.csv",
        "name": "Lisbon City Hotel (Dữ liệu Slide 8)",
        "location": "Lisbon, Bồ Đào Nha",
        "capacity": 225,
        "currency": "VND",
        "ota_commission": 0.15,
    },
    {
        "id": "danang_beach_resort",
        "filename": "danang_beach_resort.csv",
        "name": "Da Nang Oceanfront Resort",
        "location": "Đà Nẵng, Việt Nam",
        "capacity": 180,
        "currency": "VND",
        "ota_commission": 0.15,
    },
    {
        "id": "hanoi_business_hotel",
        "filename": "hanoi_business_hotel.csv",
        "name": "Hanoi Grand Business Hotel",
        "location": "Hà Nội, Việt Nam",
        "capacity": 120,
        "currency": "VND",
        "ota_commission": 0.15,
    },
    {
        "id": "saigon_boutique_hotel",
        "filename": "saigon_boutique_hotel.csv",
        "name": "Saigon Boutique Hotel",
        "location": "TP. Hồ Chí Minh, Việt Nam",
        "capacity": 85,
        "currency": "VND",
        "ota_commission": 0.15,
    },
]


def _now_str() -> str:
    return datetime.now().strftime("%H:%M:%S")


def _today_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M")


class AppStore:
    def __init__(self) -> None:
        self.datasets: dict[str, HotelDatasetProfile] = {}
        self.states: dict[str, HotelState] = {}
        self.bookings: dict[str, list[BookingRecord]] = {}
        self.sync_logs: dict[str, list[SyncLogEntry]] = {}
        self.active_dataset_id: str = "lisbon_city_hotel"
        self.users: dict[str, dict] = {}
        self._seed_users()
        self._load_builtin_datasets()

    def _seed_users(self) -> None:
        demo_users = [
            {
                "id": "usr-customer-1",
                "name": "Nguyễn Minh Anh",
                "email": "khachhang@stayyield.vn",
                "password_hash": hash_password("123456"),
                "role": "customer",
                "hotel_id": None,
                "created_at": "2026-04-01 08:00",
                "active": True,
            },
            {
                "id": "usr-owner-1",
                "name": "Trần Quốc Bảo",
                "email": "chukhachsan@stayyield.vn",
                "password_hash": hash_password("123456"),
                "role": "hotel_owner",
                "hotel_id": "lisbon_city_hotel",
                "created_at": "2026-04-01 08:00",
                "active": True,
            },
            {
                "id": "usr-owner-danang",
                "name": "Phạm Thảo Vy",
                "email": "danang@stayyield.vn",
                "password_hash": hash_password("123456"),
                "role": "hotel_owner",
                "hotel_id": "danang_beach_resort",
                "created_at": "2026-04-01 08:00",
                "active": True,
            },
            {
                "id": "usr-owner-hanoi",
                "name": "Đỗ Minh Quân",
                "email": "hanoi@stayyield.vn",
                "password_hash": hash_password("123456"),
                "role": "hotel_owner",
                "hotel_id": "hanoi_business_hotel",
                "created_at": "2026-04-01 08:00",
                "active": True,
            },
            {
                "id": "usr-owner-saigon",
                "name": "Nguyễn Hải Yến",
                "email": "saigon@stayyield.vn",
                "password_hash": hash_password("123456"),
                "role": "hotel_owner",
                "hotel_id": "saigon_boutique_hotel",
                "created_at": "2026-04-01 08:00",
                "active": True,
            },
            {
                "id": "usr-admin-1",
                "name": "Lê Hoàng Quản Trị",
                "email": "admin@stayyield.vn",
                "password_hash": hash_password("123456"),
                "role": "admin",
                "hotel_id": None,
                "created_at": "2026-04-01 08:00",
                "active": True,
            },
        ]
        for u in demo_users:
            self.users[u["id"]] = u

    def _to_user_account(self, raw: dict) -> UserAccount:
        return UserAccount(
            id=raw["id"],
            name=raw["name"],
            email=raw["email"],
            role=raw["role"],
            hotel_id=raw.get("hotel_id"),
            created_at=raw["created_at"],
            active=raw["active"],
        )

    def authenticate_user(self, email: str, password: str) -> UserAccount | None:
        norm_email = email.strip().lower()
        for u in self.users.values():
            if u["email"].lower() == norm_email:
                if verify_password(password, u["password_hash"]):
                    return self._to_user_account(u)
                return None
        return None

    def register_customer(self, name: str, email: str, password: str) -> UserAccount:
        norm_email = email.strip().lower()
        if any(u["email"].lower() == norm_email for u in self.users.values()):
            raise ValueError("Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.")
        user_id = f"usr-cust-{uuid.uuid4().hex[:6]}"
        raw = {
            "id": user_id,
            "name": name.strip(),
            "email": norm_email,
            "password_hash": hash_password(password),
            "role": "customer",
            "hotel_id": None,
            "created_at": _today_str(),
            "active": True,
        }
        self.users[user_id] = raw
        return self._to_user_account(raw)

    def get_user_by_id(self, user_id: str) -> UserAccount | None:
        raw = self.users.get(user_id)
        return self._to_user_account(raw) if raw else None

    def list_users(self) -> list[UserAccount]:
        return [self._to_user_account(u) for u in self.users.values()]

    def _init_hotel_state(self, profile: HotelDatasetProfile) -> HotelState:
        sold = round(profile.capacity * profile.pre_t30_ratio)
        rem = max(5, profile.capacity - sold)
        return HotelState(
            dataset_id=profile.id,
            target_date="30/4",
            total_rooms=profile.capacity,
            remaining_rooms=rem,
            days_left=HORIZON_DAYS,
            demand_scale=1.0,
            elasticity=1.0,
            occupancy_bias=0.0,
            active_policy="dp_pricing",
        )

    def _load_builtin_datasets(self) -> None:
        for item in BUILTIN_CATALOG:
            path = DATA_DIR / item["filename"]
            if not path.exists():
                continue
            profile = calibrate_csv_bytes(
                content=path.read_bytes(),
                dataset_id=item["id"],
                name=item["name"],
                location=item["location"],
                capacity=item["capacity"],
                currency=item["currency"],
                ota_commission=item["ota_commission"],
                source="builtin",
            )
            self.register_dataset(profile, activate=False)

        if "lisbon_city_hotel" in self.datasets:
            self.active_dataset_id = "lisbon_city_hotel"
        elif self.datasets:
            self.active_dataset_id = next(iter(self.datasets.keys()))

    def register_dataset(self, profile: HotelDatasetProfile, activate: bool = True) -> None:
        self.datasets[profile.id] = profile
        state = self._init_hotel_state(profile)
        self.states[profile.id] = state
        self.bookings[profile.id] = []
        decision = evaluate_rms_decision(profile, state)
        self.sync_logs[profile.id] = [
            self._build_sync_log(
                profile.id,
                f"Khởi tạo dữ liệu {profile.name}",
                state,
                decision,
            )
        ]
        if activate:
            self.active_dataset_id = profile.id

    def delete_dataset(self, dataset_id: str) -> None:
        if dataset_id not in self.datasets:
            raise KeyError(f"Không tìm thấy bộ dữ liệu '{dataset_id}'.")
        if dataset_id == "lisbon_city_hotel":
            raise ValueError("Không thể xóa bộ dữ liệu chuẩn mặc định (Lisbon City Hotel).")
        if len(self.datasets) <= 1:
            raise ValueError("Hệ thống cần ít nhất 1 bộ dữ liệu khách sạn.")

        del self.datasets[dataset_id]
        self.states.pop(dataset_id, None)
        self.bookings.pop(dataset_id, None)
        self.sync_logs.pop(dataset_id, None)

        if self.active_dataset_id == dataset_id:
            self.active_dataset_id = next(iter(self.datasets.keys()))

    def replace_dataset_profile(self, dataset_id: str, profile: HotelDatasetProfile) -> HotelDatasetProfile:
        if dataset_id not in self.datasets:
            raise KeyError(f"Không tìm thấy bộ dữ liệu '{dataset_id}'.")
        updated = profile.model_copy(update={"id": dataset_id})
        self.datasets[dataset_id] = updated
        next_state = self._init_hotel_state(updated)
        self.states[dataset_id] = next_state
        decision = evaluate_rms_decision(updated, next_state)
        self._append_sync_log(
            dataset_id,
            f"Nạp lại dữ liệu CSV ({updated.valid_bookings} lượt đặt)",
            next_state,
            decision,
        )
        return updated

    def resolve_dataset_id_for_user(self, user: UserAccount) -> str:
        if user.role == "hotel_owner":
            if not user.hotel_id or user.hotel_id not in self.datasets:
                raise PermissionError("Tài khoản chủ khách sạn chưa được gán khách sạn hợp lệ.")
            return user.hotel_id
        return self.active_dataset_id

    def get_active_profile(self, dataset_id: str | None = None) -> HotelDatasetProfile:
        target = dataset_id or self.active_dataset_id
        return self.datasets[target]

    def get_active_state(self, dataset_id: str | None = None) -> HotelState:
        target = dataset_id or self.active_dataset_id
        return self.states[target]

    def activate_dataset(self, dataset_id: str) -> HotelDatasetProfile:
        if dataset_id not in self.datasets:
            raise KeyError(f"Không tìm thấy bộ dữ liệu '{dataset_id}'.")
        self.active_dataset_id = dataset_id
        return self.datasets[dataset_id]

    def update_state(
        self,
        patch: HotelStatePatch,
        dataset_id: str | None = None,
    ) -> tuple[HotelState, RmsDecision]:
        state = self.get_active_state(dataset_id)
        profile = self.get_active_profile(dataset_id)
        updates = patch.model_dump(exclude_none=True)
        next_state = state.model_copy(update=updates)
        next_state.remaining_rooms = max(0, min(next_state.total_rooms, next_state.remaining_rooms))
        next_state.days_left = max(1, min(HORIZON_DAYS, next_state.days_left))
        self.states[profile.id] = next_state

        decision = evaluate_rms_decision(profile, next_state)
        self._append_sync_log(profile.id, "Cập nhật tham số PMS/RMS", next_state, decision)
        return next_state, decision

    def build_scenario_definitions(self, profile: HotelDatasetProfile) -> list[dict]:
        cap = profile.capacity
        bias_low = 300000.0 if profile.currency.upper() == "VND" else 12.0
        rem_slide8 = max(5, cap - round(cap * profile.pre_t30_ratio))
        rem_slide5 = max(5, round(cap * 0.293))
        rem_scarce = max(3, round(cap * 0.08))
        rem_rush = max(2, round(cap * 0.06))
        rem_group = max(4, round(cap * 0.14))
        rem_low = max(10, round(cap * 0.53))

        return [
            {
                "id": "slide8",
                "title": "Mặc định chuẩn (30 ngày trước)",
                "badge": "Cân bằng",
                "category": "normal",
                "story": "Trạng thái khởi đầu T-30 với lượng phòng trống cân bằng theo dữ liệu lịch sử khách sạn.",
                "expected_insight": "Mở bán toàn bộ các kênh nhưng vẫn giữ biên bảo vệ linh hoạt cho khách đặt muộn giá cao.",
                "label": "Kịch bản Chuẩn (T-30)",
                "state": HotelState(
                    dataset_id=profile.id,
                    total_rooms=cap,
                    remaining_rooms=rem_slide8,
                    days_left=30,
                    demand_scale=1.0,
                    elasticity=1.0,
                    occupancy_bias=0.0,
                    active_policy="dp_pricing",
                ),
            },
            {
                "id": "slide5",
                "title": "Phân tầng bảo vệ phòng (EMSR-b)",
                "badge": "EMSR-b",
                "category": "normal",
                "story": "Áp dụng mô hình EMSR-b cổ điển khi lượng phòng trống còn khoảng 29% tổng công suất.",
                "expected_insight": "Đặt giới hạn booking limit rõ ràng cho từng phân khúc theo thứ tự giá Net giảm dần.",
                "label": f"Kịch bản EMSR-b ({rem_slide5} phòng, T-30)",
                "state": HotelState(
                    dataset_id=profile.id,
                    total_rooms=cap,
                    remaining_rooms=rem_slide5,
                    days_left=30,
                    demand_scale=1.0,
                    elasticity=1.0,
                    occupancy_bias=0.0,
                    active_policy="emsrb",
                ),
            },
            {
                "id": "scarce",
                "title": "Cao điểm Lễ 30/4 cháy phòng (+30% cầu)",
                "badge": "Cao điểm",
                "category": "peak",
                "story": "Nhu cầu tăng 30% trong dịp lễ lớn, khách sạn chỉ còn ~8% phòng trống trước ngày nhận 18 ngày.",
                "expected_insight": "RMS tự động khóa các kênh giá thấp (Corporate/Đoàn) và đẩy hệ số giá lên mạnh.",
                "label": f"Kịch bản Cháy phòng ({rem_scarce} phòng, +30% cầu)",
                "state": HotelState(
                    dataset_id=profile.id,
                    total_rooms=cap,
                    remaining_rooms=rem_scarce,
                    days_left=18,
                    demand_scale=1.3,
                    elasticity=1.0,
                    occupancy_bias=0.0,
                    active_policy="dp_pricing",
                ),
            },
            {
                "id": "last_minute_rush",
                "title": "Sát giờ G (Còn 3 ngày · Khan hiếm cực độ)",
                "badge": "Khẩn cấp",
                "category": "critical",
                "story": "Chỉ còn 3 ngày tới đêm nhận phòng, tồn kho cực khan hiếm (~6%) trong khi cầu tăng 40%.",
                "expected_insight": "Giá sàn giữ phòng Δ vọt lên rất cao, chỉ ưu tiên Direct / OTA cao cấp với hệ số tối đa.",
                "label": f"Kịch bản Sát giờ G ({rem_rush} phòng, T-3)",
                "state": HotelState(
                    dataset_id=profile.id,
                    total_rooms=cap,
                    remaining_rooms=rem_rush,
                    days_left=3,
                    demand_scale=1.4,
                    elasticity=0.9,
                    occupancy_bias=0.0,
                    active_policy="dp_pricing",
                ),
            },
            {
                "id": "group_block",
                "title": "Sốc khách đoàn & Hội nghị MICE (+50% cầu)",
                "badge": "Sự kiện MICE",
                "category": "peak",
                "story": "Thành phố có hội nghị lớn, cầu tăng 50% trước T-12 trong khi quỹ phòng trống chỉ còn 14%.",
                "expected_insight": "Quy hoạch động (DP) tính giá trị biên Δ để lọc bớt đoàn giá thấp, giữ phòng cho khách lẻ trả cao.",
                "label": f"Kịch bản Sốc MICE ({rem_group} phòng, +50% cầu)",
                "state": HotelState(
                    dataset_id=profile.id,
                    total_rooms=cap,
                    remaining_rooms=rem_group,
                    days_left=12,
                    demand_scale=1.5,
                    elasticity=1.0,
                    occupancy_bias=0.0,
                    active_policy="dp",
                ),
            },
            {
                "id": "low_season",
                "title": "Mùa thấp điểm kích cầu (-30% cầu)",
                "badge": "Thấp điểm",
                "category": "low",
                "story": "Công suất trống >50% và nhu cầu giảm 30%; hệ thống ưu tiên tăng tỉ lệ lấp đầy thay vì giữ giá cao.",
                "expected_insight": "Mở bán rộng rãi toàn bộ 5 phân khúc và hạ nhẹ hệ số giá để lấp đầy phòng trống.",
                "label": f"Kịch bản Thấp điểm ({rem_low} phòng)",
                "state": HotelState(
                    dataset_id=profile.id,
                    total_rooms=cap,
                    remaining_rooms=rem_low,
                    days_left=30,
                    demand_scale=0.7,
                    elasticity=1.2,
                    occupancy_bias=bias_low,
                    active_policy="dp_pricing",
                ),
            },
        ]

    def list_evaluated_scenarios(self, dataset_id: str | None = None) -> list[dict]:
        profile = self.get_active_profile(dataset_id)
        items = []
        for s in self.build_scenario_definitions(profile):
            st: HotelState = s["state"]
            dec = evaluate_rms_decision(profile, st)
            occ_pct = round(((st.total_rooms - st.remaining_rooms) / max(1, st.total_rooms)) * 100, 1)
            items.append(
                {
                    "id": s["id"],
                    "title": s["title"],
                    "badge": s["badge"],
                    "category": s["category"],
                    "story": s["story"],
                    "expected_insight": s["expected_insight"],
                    "state": st,
                    "occupancy_pct": occ_pct,
                    "open_segments_count": dec.open_segments_count,
                    "closed_segments_count": dec.closed_segments_count,
                    "headline_multiplier": dec.headline_multiplier,
                    "shadow_price": dec.shadow_price,
                    "expected_future_revenue": dec.expected_future_revenue,
                    "summary_command_1": dec.summary_command_1,
                    "summary_command_2": dec.summary_command_2,
                    "segments": [
                        {
                            "segment_id": seg.segment_id,
                            "short_name": seg.short_name,
                            "is_open": seg.is_open,
                            "multiplier": seg.multiplier,
                            "dynamic_net_price": seg.dynamic_net_price,
                            "booking_limit": seg.booking_limit,
                        }
                        for seg in dec.segments
                    ],
                }
            )
        return items

    def apply_preset(
        self,
        preset: str,
        dataset_id: str | None = None,
    ) -> tuple[HotelState, RmsDecision]:
        profile = self.get_active_profile(dataset_id)
        scenarios = {s["id"]: s for s in self.build_scenario_definitions(profile)}
        chosen = scenarios.get(preset, scenarios["low_season"])
        next_state: HotelState = chosen["state"].model_copy()
        label: str = chosen["label"]

        self.states[profile.id] = next_state
        decision = evaluate_rms_decision(profile, next_state)
        self._append_sync_log(profile.id, label, next_state, decision)
        return next_state, decision

    def reset_active(self, dataset_id: str | None = None) -> tuple[HotelState, RmsDecision]:
        profile = self.get_active_profile(dataset_id)
        next_state = self._init_hotel_state(profile)
        self.states[profile.id] = next_state
        self.bookings[profile.id] = []
        decision = evaluate_rms_decision(profile, next_state)
        self._append_sync_log(profile.id, "Khôi phục trạng thái PMS ban đầu", next_state, decision)
        return next_state, decision

    def _parse_stay_dates(
        self,
        check_in: str | None,
        check_out: str | None,
    ) -> tuple[str, str, int, float, str]:
        try:
            ci = date.fromisoformat(check_in) if check_in else date(2026, 4, 30)
        except ValueError:
            ci = date(2026, 4, 30)

        try:
            co = date.fromisoformat(check_out) if check_out else (ci + timedelta(days=1))
        except ValueError:
            co = ci + timedelta(days=1)

        if co <= ci:
            co = ci + timedelta(days=1)

        nights = min(14, max(1, (co - ci).days))
        co = ci + timedelta(days=nights)

        # Date-aware seasonal demand factor
        if ci == date(2026, 4, 30):
            factor = 1.0
            note = "Đêm cao điểm lễ 30/4"
        elif (
            (ci.month == 4 and ci.day >= 29)
            or (ci.month == 5 and ci.day <= 3)
            or (ci.month == 12 and ci.day >= 30)
            or (ci.month == 1 and ci.day <= 2)
            or (ci.month == 9 and ci.day in (1, 2))
        ):
            factor = 1.2
            note = "Cao điểm dịp lễ"
        elif ci.weekday() in (4, 5):  # Friday or Saturday
            factor = 1.1
            note = "Cuối tuần · Nhu cầu cao"
        else:
            factor = 0.9
            note = "Ngày thường · Giá ưu đãi"

        return ci.isoformat(), co.isoformat(), nights, factor, note

    def get_public_hotel_offers(
        self,
        dataset_id: str,
        check_in: str | None = None,
        check_out: str | None = None,
        room_type: RoomTypeId = "superior",
    ) -> PublicHotelOfferResponse:
        if dataset_id not in self.datasets:
            raise KeyError(f"Không tìm thấy khách sạn '{dataset_id}'.")
        profile = self.datasets[dataset_id]
        state = self.states[dataset_id]
        ci_str, co_str, nights, season_factor, season_note = self._parse_stay_dates(
            check_in, check_out
        )
        tier = _get_room_tier(dataset_id, room_type)
        tier_factor = float(tier["factor"])
        tier_label = str(tier["label"])

        effective_state = (
            state
            if season_factor == 1.0
            else state.model_copy(
                update={"demand_scale": round(state.demand_scale * season_factor, 2)}
            )
        )
        decision = evaluate_rms_decision(profile, effective_state)
        seg_dec_map = {s.segment_id: s for s in decision.segments}

        offers: list[PublicChannelOffer] = []
        for ch in DEFAULT_CHANNELS:
            dec = seg_dec_map[ch.segment_id]
            avail = max(0, min(state.remaining_rooms, dec.booking_limit))
            is_peak = dec.multiplier > 1.01
            if not dec.is_open or avail == 0:
                note = "Kênh đã hết hạn ngạch mở bán cho ngày này"
            elif is_peak:
                note = "Giá nhu cầu cao (cập nhật tự động)"
            else:
                note = "Còn phòng · Giá tiêu chuẩn"

            offers.append(
                PublicChannelOffer(
                    channel_id=ch.id,
                    channel_name=ch.name,
                    badge=ch.badge,
                    is_open=dec.is_open and avail > 0,
                    retail_price=round(dec.dynamic_retail_price * tier_factor, 2),
                    available_rooms=avail if dec.is_open else 0,
                    is_peak_pricing=is_peak,
                    status_note=note,
                )
            )

        return PublicHotelOfferResponse(
            dataset_id=profile.id,
            hotel_name=profile.name,
            location=profile.location,
            currency=profile.currency,
            target_date=f"{ci_str[8:10]}/{ci_str[5:7]}",
            check_in=ci_str,
            check_out=co_str,
            nights=nights,
            season_note=season_note,
            room_type=room_type,
            room_type_label=tier_label,
            remaining_rooms=state.remaining_rooms,
            total_rooms=state.total_rooms,
            offers=offers,
        )

    def create_booking(
        self,
        req: BookingCreateRequest,
        source: str = "portal",
        user_id: str | None = None,
    ) -> tuple[BookingRecord, HotelState, RmsDecision]:
        target_id = req.dataset_id or self.active_dataset_id
        if target_id not in self.datasets:
            raise ValueError(f"Không tìm thấy khách sạn '{target_id}'.")

        profile = self.datasets[target_id]
        state = self.states[target_id]
        ci_str, co_str, nights, season_factor, _ = self._parse_stay_dates(
            req.check_in, req.check_out
        )
        effective_state = (
            state
            if season_factor == 1.0
            else state.model_copy(
                update={"demand_scale": round(state.demand_scale * season_factor, 2)}
            )
        )
        decision = evaluate_rms_decision(profile, effective_state)

        channel = next((c for c in DEFAULT_CHANNELS if c.id == req.channel_id), None)
        if not channel:
            raise ValueError("Không tìm thấy kênh bán.")

        seg_dec = next((s for s in decision.segments if s.segment_id == channel.segment_id), None)
        if not seg_dec or not seg_dec.is_open:
            reason = seg_dec.reason if seg_dec else "Kênh đã đóng"
            raise ValueError(f"Kênh {channel.name} hiện đang ngừng nhận đặt phòng ({reason}).")

        max_allowed = min(state.remaining_rooms, seg_dec.booking_limit)
        if req.rooms > max_allowed:
            raise ValueError(
                f"Không đủ hạn ngạch: {channel.name} chỉ cho phép tối đa {max_allowed} phòng."
            )

        tier = _get_room_tier(profile.id, req.room_type)
        tier_factor = float(tier["factor"])
        tier_label = str(tier["label"])
        unit_retail = round(seg_dec.dynamic_retail_price * tier_factor, 2)
        unit_net = round(seg_dec.dynamic_net_price * tier_factor, 2)

        record = BookingRecord(
            id=f"bk-{uuid.uuid4().hex[:8]}",
            dataset_id=profile.id,
            hotel_name=profile.name,
            user_id=user_id,
            timestamp=_now_str(),
            channel_id=channel.id,
            channel_name=channel.name,
            segment_id=channel.segment_id,
            guest_name=req.guest_name,
            rooms=req.rooms,
            check_in=ci_str,
            check_out=co_str,
            nights=nights,
            adults=req.adults,
            children=req.children,
            is_business_trip=req.is_business_trip,
            room_type=req.room_type,
            room_type_label=tier_label,
            retail_price_per_room=unit_retail,
            net_price_per_room=unit_net,
            total_net_revenue=round(unit_net * req.rooms * nights, 2),
            total_retail_price=round(unit_retail * req.rooms * nights, 2),
            multiplier=seg_dec.multiplier,
            policy_used=state.active_policy,
            days_left_at_booking=state.days_left,
            source="pms_sim" if source == "pms_sim" else "portal",
        )

        next_state = state.model_copy(update={"remaining_rooms": state.remaining_rooms - req.rooms})
        self.states[profile.id] = next_state
        self.bookings[profile.id].insert(0, record)
        self.bookings[profile.id] = self.bookings[profile.id][:60]

        next_decision = evaluate_rms_decision(profile, next_state)
        self._append_sync_log(
            profile.id,
            f"Đặt {req.rooms} {tier_label} ({ci_str}→{co_str}, {nights} đêm) qua {channel.name}",
            next_state,
            next_decision,
        )
        return record, next_state, next_decision

    def list_user_bookings(self, user_id: str) -> list[BookingRecord]:
        mine: list[BookingRecord] = []
        for bk_list in self.bookings.values():
            for b in bk_list:
                if b.user_id == user_id:
                    mine.append(b)
        return mine

    def cancel_booking(self, booking_id: str, actor: UserAccount) -> BookingRecord:
        for ds_id, bk_list in self.bookings.items():
            for idx, b in enumerate(bk_list):
                if b.id == booking_id:
                    if actor.role == "customer" and b.user_id != actor.id:
                        raise PermissionError("Bạn chỉ có thể hủy đơn đặt phòng của chính mình.")
                    if actor.role == "hotel_owner" and ds_id != actor.hotel_id:
                        raise PermissionError("Chủ khách sạn chỉ được hủy đơn thuộc khách sạn của mình.")
                    removed = bk_list.pop(idx)
                    state = self.states[ds_id]
                    profile = self.datasets[ds_id]
                    restored_rooms = min(state.total_rooms, state.remaining_rooms + removed.rooms)
                    next_state = state.model_copy(update={"remaining_rooms": restored_rooms})
                    self.states[ds_id] = next_state
                    next_dec = evaluate_rms_decision(profile, next_state)
                    self._append_sync_log(
                        ds_id,
                        f"Hủy đơn {removed.id} (+{removed.rooms} phòng hoàn PMS)",
                        next_state,
                        next_dec,
                    )
                    return removed
        raise KeyError("Không tìm thấy mã đơn đặt phòng.")

    def create_random_booking(
        self,
        user_id: str | None = None,
        dataset_id: str | None = None,
    ) -> tuple[BookingRecord, HotelState, RmsDecision]:
        profile = self.get_active_profile(dataset_id)
        state = self.get_active_state(dataset_id)
        decision = evaluate_rms_decision(profile, state)
        open_channels = [
            ch
            for ch in DEFAULT_CHANNELS
            if any(
                s.segment_id == ch.segment_id and s.is_open and s.booking_limit >= 1
                for s in decision.segments
            )
        ]
        if not open_channels:
            raise ValueError("Tất cả các kênh đã hết phòng hoặc bị khóa.")
        chosen = random.choice(open_channels)
        idx = len(self.bookings[profile.id]) + 1
        return self.create_booking(
            BookingCreateRequest(
                channel_id=chosen.id,
                guest_name=f"Khách {chosen.name.split()[0]} #{idx}",
                rooms=1,
                dataset_id=profile.id,
            ),
            source="pms_sim",
            user_id=user_id,
        )

    def _build_sync_log(
        self,
        dataset_id: str,
        trigger: str,
        state: HotelState,
        decision: RmsDecision,
    ) -> SyncLogEntry:
        open_channels = sum(
            1
            for ch in DEFAULT_CHANNELS
            if any(s.segment_id == ch.segment_id and s.is_open for s in decision.segments)
        )
        return SyncLogEntry(
            id=f"sync-{uuid.uuid4().hex[:8]}",
            dataset_id=dataset_id,
            timestamp=_now_str(),
            trigger=trigger,
            policy=state.active_policy,
            latency_ms=random.randint(85, 220),
            open_channels=open_channels,
            closed_channels=len(DEFAULT_CHANNELS) - open_channels,
            headline_multiplier=decision.headline_multiplier,
            shadow_price=decision.shadow_price,
        )

    def _append_sync_log(
        self,
        dataset_id: str,
        trigger: str,
        state: HotelState,
        decision: RmsDecision,
    ) -> SyncLogEntry:
        entry = self._build_sync_log(dataset_id, trigger, state, decision)
        self.sync_logs[dataset_id].insert(0, entry)
        self.sync_logs[dataset_id] = self.sync_logs[dataset_id][:35]
        return entry

    def trigger_manual_sync(
        self,
        trigger: str = "Đồng bộ thủ công",
        dataset_id: str | None = None,
    ) -> SyncLogEntry:
        profile = self.get_active_profile(dataset_id)
        state = self.get_active_state(dataset_id)
        decision = evaluate_rms_decision(profile, state)
        return self._append_sync_log(profile.id, trigger, state, decision)

    def get_admin_overview(self) -> AdminOverviewResponse:
        hotel_summaries: list[AdminHotelSummary] = []
        total_rooms = 0
        total_bookings = 0
        total_rev = 0.0
        occ_sum = 0.0

        for ds_id, profile in self.datasets.items():
            state = self.states[ds_id]
            decision = evaluate_rms_decision(profile, state)
            bks = self.bookings.get(ds_id, [])
            net_rev = round(sum(b.total_net_revenue for b in bks), 2)
            sold = state.total_rooms - state.remaining_rooms
            occ = round((sold / max(1, state.total_rooms)) * 100.0, 1)

            total_rooms += state.total_rooms
            total_bookings += len(bks)
            total_rev += net_rev
            occ_sum += occ

            hotel_summaries.append(
                AdminHotelSummary(
                    dataset_id=ds_id,
                    name=profile.name,
                    location=profile.location,
                    source=profile.source,
                    capacity=state.total_rooms,
                    remaining_rooms=state.remaining_rooms,
                    occupancy_pct=occ,
                    active_policy=state.active_policy,
                    shadow_price=decision.shadow_price,
                    headline_multiplier=decision.headline_multiplier,
                    bookings_count=len(bks),
                    net_revenue=net_rev,
                    currency=profile.currency,
                )
            )

        count = max(1, len(hotel_summaries))
        return AdminOverviewResponse(
            total_hotels=len(hotel_summaries),
            total_rooms=total_rooms,
            total_bookings=total_bookings,
            total_net_revenue=round(total_rev, 2),
            avg_occupancy_pct=round(occ_sum / count, 1),
            total_users=len(self.users),
            hotels=hotel_summaries,
        )

    def list_all_bookings(self) -> list[BookingRecord]:
        all_bks: list[BookingRecord] = []
        for bks in self.bookings.values():
            all_bks.extend(bks)
        return all_bks

    def list_all_sync_logs(self) -> list[SyncLogEntry]:
        all_logs: list[SyncLogEntry] = []
        for logs in self.sync_logs.values():
            all_logs.extend(logs)
        return all_logs[:60]


store = AppStore()
