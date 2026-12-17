import { Lock, TrendingUp, Unlock } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  POLICY_META,
  type HotelState,
  type RmsDecision,
} from '../../shared/types/rms';
import { formatMoney, formatShortMoney, getCurrencySymbol } from '../../shared/utils/format';

interface RmsPanelProps {
  hotelState: HotelState;
  decision: RmsDecision;
  currency: string;
}

export function RmsPanel({ hotelState, decision, currency }: RmsPanelProps) {
  const sym = getCurrencySymbol(currency);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-xs xl:col-span-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            2. RMS · Động cơ Toán học ({POLICY_META[hotelState.active_policy].shortLabel})
          </h2>
          <p className="text-xs text-slate-500">
            Xuất 2 lệnh điều phối theo số phòng trống &amp; dữ liệu lịch sử khách sạn
          </p>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-medium text-slate-500">Giá trị kỳ vọng V(t,x)</div>
          <div className="font-mono text-sm font-bold text-indigo-700">
            {formatMoney(decision.expected_future_revenue, currency, 0)}
          </div>
        </div>
      </div>

      {/* The 2 Explicit Commands */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wide text-slate-600 uppercase">
              Lệnh 1 · Đóng/Mở kênh
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                decision.closed_segments_count > 0
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {decision.open_segments_count} mở · {decision.closed_segments_count} khóa
            </span>
          </div>
          <p className="mt-1.5 text-xs font-medium text-slate-800">
            {decision.summary_command_1}
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wide text-indigo-700 uppercase">
              Lệnh 2 · Giá bán (r*)
            </span>
            <span className="rounded-full bg-indigo-600 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
              ×{decision.headline_multiplier.toFixed(2)}
            </span>
          </div>
          <p className="mt-1.5 text-xs font-medium text-indigo-950">
            {decision.summary_command_2}
          </p>
        </div>
      </div>

      {/* Segment Quota & Pricing Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600">
            <tr>
              <th className="px-3 py-2">Phân khúc</th>
              <th className="px-2 py-2 text-right">Giá gốc</th>
              <th className="px-2 py-2 text-right">Cầu kỳ vọng</th>
              <th className="px-2 py-2 text-right">Hạn ngạch</th>
              <th className="px-2 py-2 text-right">Hệ số / Giá mới</th>
              <th className="px-3 py-2 text-center">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {decision.segments.map((seg) => (
              <tr key={seg.segment_id} className={seg.is_open ? 'bg-white' : 'bg-rose-50/40'}>
                <td className="px-3 py-2">
                  <div className="font-semibold text-slate-800">{seg.short_name}</div>
                  <div className="text-[10px] text-slate-500">{seg.reason}</div>
                </td>
                <td className="px-2 py-2 text-right font-mono text-slate-700">
                  {formatMoney(seg.base_net_price, currency, 1)}
                </td>
                <td className="px-2 py-2 text-right font-mono text-slate-600">
                  {seg.expected_remaining_demand.toFixed(1)}
                </td>
                <td className="px-2 py-2 text-right font-mono font-semibold text-slate-800">
                  {seg.booking_limit}
                </td>
                <td className="px-2 py-2 text-right font-mono">
                  <span
                    className={
                      seg.multiplier > 1.01
                        ? 'font-bold text-indigo-700'
                        : 'text-slate-700'
                    }
                  >
                    ×{seg.multiplier.toFixed(2)}
                  </span>
                  <div className="text-[10px] text-slate-500">
                    {formatMoney(seg.dynamic_net_price, currency, 1)}
                  </div>
                </td>
                <td className="px-3 py-2 text-center">
                  {seg.is_open ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      <Unlock className="h-3 w-3" />
                      MỞ BÁN
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                      <Lock className="h-3 w-3" />
                      KHÓA
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Shadow Price Delta(t,x) Chart */}
      <div className="rounded-xl border border-slate-200 p-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
            Giá sàn phòng trống Δ(t,x) ({sym}) &amp; Hệ số giá (T-{hotelState.days_left})
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            Tại x={hotelState.remaining_rooms}: Δ={formatMoney(decision.shadow_price, currency, 0)}
          </span>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={decision.curve} margin={{ top: 6, right: 12, left: -6, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="remaining_rooms"
                tick={{ fontSize: 10, fill: '#64748b' }}
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 10, fill: '#64748b' }}
                tickFormatter={(v) => formatShortMoney(Number(v), currency)}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0.8, 2.0]}
                tick={{ fontSize: 10, fill: '#4f46e5' }}
                tickFormatter={(v) => `×${v}`}
              />
              <Tooltip
                formatter={(val, name) => {
                  const num = Number(val);
                  if (name === 'delta') return [formatMoney(num, currency, 0), 'Giá sàn Δ'];
                  return [`×${num.toFixed(2)}`, 'Hệ số giá OTA'];
                }}
                labelFormatter={(lbl) => `Còn ${lbl} phòng trống`}
                contentStyle={{ fontSize: '12px', borderRadius: '8px' }}
              />
              <ReferenceLine
                x={Math.min(
                  decision.curve[decision.curve.length - 1]?.remaining_rooms ?? 120,
                  Math.max(1, hotelState.remaining_rooms),
                )}
                yAxisId="left"
                stroke="#dc2626"
                strokeDasharray="4 4"
                label={{
                  value: `Hiện tại (${hotelState.remaining_rooms})`,
                  position: 'top',
                  fill: '#dc2626',
                  fontSize: 10,
                }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="delta"
                stroke="#0284c7"
                strokeWidth={2}
                dot={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="online_ta_multiplier"
                stroke="#4f46e5"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
