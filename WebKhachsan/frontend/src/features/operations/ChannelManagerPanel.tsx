import { ArrowRight, CheckCircle2, Lock, RefreshCw } from 'lucide-react';
import type { ChannelConfig, RmsDecision } from '../../shared/types/rms';
import { formatMoney } from '../../shared/utils/format';

interface ChannelManagerPanelProps {
  channels: ChannelConfig[];
  decision: RmsDecision;
  currency: string;
  isSyncing: boolean;
  onSyncNow: () => void;
  onGoToPortal: () => void;
}

export function ChannelManagerPanel({
  channels,
  decision,
  currency,
  isSyncing,
  onSyncNow,
  onGoToPortal,
}: ChannelManagerPanelProps) {
  const segDecisionMap = Object.fromEntries(
    decision.segments.map((s) => [s.segment_id, s]),
  );

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-3">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">3. Channel Manager</h2>
          <p className="text-xs text-slate-500">Đồng bộ giá &amp; đóng/mở lên OTA, Web</p>
        </div>
        <button
          type="button"
          onClick={onSyncNow}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          Đồng bộ
        </button>
      </div>

      <div className="space-y-2.5">
        {channels.map((ch) => {
          const segDec = segDecisionMap[ch.segment_id];
          const isOpen = segDec?.is_open ?? false;
          const retailPrice = segDec?.dynamic_retail_price ?? 0;
          const multiplier = segDec?.multiplier ?? 1;

          return (
            <div
              key={ch.id}
              className={`rounded-xl border p-3 transition-all ${
                isOpen
                  ? 'border-slate-200 bg-white'
                  : 'border-rose-200 bg-rose-50/50 opacity-85'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900">{ch.name}</div>
                  <div className="text-[11px] text-slate-500">{ch.badge}</div>
                </div>
                {isOpen ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    MỞ
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                    <Lock className="h-3 w-3" />
                    ĐÓNG
                  </span>
                )}
              </div>

              <div className="mt-2 flex items-baseline justify-between border-t border-slate-100 pt-2">
                <div>
                  <span className="text-[10px] text-slate-500">Giá hiển thị khách</span>
                  <div className="font-mono text-sm font-bold text-slate-900">
                    {isOpen ? formatMoney(retailPrice, currency, 1) : 'Ngừng nhận'}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500">Hạn ngạch / Hệ số</span>
                  <div className="font-mono text-xs font-semibold text-indigo-700">
                    {isOpen
                      ? `${segDec.booking_limit} phòng · ×${multiplier.toFixed(2)}`
                      : '0 phòng'}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onGoToPortal}
        className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
      >
        Thử đặt phòng trên Cổng Dịch vụ
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </section>
  );
}
