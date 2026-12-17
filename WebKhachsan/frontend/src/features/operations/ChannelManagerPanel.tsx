import { ArrowRight, CheckCircle2, Globe2, Lock, RefreshCw } from 'lucide-react';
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

  const openCount = channels.filter((ch) => segDecisionMap[ch.segment_id]?.is_open).length;

  return (
    <section className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <Globe2 className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                3. Kênh bán (Channel Manager)
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                {openCount}/{channels.length} kênh đang bán
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSyncNow}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition hover:bg-emerald-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            Đồng bộ ngay
          </button>
          <button
            type="button"
            onClick={onGoToPortal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-indigo-700 transition hover:bg-indigo-100"
          >
            Xem Mô phỏng 5 Mô hình
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {channels.map((ch) => {
          const segDec = segDecisionMap[ch.segment_id];
          const isOpen = segDec?.is_open ?? false;
          const retailPrice = segDec?.dynamic_retail_price ?? 0;
          const multiplier = segDec?.multiplier ?? 1;
          const isSurge = isOpen && multiplier > 1.01;

          return (
            <div
              key={ch.id}
              className={`rounded-xl border p-4 transition-all ${
                !isOpen
                  ? 'border-rose-200 bg-rose-50/50 opacity-85'
                  : isSurge
                    ? 'border-amber-200 bg-amber-50/25'
                    : 'border-slate-200 bg-white hover:border-emerald-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">{ch.name}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{ch.badge}</div>
                </div>
                {isOpen ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    ĐANG MỞ
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-rose-800">
                    <Lock className="h-3 w-3" />
                    ĐÃ KHÓA
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-end justify-between gap-2 border-t border-slate-100 pt-3">
                <div>
                  <span className="text-[11px] text-slate-500">Giá hiển thị khách</span>
                  <div className="font-mono text-base font-bold whitespace-nowrap text-slate-900">
                    {isOpen ? formatMoney(retailPrice, currency, 0) : 'Ngừng nhận đơn'}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500">Tối đa · Hệ số</span>
                  <div className="mt-0.5 flex items-center justify-end gap-1.5 font-mono text-xs font-semibold whitespace-nowrap">
                    {isOpen ? (
                      <>
                        <span className="text-slate-700">{segDec.booking_limit} phòng</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            isSurge
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          ×{multiplier.toFixed(2)}
                        </span>
                      </>
                    ) : (
                      <span className="text-rose-600">0 phòng</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
