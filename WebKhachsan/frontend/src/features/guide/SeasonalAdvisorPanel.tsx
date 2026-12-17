import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiClient } from '../../api/client';
import {
  POLICY_META,
  type HotelDatasetProfile,
  type PolicyId,
  type SeasonalAdvisorResponse,
  type SeasonTier,
} from '../../shared/types/rms';
import { formatMoney } from '../../shared/utils/format';

export interface SeasonalApplyPatch {
  active_policy: PolicyId;
  demand_scale: number;
  remaining_rooms: number;
  days_left: number;
  occupancy_bias: number;
}

interface SeasonalAdvisorPanelProps {
  activeProfile: HotelDatasetProfile;
  onApplyRecommendation?: (patch: SeasonalApplyPatch) => Promise<void>;
  isApplying?: boolean;
}

const QUICK_SEASON_DATES = [
  { label: 'Tết Nguyên Đán (01/02)', date: '2026-02-01' },
  { label: 'Lễ 30/4 – 1/5', date: '2026-04-30' },
  { label: 'Cao điểm Hè (15/07)', date: '2026-07-15' },
  { label: 'Quốc Khánh (02/09)', date: '2026-09-02' },
  { label: 'Thấp điểm (15/10)', date: '2026-10-15' },
  { label: 'Giáng sinh (24/12)', date: '2026-12-24' },
];

const TIER_STYLES: Record<
  SeasonTier,
  { badge: string; cardBorder: string; cardBg: string; barHex: string; shortModel: string }
> = {
  low: {
    badge: 'bg-emerald-100 text-emerald-800',
    cardBorder: 'border-emerald-200',
    cardBg: 'bg-emerald-50/40',
    barHex: '#10b981',
    shortModel: 'FCFS',
  },
  shoulder: {
    badge: 'bg-sky-100 text-sky-800',
    cardBorder: 'border-sky-200',
    cardBg: 'bg-sky-50/40',
    barHex: '#0284c7',
    shortModel: 'EMSR-b',
  },
  peak: {
    badge: 'bg-amber-100 text-amber-900',
    cardBorder: 'border-amber-200',
    cardBg: 'bg-amber-50/40',
    barHex: '#d97706',
    shortModel: 'QHĐ (DP)',
  },
  super_peak: {
    badge: 'bg-rose-100 text-rose-800',
    cardBorder: 'border-rose-200',
    cardBg: 'bg-rose-50/50',
    barHex: '#e11d48',
    shortModel: 'QHĐ + ĐGĐ',
  },
};

export function SeasonalAdvisorPanel({
  activeProfile,
  onApplyRecommendation,
  isApplying = false,
}: SeasonalAdvisorPanelProps) {
  const [queryMode, setQueryMode] = useState<'date' | 'month'>('date');
  const [selectedDate, setSelectedDate] = useState<string>('2026-04-30');
  const [selectedMonth, setSelectedMonth] = useState<number>(4);
  const [data, setData] = useState<SeasonalAdvisorResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [showDetails, setShowDetails] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    const params =
      queryMode === 'date' ? { target_date: selectedDate } : { month: selectedMonth };
    apiClient
      .getSeasonalAdvisor(params)
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setSelectedMonth(res.selected_month);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không tải được gợi ý theo mùa.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeProfile.id, queryMode, selectedDate, selectedMonth]);

  if (loading && !data) {
    return (
      <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-[#E7DFD5] bg-white text-sm text-[#6E6257]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        Đang phân tích chu kỳ 12 tháng cho {activeProfile.name}...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-xs text-rose-800">
        {error || 'Không tải được dữ liệu gợi ý mô hình theo mùa.'}
      </div>
    );
  }

  const rec = data.recommendation;
  const recStyle = TIER_STYLES[rec.season_tier];
  const chartData = data.months.map((m) => ({
    month: m.month_label,
    monthNum: m.month,
    demandPct: Math.round(m.demand_scale * 100),
    occPct: m.expected_occupancy_pct,
    bookingsCount: m.bookings_count ?? null,
    modelLabel: m.recommended_policy_label,
    season_tier: m.season_tier,
  }));

  const handleApply = async () => {
    if (!onApplyRecommendation) return;
    await onApplyRecommendation({
      active_policy: rec.recommended_policy,
      demand_scale: rec.suggested_demand_scale,
      remaining_rooms: rec.suggested_remaining_rooms,
      days_left: rec.suggested_days_left,
      occupancy_bias: rec.suggested_occupancy_bias,
    });
  };

  return (
    <section className="space-y-5 rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs sm:p-6">
      {/* Header + Date Selector & Quick Holidays */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-wider text-indigo-600 uppercase">
            <Compass className="h-4 w-4" />
            Gợi ý Mô hình theo Thời điểm trong Năm
          </div>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#1C1714]">
            Lịch khuyến nghị 12 tháng cho {data.hotel_name}
          </h2>
          <p className="mt-0.5 text-xs text-[#6E6257]">
            Chọn ngày hoặc bấm vào từng tháng để xem mô hình tối ưu nhất.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
            <Calendar className="h-4 w-4 text-indigo-600" />
            <span>Xem theo ngày:</span>
            <input
              type="date"
              value={queryMode === 'date' ? selectedDate : data.selected_date}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setQueryMode('date');
              }}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900"
            />
          </label>
          {loading && <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />}
        </div>
      </div>

      {/* Quick Seasonal / Holiday Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
          Mốc thời gian nhanh:
        </span>
        {QUICK_SEASON_DATES.map((item) => {
          const isSel = queryMode === 'date' && selectedDate === item.date;
          return (
            <button
              key={item.date}
              type="button"
              onClick={() => {
                setSelectedDate(item.date);
                setQueryMode('date');
              }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                isSel
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Featured Recommendation Card for Selected Month/Date */}
      <div className={`rounded-2xl border p-5 ${recStyle.cardBorder} ${recStyle.cardBg}`}>
        <div className="flex flex-col justify-between gap-4 border-b border-black/5 pb-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${recStyle.badge}`}>
                Tháng {rec.month} · {rec.season_label}
              </span>
              {rec.holiday_note && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-0.5 text-xs font-bold text-white">
                  <Sparkles className="h-3 w-3" />
                  {rec.holiday_note}
                </span>
              )}
              <span className="rounded-full bg-white px-3 py-0.5 text-xs font-semibold text-slate-700 shadow-2xs">
                Hiệu quả dự kiến: <strong className="text-indigo-700">{rec.expected_lift_range}</strong>
              </span>
            </div>

            <h3 className="mt-2.5 text-lg font-bold text-slate-900">
              Mô hình khuyên dùng:{' '}
              <span className="text-indigo-700">{POLICY_META[rec.recommended_policy].label}</span>
            </h3>
            <p className="mt-1 text-xs text-slate-700">{rec.seasonal_note}</p>
          </div>

          {onApplyRecommendation && (
            <button
              type="button"
              disabled={isApplying}
              onClick={() => void handleApply()}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1C1714] px-4 py-2.5 text-xs font-bold whitespace-nowrap text-[#F4E6D4] shadow-xs transition hover:bg-indigo-700 hover:text-white disabled:opacity-50"
            >
              {isApplying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang áp dụng...
                </>
              ) : (
                <>
                  Áp dụng cấu hình thời điểm này vào Vận hành
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>

        {/* 3 Clear Summary KPIs */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-3 shadow-2xs">
            <div className="text-[10px] font-semibold text-slate-500 uppercase">Phòng trống dự kiến</div>
            <div className="mt-0.5 font-mono text-sm font-bold whitespace-nowrap text-slate-900">
              {rec.suggested_remaining_rooms} / {activeProfile.capacity} phòng
            </div>
          </div>
          <div className="rounded-xl bg-white p-3 shadow-2xs">
            <div className="text-[10px] font-semibold text-slate-500 uppercase">Kênh mở bán</div>
            <div className="mt-0.5 font-mono text-sm font-bold whitespace-nowrap text-emerald-700">
              {rec.preview_open_segments} / 5 nhóm khách
            </div>
          </div>
          <div className="rounded-xl bg-white p-3 shadow-2xs">
            <div className="text-[10px] font-semibold text-slate-500 uppercase">Mức giá bán đề xuất</div>
            <div className="mt-0.5 font-mono text-sm font-bold whitespace-nowrap text-indigo-700">
              ×{rec.preview_multiplier.toFixed(2)} (Cầu {Math.round(rec.suggested_demand_scale * 100)}%)
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 12-Month Calendar Grid */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <CalendarDays className="h-4 w-4 text-indigo-600" />
            Bấm vào từng tháng để xem mô hình đề xuất (12 tháng trong năm)
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {data.months.map((m) => {
            const st = TIER_STYLES[m.season_tier];
            const active = m.month === rec.month;
            return (
              <button
                key={m.month}
                type="button"
                onClick={() => {
                  setSelectedMonth(m.month);
                  setQueryMode('month');
                }}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{m.month_label}</span>
                  <span className="font-mono text-[11px] font-semibold text-slate-500">
                    {Math.round(m.demand_scale * 100)}%
                  </span>
                </div>
                <div className="mt-1.5">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${st.badge}`}
                  >
                    {st.shortModel}
                  </span>
                </div>
                <div className="mt-1.5 text-[11px] text-slate-500">
                  Lấp đầy ~{m.expected_occupancy_pct}%
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Detailed Reasons, Action Checklist, 12-Month Chart & Technical Source Badge */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/50">
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-slate-800 hover:text-indigo-700"
        >
          <span>
            {showDetails
              ? 'Ẩn giải thích chi tiết & Biểu đồ 12 tháng'
              : 'Hiện giải thích chi tiết, Checklist hành động & Biểu đồ 12 tháng'}
          </span>
          {showDetails ? (
            <ChevronUp className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </button>

        {showDetails && (
          <div className="space-y-4 border-t border-slate-200 p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                {data.seasonality_profile_label}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  data.data_source === 'empirical_csv'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {data.data_source === 'empirical_csv'
                  ? `✓ ${data.data_source_label}`
                  : `ℹ ${data.data_source_label} · Upload CSV đủ 12 tháng để tính từ dữ liệu thật`}
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200">
                Giá sàn tối thiểu Δ = {formatMoney(rec.preview_shadow_price, data.currency, 0)}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl bg-white p-3.5 text-xs text-slate-700 ring-1 ring-slate-200/70">
                <div className="mb-1.5 font-bold text-slate-900">Vì sao nên chọn mô hình này?</div>
                <ul className="space-y-1.5">
                  {rec.reasons.map((r) => (
                    <li key={r} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-white p-3.5 text-xs text-slate-700 ring-1 ring-slate-200/70">
                <div className="mb-1.5 font-bold text-slate-900">Việc quản lý cần làm ngay</div>
                <ul className="space-y-1.5">
                  {rec.action_checklist.map((c) => (
                    <li key={c} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="mb-2 text-xs font-bold text-slate-800">
                Biểu đồ Cầu dự báo 12 tháng (%) &amp; Ngưỡng chuyển mô hình (100% = Mức chuẩn)
              </div>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `${v}%`} />
                    <ReferenceLine y={100} stroke="#64748b" strokeDasharray="4 4" />
                    <Tooltip
                      formatter={(val) => [`${val}% nhu cầu chuẩn`, 'Mức cầu dự báo']}
                      labelFormatter={(lbl, payload) => {
                        const row = payload?.[0]?.payload;
                        if (!row) return String(lbl);
                        const bkPart =
                          row.bookingsCount !== null ? ` · ${row.bookingsCount} phòng CSV` : '';
                        return `${lbl} · Gợi ý: ${row.modelLabel} (Lấp đầy ~${row.occPct}%${bkPart})`;
                      }}
                      contentStyle={{ fontSize: '12px', borderRadius: '10px', borderColor: '#e2e8f0' }}
                    />
                    <Bar dataKey="demandPct" radius={[6, 6, 0, 0]} maxBarSize={36}>
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.monthNum}
                          fill={TIER_STYLES[entry.season_tier as SeasonTier].barHex}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
