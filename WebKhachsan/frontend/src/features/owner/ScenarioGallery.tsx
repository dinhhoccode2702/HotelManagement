import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Lightbulb,
  Loader2,
  Lock,
  Play,
  Unlock,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiClient } from '../../api/client';
import { CollapsibleSection } from '../../shared/components/CollapsibleSection';
import {
  POLICY_META,
  type HotelDatasetProfile,
  type HotelState,
  type ScenarioPresetId,
  type TestScenarioItem,
} from '../../shared/types/rms';
import { formatMoney, formatShortMoney } from '../../shared/utils/format';

interface ScenarioGalleryProps {
  activeProfile: HotelDatasetProfile;
  activeState: HotelState;
  isApplying: boolean;
  onApplyScenario: (preset: ScenarioPresetId) => Promise<void>;
}

type ChartMetric = 'multiplier' | 'revenue' | 'shadow_price';

const CATEGORY_STYLE: Record<
  TestScenarioItem['category'],
  { border: string; topBar: string; badgeCls: string; barHex: string }
> = {
  normal: {
    border: 'border-sky-200/90',
    topBar: 'bg-sky-500',
    badgeCls: 'bg-sky-100 text-sky-800',
    barHex: '#0284c7',
  },
  peak: {
    border: 'border-amber-200/90',
    topBar: 'bg-amber-500',
    badgeCls: 'bg-amber-100 text-amber-900',
    barHex: '#d97706',
  },
  critical: {
    border: 'border-rose-200/90',
    topBar: 'bg-rose-600',
    badgeCls: 'bg-rose-100 text-rose-800',
    barHex: '#e11d48',
  },
  low: {
    border: 'border-emerald-200/90',
    topBar: 'bg-emerald-500',
    badgeCls: 'bg-emerald-100 text-emerald-800',
    barHex: '#059669',
  },
};

export function ScenarioGallery({
  activeProfile,
  activeState,
  isApplying,
  onApplyScenario,
}: ScenarioGalleryProps) {
  const [scenarios, setScenarios] = useState<TestScenarioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('multiplier');
  const [applyingId, setApplyingId] = useState<ScenarioPresetId | null>(null);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    apiClient
      .getPmsScenarios()
      .then((res) => {
        if (!cancelled) {
          setScenarios(res.scenarios);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không tải được kịch bản test.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeProfile.id]);

  const handleRunScenario = async (preset: ScenarioPresetId) => {
    setApplyingId(preset);
    try {
      await onApplyScenario(preset);
    } finally {
      setApplyingId(null);
    }
  };

  const toggleCardDetail = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isScenarioActive = (sc: TestScenarioItem) =>
    sc.state.remaining_rooms === activeState.remaining_rooms &&
    sc.state.days_left === activeState.days_left &&
    sc.state.active_policy === activeState.active_policy &&
    Math.abs(sc.state.demand_scale - activeState.demand_scale) < 0.05;

  const chartData = scenarios.map((sc) => ({
    id: sc.id,
    name: sc.badge,
    fullTitle: sc.title,
    category: sc.category,
    multiplier: Number(sc.headline_multiplier.toFixed(2)),
    revenue: Math.round(sc.expected_future_revenue),
    shadow_price: Math.round(sc.shadow_price),
    closed_count: sc.closed_segments_count,
  }));

  if (loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center rounded-2xl border border-[#E7DFD5] bg-white text-sm text-[#6E6257]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#9A6F3A]" />
        Đang chuẩn bị 6 kịch bản cho {activeProfile.name}...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <div className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-indigo-600 uppercase">
              <FlaskConical className="h-4 w-4" />
              Kịch bản Kiểm thử Trực quan · {activeProfile.name}
            </div>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#1C1714]">
              6 tình huống thực tế của khách sạn ({activeProfile.capacity} phòng)
            </h1>
            <p className="mt-0.5 text-xs text-[#6E6257]">
              Chọn một tình huống bất kỳ để áp dụng ngay vào màn hình Vận hành.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">
              <Unlock className="h-3.5 w-3.5" />
              Kênh mở bán
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 font-semibold text-rose-800">
              <Lock className="h-3.5 w-3.5" />
              Kênh đã khóa
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* 6 Visual Scenario Cards First */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {scenarios.map((sc) => {
          const style = CATEGORY_STYLE[sc.category];
          const isActive = isScenarioActive(sc);
          const isDetailOpen = Boolean(expandedCards[sc.id]);
          const busy = isApplying && applyingId === sc.id;

          return (
            <article
              key={sc.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition hover:shadow-md ${
                isActive ? 'border-indigo-500 ring-2 ring-indigo-500/20' : style.border
              }`}
            >
              <div className={`h-1.5 w-full ${style.topBar}`} />

              <div className="flex flex-1 flex-col gap-3.5 p-5">
                {/* Title + Occupancy */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${style.badgeCls}`}
                      >
                        {sc.badge}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        Còn {sc.state.remaining_rooms}/{sc.state.total_rooms} phòng · Còn{' '}
                        {sc.state.days_left} ngày
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <CheckCircle2 className="h-3 w-3" />
                          Đang áp dụng
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">{sc.title}</h3>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">
                      Lấp đầy
                    </div>
                    <div className="font-mono text-lg font-bold text-slate-900">
                      {sc.occupancy_pct.toFixed(1)}%
                    </div>
                  </div>
                </div>

                {/* 3 Easy KPIs */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-slate-200 p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">
                      Kênh mở / khóa
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-bold whitespace-nowrap text-slate-900">
                      <span className="text-emerald-700">{sc.open_segments_count} mở</span> ·{' '}
                      <span className="text-rose-700">{sc.closed_segments_count} khóa</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">
                      Mức giá bán
                    </div>
                    <div className="mt-0.5 font-mono text-sm font-bold whitespace-nowrap text-indigo-700">
                      ×{sc.headline_multiplier.toFixed(2)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-2.5">
                    <div className="text-[10px] font-semibold text-slate-500 uppercase">
                      Doanh thu dự kiến
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-bold whitespace-nowrap text-slate-900">
                      {formatMoney(sc.expected_future_revenue, activeProfile.currency, 0)}
                    </div>
                  </div>
                </div>

                {/* 5 Channel Status Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {sc.segments.map((seg) => (
                    <span
                      key={seg.segment_id}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        seg.is_open
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-rose-200 bg-rose-50 text-rose-700 line-through'
                      }`}
                    >
                      {seg.is_open ? (
                        <Unlock className="h-3 w-3 shrink-0" />
                      ) : (
                        <Lock className="h-3 w-3 shrink-0" />
                      )}
                      {seg.short_name}
                      {seg.is_open && (
                        <span className="font-mono text-[10px] opacity-85">
                          · ×{seg.multiplier.toFixed(2)}
                        </span>
                      )}
                    </span>
                  ))}
                </div>

                {/* Collapsible Per-Card Detailed Story & Math Params */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleCardDetail(sc.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    {isDetailOpen ? (
                      <>
                        Ẩn giải thích chi tiết <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Xem giải thích &amp; thông số kỹ thuật <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>

                  {isDetailOpen && (
                    <div className="mt-2.5 space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                      <p className="text-slate-700">{sc.story}</p>
                      <div className="flex items-start gap-2 rounded-lg bg-amber-50/80 px-2.5 py-2 text-amber-950">
                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>{sc.expected_insight}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-0.5 text-[11px] text-slate-600">
                        <span>
                          Mô hình: <strong>{POLICY_META[sc.state.active_policy].shortLabel}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Cầu dự báo: <strong>{Math.round(sc.state.demand_scale * 100)}%</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Giá sàn Δ:{' '}
                          <strong>{formatMoney(sc.shadow_price, activeProfile.currency, 0)}</strong>
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* CTA Button */}
                <button
                  type="button"
                  disabled={isApplying}
                  onClick={() => void handleRunScenario(sc.id)}
                  className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1C1714] px-4 py-2.5 text-xs font-bold text-[#F4E6D4] transition hover:bg-indigo-700 hover:text-white disabled:opacity-50"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Đang áp dụng...
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Áp dụng kịch bản này
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Collapsible Comparison Chart & Matrix Table */}
      <CollapsibleSection
        title="Biểu đồ & Bảng đối chiếu chi tiết 6 kịch bản"
        subtitle="Mở ra khi muốn so sánh hệ số giá, doanh thu kỳ vọng và giá sàn Δ trên cùng biểu đồ"
        badge="6 kịch bản"
        defaultOpen={false}
      >
        <div className="space-y-6">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-bold text-slate-800">
                Biểu đồ cột đối chiếu 6 kịch bản
              </div>
              <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setChartMetric('multiplier')}
                  className={`rounded-lg px-3 py-1 transition ${
                    chartMetric === 'multiplier'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Hệ số giá (×)
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('revenue')}
                  className={`rounded-lg px-3 py-1 transition ${
                    chartMetric === 'revenue'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Doanh thu kỳ vọng
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('shadow_price')}
                  className={`rounded-lg px-3 py-1 transition ${
                    chartMetric === 'shadow_price'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Giá sàn Δ
                </button>
              </div>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v) =>
                      chartMetric === 'multiplier'
                        ? `×${Number(v).toFixed(2)}`
                        : formatShortMoney(Number(v), activeProfile.currency)
                    }
                  />
                  <Tooltip
                    formatter={(val) => {
                      const num = Number(val);
                      if (chartMetric === 'multiplier') return [`×${num.toFixed(2)}`, 'Hệ số giá OTA'];
                      if (chartMetric === 'revenue') {
                        return [
                          formatMoney(num, activeProfile.currency, 0),
                          'Doanh thu kỳ vọng còn lại',
                        ];
                      }
                      return [formatMoney(num, activeProfile.currency, 0), 'Giá sàn giữ phòng Δ'];
                    }}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTitle ?? ''}
                    contentStyle={{ fontSize: '12px', borderRadius: '10px', borderColor: '#e2e8f0' }}
                  />
                  <Bar dataKey={chartMetric} radius={[8, 8, 0, 0]} maxBarSize={64}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={CATEGORY_STYLE[entry.category as TestScenarioItem['category']].barHex}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-600">
                <tr>
                  <th className="px-3.5 py-2.5">Kịch bản</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">Phòng trống</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">Ngày còn</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">Mô hình</th>
                  <th className="px-3 py-2.5 text-center whitespace-nowrap">Mở / Khóa</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">Hệ số r*</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">Doanh thu kỳ vọng</th>
                  <th className="px-3.5 py-2.5 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scenarios.map((sc) => (
                  <tr key={sc.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900">{sc.title}</td>
                    <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                      {sc.state.remaining_rooms}/{sc.state.total_rooms}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                      {sc.state.days_left} ngày
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-700">
                      {POLICY_META[sc.state.active_policy].shortLabel}
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono whitespace-nowrap">
                      <span className="font-semibold text-emerald-700">
                        {sc.open_segments_count}
                      </span>{' '}
                      /{' '}
                      <span className="font-semibold text-rose-700">
                        {sc.closed_segments_count}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-bold whitespace-nowrap text-indigo-700">
                      ×{sc.headline_multiplier.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold whitespace-nowrap text-slate-900">
                      {formatMoney(sc.expected_future_revenue, activeProfile.currency, 0)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isApplying}
                        onClick={() => void handleRunScenario(sc.id)}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        Chạy thử
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </CollapsibleSection>
    </div>
  );
}
