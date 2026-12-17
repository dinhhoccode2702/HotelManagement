import { useEffect, useState } from 'react';
import { Loader2, Play, RefreshCw, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiClient } from '../../api/client';
import type {
  HotelDatasetProfile,
  SimulationRequest,
  SimulationResponse,
} from '../../shared/types/rms';
import { formatMoney, formatShortMoney } from '../../shared/utils/format';

interface SimulationLabProps {
  activeProfile: HotelDatasetProfile;
}

export function SimulationLab({ activeProfile }: SimulationLabProps) {
  const [req, setReq] = useState<SimulationRequest>({
    nights: 300,
    seed: 42,
    demand_scale: 1.0,
    capacity: activeProfile.capacity,
    elasticity: 1.0,
    occupancy_bias: 0.0,
  });
  const [simData, setSimData] = useState<SimulationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Sync default capacity when active hotel dataset changes
  useEffect(() => {
    setReq((prev) => ({
      ...prev,
      capacity: activeProfile.capacity,
      demand_scale: 1.0,
    }));
  }, [activeProfile.id, activeProfile.capacity]);

  const executeSimulation = async (payload: SimulationRequest) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.runSimulation(payload);
      setSimData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi chạy mô phỏng');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void executeSimulation(req);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProfile.id, req.nights, req.demand_scale, req.capacity, req.elasticity]);

  const results = simData?.results ?? [];
  const frontier = simData?.frontier ?? [];
  const bestResult =
    results.length > 0
      ? results.reduce((best, cur) =>
          cur.avg_last30_revenue > best.avg_last30_revenue ? cur : best,
        )
      : null;

  const barColors = ['#94a3b8', '#f59e0b', '#0ea5e9', '#6366f1', '#10b981'];
  const currency = activeProfile.currency;
  const minCap = Math.max(20, Math.round(activeProfile.capacity * 0.7));
  const maxCap = Math.round(activeProfile.capacity * 1.1);

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Mô phỏng Monte Carlo trên dữ liệu: {activeProfile.name}
            </h2>
            <p className="text-xs text-slate-500">
              Thực thi trên Python NumPy/SciPy với chuỗi khách dùng chung (seed={req.seed}) ·{' '}
              {simData ? (
                <span className="font-mono font-semibold text-indigo-700">
                  {simData.elapsed_ms} ms
                </span>
              ) : (
                'Đang tính...'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setReq((c) => ({
                  ...c,
                  nights: 300,
                  demand_scale: 1.0,
                  capacity: activeProfile.capacity,
                  elasticity: 1.0,
                }))
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Chuẩn (100% sức chứa)
            </button>
            <button
              type="button"
              onClick={() =>
                setReq((c) => ({
                  ...c,
                  demand_scale: 1.3,
                  capacity: activeProfile.capacity,
                }))
              }
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
            >
              Nhu cầu +30%
            </button>
            <button
              type="button"
              onClick={() =>
                setReq((c) => ({
                  ...c,
                  demand_scale: 1.0,
                  capacity: Math.round(activeProfile.capacity * 0.9),
                }))
              }
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
            >
              Sức chứa 90% (Cầu &gt; Cung)
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void executeSimulation(req)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Chạy lại
            </button>
          </div>
        </div>

        {/* Sliders */}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
              <span>Số đêm mô phỏng</span>
              <span className="font-mono font-bold">{req.nights} đêm</span>
            </div>
            <input
              type="range"
              min={50}
              max={500}
              step={50}
              value={req.nights}
              onChange={(e) => setReq({ ...req, nights: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
              <span>Cú sốc nhu cầu</span>
              <span className="font-mono font-bold">
                {Math.round(req.demand_scale * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.8}
              step={0.1}
              value={req.demand_scale}
              onChange={(e) => setReq({ ...req, demand_scale: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
              <span>Sức chứa (C)</span>
              <span className="font-mono font-bold">
                {req.capacity ?? activeProfile.capacity} phòng
              </span>
            </div>
            <input
              type="range"
              min={minCap}
              max={maxCap}
              step={5}
              value={req.capacity ?? activeProfile.capacity}
              onChange={(e) => setReq({ ...req, capacity: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
              <span>Độ co giãn giá (ε)</span>
              <span className="font-mono font-bold">{req.elasticity.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={req.elasticity}
              onChange={(e) => setReq({ ...req, elasticity: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* Results Table + Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              So sánh 5 Phương pháp (30 ngày cuối / đêm)
            </h3>
            {bestResult && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <Play className="h-3 w-3" />
                Tốt nhất: {bestResult.label} (+{bestResult.delta_vs_fcfs_pct.toFixed(2)}%)
              </span>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Phương pháp</th>
                  <th className="px-3 py-2.5">Giá bán</th>
                  <th className="px-3 py-2.5 text-right">Doanh thu / đêm</th>
                  <th className="px-3 py-2.5 text-right">Lấp đầy</th>
                  <th className="px-3 py-2.5 text-right">ADR thực nhận</th>
                  <th className="px-3 py-2.5 text-right">So với FCFS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r) => {
                  const isBest = bestResult && r.policy === bestResult.policy;
                  return (
                    <tr key={r.policy} className={isBest ? 'bg-emerald-50/50' : 'bg-white'}>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{r.label}</td>
                      <td className="px-3 py-2.5 text-slate-600">{r.pricing_mode}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">
                        {formatMoney(r.avg_last30_revenue, currency, 0)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-700">
                        {r.avg_occupancy_pct.toFixed(1)}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-700">
                        {formatMoney(r.avg_adr_net, currency, 1)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold">
                        {r.policy === 'fcfs' ? (
                          <span className="text-slate-400">mốc</span>
                        ) : (
                          <span
                            className={
                              r.delta_vs_fcfs_pct >= 0 ? 'text-emerald-700' : 'text-rose-600'
                            }
                          >
                            {r.delta_vs_fcfs_pct >= 0 ? '+' : ''}
                            {r.delta_vs_fcfs_pct.toFixed(2)}%
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={results} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => formatShortMoney(Number(v), currency)}
                />
                <Tooltip
                  formatter={(val) => [
                    formatMoney(Number(val), currency, 0),
                    'Doanh thu/đêm',
                  ]}
                  contentStyle={{ fontSize: '12px', borderRadius: '8px' }}
                />
                <Bar dataKey="avg_last30_revenue" radius={[6, 6, 0, 0]}>
                  {results.map((entry, index) => (
                    <Cell key={entry.policy} fill={barColors[index % barColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Frontier */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="mb-2 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Đường biên Doanh thu vs Lấp đầy (Slide 11)
            </h3>
          </div>
          <p className="mb-4 text-xs text-slate-500">
            Dịch chuyển ngưỡng Δ để lựa chọn giữa tăng doanh thu tối đa hoặc tăng tỉ lệ lấp đầy phòng cho {activeProfile.name}.
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={frontier} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="occupancy_pct"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `${v > 0 ? '+' : ''}${v}%`}
                />
                <Tooltip
                  formatter={(val) => [
                    `${Number(val) > 0 ? '+' : ''}${Number(val).toFixed(2)}%`,
                    'Doanh thu vs FCFS',
                  ]}
                  labelFormatter={(lbl) => `Lấp đầy: ${lbl}%`}
                  contentStyle={{ fontSize: '12px', borderRadius: '8px' }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue_delta_pct"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#4f46e5' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <div className="font-semibold text-slate-800">
              Tham số hiệu chỉnh từ dữ liệu {activeProfile.name}:
            </div>
            <p>
              • Đã đặt trước T-30: <strong>{(activeProfile.pre_t30_ratio * 100).toFixed(1)}%</strong> ({Math.round((req.capacity ?? activeProfile.capacity) * activeProfile.pre_t30_ratio)}/{req.capacity ?? activeProfile.capacity} phòng).
            </p>
            <p>
              • Cầu kỳ vọng 30 ngày cuối (mức 100%): <strong>{activeProfile.expected_last30_demand} phòng/đêm</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
