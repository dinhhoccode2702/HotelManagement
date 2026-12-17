from typing import Any, Literal
from pydantic import BaseModel, Field

SegmentId = Literal["direct", "online_ta", "groups", "offline_ta", "corporate"]
PolicyId = Literal["fcfs", "littlewood", "emsrb", "dp", "dp_pricing"]
Role = Literal["customer", "hotel_owner", "admin"]
RoomTypeId = Literal["superior", "deluxe", "suite"]


class UserAccount(BaseModel):
    id: str
    name: str
    email: str
    role: Role
    hotel_id: str | None = None
    created_at: str
    active: bool = True


class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=4, max_length=120)
    password: str = Field(min_length=4, max_length=100)


class AuthResponse(BaseModel):
    access_token: str
    user: UserAccount


class SegmentStats(BaseModel):
    id: SegmentId
    name: str
    short_name: str
    net_price: float
    retail_price: float
    commission: float
    median_lead_days: float
    share_pct: float
    bookings_count: int
    last30_expected_demand: float
    color: str
    description: str


class ChannelConfig(BaseModel):
    id: str
    name: str
    segment_id: SegmentId
    badge: str
    commission_rate: float
    sync_target: str


class HotelDatasetProfile(BaseModel):
    id: str
    name: str
    location: str
    capacity: int
    currency: str = "VND"
    ota_commission: float = 0.15
    source: Literal["builtin", "uploaded"] = "builtin"
    total_rows: int
    valid_bookings: int
    canceled_rows: int
    pre_t30_ratio: float
    expected_last30_demand: float
    segments: list[SegmentStats]
    daily_lambdas: dict[SegmentId, list[float]]
    sample_rows: list[dict[str, Any]]
    months_covered: int = 0
    monthly_demand_index: dict[int, float] = Field(default_factory=dict)
    monthly_booking_counts: dict[int, int] = Field(default_factory=dict)


class HotelState(BaseModel):
    dataset_id: str
    target_date: str = "30/4"
    total_rooms: int
    remaining_rooms: int
    days_left: int = 30
    demand_scale: float = 1.0
    elasticity: float = 1.0
    occupancy_bias: float = 0.0
    active_policy: PolicyId = "dp_pricing"


class HotelStatePatch(BaseModel):
    remaining_rooms: int | None = None
    days_left: int | None = None
    demand_scale: float | None = None
    elasticity: float | None = None
    occupancy_bias: float | None = None
    active_policy: PolicyId | None = None


class SegmentDecision(BaseModel):
    segment_id: SegmentId
    name: str
    short_name: str
    base_net_price: float
    base_retail_price: float
    commission: float
    expected_remaining_demand: float
    protection_level: int | None = None
    booking_limit: int
    is_open: bool
    reason: str
    multiplier: float
    dynamic_net_price: float
    dynamic_retail_price: float


class CurvePoint(BaseModel):
    remaining_rooms: int
    delta: float
    direct_multiplier: float
    online_ta_multiplier: float
    corporate_multiplier: float


class RmsDecision(BaseModel):
    dataset_id: str
    policy: PolicyId
    policy_label: str
    shadow_price: float
    expected_future_revenue: float
    headline_multiplier: float
    open_segments_count: int
    closed_segments_count: int
    segments: list[SegmentDecision]
    curve: list[CurvePoint]
    summary_command_1: str
    summary_command_2: str


class BookingCreateRequest(BaseModel):
    channel_id: str
    guest_name: str = Field(min_length=1, max_length=120)
    rooms: int = Field(ge=1, le=20)
    dataset_id: str | None = None
    check_in: str | None = None
    check_out: str | None = None
    adults: int = Field(default=2, ge=1, le=20)
    children: int = Field(default=0, ge=0, le=10)
    is_business_trip: bool = False
    room_type: RoomTypeId = "superior"


class BookingRecord(BaseModel):
    id: str
    dataset_id: str
    hotel_name: str = ""
    user_id: str | None = None
    timestamp: str
    channel_id: str
    channel_name: str
    segment_id: SegmentId
    guest_name: str
    rooms: int
    check_in: str = "2026-04-30"
    check_out: str = "2026-05-01"
    nights: int = 1
    adults: int = 2
    children: int = 0
    is_business_trip: bool = False
    room_type: RoomTypeId = "superior"
    room_type_label: str = "Phòng Superior hướng vườn"
    retail_price_per_room: float
    net_price_per_room: float
    total_net_revenue: float
    total_retail_price: float = 0.0
    multiplier: float
    policy_used: PolicyId
    days_left_at_booking: int
    source: Literal["portal", "pms_sim"] = "portal"


class PublicChannelOffer(BaseModel):
    channel_id: str
    channel_name: str
    badge: str
    is_open: bool
    retail_price: float
    available_rooms: int
    is_peak_pricing: bool
    status_note: str


class PublicHotelOfferResponse(BaseModel):
    dataset_id: str
    hotel_name: str
    location: str
    currency: str
    target_date: str
    check_in: str = "2026-04-30"
    check_out: str = "2026-05-01"
    nights: int = 1
    season_note: str = ""
    room_type: RoomTypeId = "superior"
    room_type_label: str = "Phòng Superior hướng vườn"
    remaining_rooms: int
    total_rooms: int
    offers: list[PublicChannelOffer]


class SyncLogEntry(BaseModel):
    id: str
    dataset_id: str
    timestamp: str
    trigger: str
    policy: PolicyId
    latency_ms: int
    open_channels: int
    closed_channels: int
    headline_multiplier: float
    shadow_price: float


class SimulationRequest(BaseModel):
    nights: int = Field(default=300, ge=50, le=1000)
    seed: int = 42
    demand_scale: float = Field(default=1.0, ge=0.4, le=2.5)
    capacity: int | None = Field(default=None, ge=20, le=1000)
    initial_sold_ratio: float | None = Field(default=None, ge=0.1, le=0.95)
    elasticity: float = Field(default=1.0, ge=0.3, le=2.5)
    occupancy_bias: float = Field(default=0.0, ge=0.0, le=100.0)


class PolicySimResult(BaseModel):
    policy: PolicyId
    label: str
    pricing_mode: str
    avg_last30_revenue: int
    avg_occupancy_pct: float
    delta_vs_fcfs_pct: float
    avg_adr_net: float
    avg_rejected: float


class TradeoffPoint(BaseModel):
    bias: float
    label: str
    revenue_delta_pct: float
    avg_revenue: int
    occupancy_pct: float


class SimulationResponse(BaseModel):
    dataset_id: str
    dataset_name: str
    capacity_used: int
    elapsed_ms: int
    results: list[PolicySimResult]
    frontier: list[TradeoffPoint]


class AdminHotelSummary(BaseModel):
    dataset_id: str
    name: str
    location: str
    source: Literal["builtin", "uploaded"]
    capacity: int
    remaining_rooms: int
    occupancy_pct: float
    active_policy: PolicyId
    shadow_price: float
    headline_multiplier: float
    bookings_count: int
    net_revenue: float
    currency: str


class AdminOverviewResponse(BaseModel):
    total_hotels: int
    total_rooms: int
    total_bookings: int
    total_net_revenue: float
    avg_occupancy_pct: float
    total_users: int
    hotels: list[AdminHotelSummary]
