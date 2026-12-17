import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import {
  POLICY_META,
  type BookingRecord,
  type ChannelConfig,
  type HotelDatasetProfile,
  type HotelState,
  type RmsDecision,
  type SyncLogEntry,
} from '../../shared/types/rms';
import { formatMoney } from '../../shared/utils/format';
import { ChannelManagerPanel } from './ChannelManagerPanel';
import { PmsPanel } from './PmsPanel';
import { RmsPanel } from './RmsPanel';

interface OperationsDashboardProps {
  activeProfile: HotelDatasetProfile;
  hotelState: HotelState;
  decision: RmsDecision;
  channels: ChannelConfig[];
  bookings: BookingRecord[];
  syncLogs: SyncLogEntry[];
  isSyncing: boolean;
  onUpdateState: (
    patch: Partial<
      Pick<
        HotelState,
        | 'remaining_rooms'
        | 'days_left'
        | 'demand_scale'
        | 'elasticity'
        | 'occupancy_bias'
        | 'active_policy'
      >
    >,
  ) => void;
  onApplyPreset: (preset: 'slide8' | 'slide5' | 'scarce' | 'low_season') => void;
  onSimulateRandomBooking: () => void;
  onAdvanceDay: () => void;
  onReset: () => void;
  onSyncNow: () => void;
  onGoToPortal: () => void;
}

export function OperationsDashboard({
  activeProfile,
  hotelState,
  decision,
  channels,
  bookings,
  syncLogs,
  isSyncing,
  onUpdateState,
  onApplyPreset,
  onSimulateRandomBooking,
  onAdvanceDay,
  onReset,
  onSyncNow,
  onGoToPortal,
}: OperationsDashboardProps) {
  return (
    <div className="space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-indigo-600 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Chuỗi vận hành tự động · {activeProfile.name}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Mọi phép tính hạn ngạch (EMSR-b, Littlewood), quy hoạch động (Δ) và hệ số giá (r*) chạy trực tiếp trên Python FastAPI theo dữ liệu đã hiệu chỉnh của khách sạn đang chọn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onApplyPreset('slide8')}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            Mặc định T-30
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('slide5')}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            EMSR-b (Slide 5)
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('scarce')}
            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
          >
            Cháy phòng (+30% cầu)
          </button>
          <button
            type="button"
            onClick={() => onApplyPreset('low_season')}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Mùa thấp điểm
          </button>
        </div>
      </div>

      {/* 3-Column Pipeline Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <PmsPanel
          hotelState={hotelState}
          currency={activeProfile.currency}
          onUpdateState={onUpdateState}
          onSimulateRandomBooking={onSimulateRandomBooking}
          onAdvanceDay={onAdvanceDay}
          onReset={onReset}
        />

        <RmsPanel
          hotelState={hotelState}
          decision={decision}
          currency={activeProfile.currency}
        />

        <ChannelManagerPanel
          channels={channels}
          decision={decision}
          currency={activeProfile.currency}
          isSyncing={isSyncing}
          onSyncNow={onSyncNow}
          onGoToPortal={onGoToPortal}
        />
      </div>

      {/* Bottom Row: Bookings Feed + Sync Logs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Nhật ký Đặt phòng PMS (Thời gian thực)
            </h3>
            <span className="text-xs text-slate-500">{bookings.length} giao dịch gần nhất</span>
          </div>
          {bookings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
              Chưa có giao dịch mới. Nhấn <strong>Đặt 1 phòng</strong> hoặc vào tab{' '}
              <strong>Cổng Đặt Phòng</strong> để đặt thử.
            </div>
          ) : (
            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-800">
                      {b.guest_name} · <span className="text-indigo-700">{b.channel_name}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {b.timestamp} · T-{b.days_left_at_booking} · {b.rooms} phòng ·{' '}
                      {POLICY_META[b.policy_used].shortLabel} (×{b.multiplier.toFixed(2)})
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="font-bold text-emerald-700">
                      +{formatMoney(b.total_net_revenue, activeProfile.currency, 1)}
                    </div>
                    <div className="text-[10px] text-slate-500">thực nhận</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Lịch sử Đồng bộ Channel Manager (API)
            </h3>
            <span className="text-xs text-slate-500">Tự động đẩy sau vài giây</span>
          </div>
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {syncLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  {log.closed_channels > 0 ? (
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  )}
                  <div>
                    <div className="font-semibold text-slate-800">{log.trigger}</div>
                    <div className="text-[11px] text-slate-500">
                      {log.timestamp} · {POLICY_META[log.policy].shortLabel} · Δ=
                      {log.shadow_price.toFixed(1)} · ×{log.headline_multiplier.toFixed(2)}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono text-[11px]">
                  <div className="font-semibold text-slate-700">
                    {log.open_channels}/6 kênh mở
                  </div>
                  <div className="text-slate-400">{log.latency_ms} ms</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
