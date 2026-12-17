export type SegmentId =
  | 'direct'
  | 'online_ta'
  | 'groups'
  | 'offline_ta'
  | 'corporate';

export type PolicyId =
  | 'fcfs'
  | 'littlewood'
  | 'emsrb'
  | 'dp'
  | 'dp_pricing';

export type Role = 'customer' | 'hotel_owner' | 'admin';
export type RoomTypeId = 'superior' | 'deluxe' | 'suite';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: Role;
  hotel_id: string | null;
  created_at: string;
  active: boolean;
}

export interface AuthResponse {
  access_token: string;
  user: UserAccount;
}

export interface SegmentStats {
  id: SegmentId;
  name: string;
  short_name: string;
  net_price: number;
  retail_price: number;
  commission: number;
  median_lead_days: number;
  share_pct: number;
  bookings_count: number;
  last30_expected_demand: number;
  color: string;
  description: string;
}

export interface ChannelConfig {
  id: string;
  name: string;
  segment_id: SegmentId;
  badge: string;
  commission_rate: number;
  sync_target: string;
}

export interface HotelDatasetProfile {
  id: string;
  name: string;
  location: string;
  capacity: number;
  currency: string;
  ota_commission: number;
  source: 'builtin' | 'uploaded';
  total_rows: number;
  valid_bookings: number;
  canceled_rows: number;
  pre_t30_ratio: number;
  expected_last30_demand: number;
  segments: SegmentStats[];
  daily_lambdas: Record<SegmentId, number[]>;
  sample_rows: Record<string, string | number>[];
}

export interface HotelState {
  dataset_id: string;
  target_date: string;
  total_rooms: number;
  remaining_rooms: number;
  days_left: number;
  demand_scale: number;
  elasticity: number;
  occupancy_bias: number;
  active_policy: PolicyId;
}

export interface SegmentDecision {
  segment_id: SegmentId;
  name: string;
  short_name: string;
  base_net_price: number;
  base_retail_price: number;
  commission: number;
  expected_remaining_demand: number;
  protection_level: number | null;
  booking_limit: number;
  is_open: boolean;
  reason: string;
  multiplier: number;
  dynamic_net_price: number;
  dynamic_retail_price: number;
}

export interface CurvePoint {
  remaining_rooms: number;
  delta: number;
  direct_multiplier: number;
  online_ta_multiplier: number;
  corporate_multiplier: number;
}

export interface RmsDecision {
  dataset_id: string;
  policy: PolicyId;
  policy_label: string;
  shadow_price: number;
  expected_future_revenue: number;
  headline_multiplier: number;
  open_segments_count: number;
  closed_segments_count: number;
  segments: SegmentDecision[];
  curve: CurvePoint[];
  summary_command_1: string;
  summary_command_2: string;
}

export interface BookingRecord {
  id: string;
  dataset_id: string;
  hotel_name?: string;
  user_id?: string | null;
  timestamp: string;
  channel_id: string;
  channel_name: string;
  segment_id: SegmentId;
  guest_name: string;
  rooms: number;
  check_in: string;
  check_out: string;
  nights: number;
  adults: number;
  children: number;
  is_business_trip: boolean;
  room_type: RoomTypeId;
  room_type_label: string;
  retail_price_per_room: number;
  net_price_per_room: number;
  total_net_revenue: number;
  total_retail_price?: number;
  multiplier: number;
  policy_used: PolicyId;
  days_left_at_booking: number;
  source: 'portal' | 'pms_sim';
}

export interface PublicChannelOffer {
  channel_id: string;
  channel_name: string;
  badge: string;
  is_open: boolean;
  retail_price: number;
  available_rooms: number;
  is_peak_pricing: boolean;
  status_note: string;
}

export interface PublicHotelOfferResponse {
  dataset_id: string;
  hotel_name: string;
  location: string;
  currency: string;
  target_date: string;
  check_in: string;
  check_out: string;
  nights: number;
  season_note: string;
  room_type: RoomTypeId;
  room_type_label: string;
  remaining_rooms: number;
  total_rooms: number;
  offers: PublicChannelOffer[];
}

export interface SyncLogEntry {
  id: string;
  dataset_id: string;
  timestamp: string;
  trigger: string;
  policy: PolicyId;
  latency_ms: number;
  open_channels: number;
  closed_channels: number;
  headline_multiplier: number;
  shadow_price: number;
}

export interface SimulationRequest {
  nights: number;
  seed: number;
  demand_scale: number;
  capacity?: number;
  initial_sold_ratio?: number;
  elasticity: number;
  occupancy_bias: number;
}

export interface PolicySimResult {
  policy: PolicyId;
  label: string;
  pricing_mode: string;
  avg_last30_revenue: number;
  avg_occupancy_pct: number;
  delta_vs_fcfs_pct: number;
  avg_adr_net: number;
  avg_rejected: number;
}

export interface TradeoffPoint {
  bias: number;
  label: string;
  revenue_delta_pct: number;
  avg_revenue: number;
  occupancy_pct: number;
}

export interface SimulationResponse {
  dataset_id: string;
  dataset_name: string;
  capacity_used: number;
  elapsed_ms: number;
  results: PolicySimResult[];
  frontier: TradeoffPoint[];
}

export interface AdminHotelSummary {
  dataset_id: string;
  name: string;
  location: string;
  source: 'builtin' | 'uploaded';
  capacity: number;
  remaining_rooms: number;
  occupancy_pct: number;
  active_policy: PolicyId;
  shadow_price: number;
  headline_multiplier: number;
  bookings_count: number;
  net_revenue: number;
  currency: string;
}

export interface AdminOverviewResponse {
  total_hotels: number;
  total_rooms: number;
  total_bookings: number;
  total_net_revenue: number;
  avg_occupancy_pct: number;
  total_users: number;
  hotels: AdminHotelSummary[];
}

export const POLICY_META: Record<
  PolicyId,
  { label: string; shortLabel: string; pricingMode: string; summary: string }
> = {
  fcfs: {
    label: '1. FCFS (Ai đến trước phục vụ trước)',
    shortLabel: 'FCFS',
    pricingMode: 'Giá cố định',
    summary: 'Còn phòng là nhận mọi kênh với giá gốc. Dùng làm mốc so sánh.',
  },
  littlewood: {
    label: '2. Littlewood (2 hạng phòng)',
    shortLabel: 'Littlewood',
    pricingMode: 'Giá cố định',
    summary: 'Chỉ bảo vệ phòng cho phân khúc giá cao nhất trước các phân khúc còn lại.',
  },
  emsrb: {
    label: '3. EMSR-b hằng ngày (Belobaba, 1989)',
    shortLabel: 'EMSR-b',
    pricingMode: 'Giá cố định',
    summary: 'Gộp phân khúc giá cao tính mức bảo vệ lồng nhau & giới hạn bán BL mỗi ngày.',
  },
  dp: {
    label: '4. Quy hoạch động (QHĐ)',
    shortLabel: 'Quy hoạch động',
    pricingMode: 'Giá cố định',
    summary: 'Tính giá trị biên Δ(t,x) của một phòng trống; nhận khách trả ≥ Δ.',
  },
  dp_pricing: {
    label: '5. QHĐ + Định giá động (Tối ưu)',
    shortLabel: 'QHĐ + Định giá động',
    pricingMode: 'Giá động r*',
    summary: 'Kết hợp giá sàn Δ(t,x) và độ co giãn ε để chọn hệ số nhân giá r* mỗi ngày.',
  },
};
