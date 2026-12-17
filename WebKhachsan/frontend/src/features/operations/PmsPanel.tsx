import { CalendarClock, Database, Plus, RotateCcw, Sliders } from 'lucide-react';
import {
  POLICY_META,
  type HotelState,
  type PolicyId,
} from '../../shared/types/rms';
import { formatMoney } from '../../shared/utils/format';

interface PmsPanelProps {
  hotelState: HotelState;
  currency: string;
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
  onSimulateRandomBooking: () => void;
  onAdvanceDay: () => void;
  onReset: () => void;
}

const POLICIES: PolicyId[] = ['fcfs', 'littlewood', 'emsrb', 'dp', 'dp_pricing'];

export function PmsPanel({
  hotelState,
  currency,
  onUpdateState,
  onSimulateRandomBooking,
  onAdvanceDay,
  onReset,
}: PmsPanelProps) {
  const soldRooms = hotelState.total_rooms - hotelState.remaining_rooms;
  const occPct = ((soldRooms / hotelState.total_rooms) * 100).toFixed(1);
  const maxSliderRooms = Math.max(80, Math.round(hotelState.total_rooms * 0.75));

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
            <Database className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">1. PMS · Quản lý Khách sạn</h2>
            <p className="text-xs text-slate-500">Ghi nhận phòng đã bán &amp; phòng trống</p>
          </div>
        </div>
        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-700">
          Đêm {hotelState.target_date}
        </span>
      </div>

      {/* Inventory Summary */}
      <div className="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-xs font-medium text-slate-500">Phòng còn trống</span>
            <div className="font-mono text-2xl font-bold text-slate-900">
              {hotelState.remaining_rooms}{' '}
              <span className="text-sm font-normal text-slate-500">
                / {hotelState.total_rooms} phòng
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs font-medium text-slate-500">Tỉ lệ lấp đầy</span>
            <div className="font-mono text-lg font-bold text-sky-700">{occPct}%</div>
          </div>
        </div>

        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-sky-600 transition-all duration-300"
            style={{ width: `${Math.min(100, Number(occPct))}%` }}
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
          <span>Đã bán: {soldRooms} phòng</span>
          <span>Cửa sổ: còn {hotelState.days_left} ngày (T-{hotelState.days_left})</span>
        </div>
      </div>

      {/* Interactive PMS Controls */}
      <div className="space-y-3.5">
        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
            <span>Số phòng còn trống (x)</span>
            <span className="font-mono font-semibold text-slate-900">
              {hotelState.remaining_rooms} phòng
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={maxSliderRooms}
            value={Math.min(maxSliderRooms, hotelState.remaining_rooms)}
            onChange={(e) => onUpdateState({ remaining_rooms: Number(e.target.value) })}
            className="w-full accent-indigo-600"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
            <span>Số ngày còn lại đến 30/4 (t)</span>
            <span className="font-mono font-semibold text-slate-900">
              T-{hotelState.days_left}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={30}
            value={hotelState.days_left}
            onChange={(e) => onUpdateState({ days_left: Number(e.target.value) })}
            className="w-full accent-indigo-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
              <span>Nhu cầu dự báo</span>
              <span className="font-mono font-semibold">
                {Math.round(hotelState.demand_scale * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={2.0}
              step={0.1}
              value={hotelState.demand_scale}
              onChange={(e) => onUpdateState({ demand_scale: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
              <span>Co giãn giá (ε)</span>
              <span className="font-mono font-semibold">
                {hotelState.elasticity.toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={hotelState.elasticity}
              onChange={(e) => onUpdateState({ elasticity: Number(e.target.value) })}
              className="w-full accent-indigo-600"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
            <span>Mục tiêu: Doanh thu ↔ Lấp đầy (Slide 11)</span>
            <span className="font-mono font-semibold text-indigo-700">
              {hotelState.occupancy_bias === 0
                ? 'Tối đa Doanh thu'
                : `Nghiêng Lấp đầy (-${formatMoney(hotelState.occupancy_bias, currency, 0)})`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={currency.toUpperCase() === 'VND' ? 1500000 : 60}
            step={currency.toUpperCase() === 'VND' ? 100000 : 5}
            value={hotelState.occupancy_bias}
            onChange={(e) => onUpdateState({ occupancy_bias: Number(e.target.value) })}
            className="w-full accent-indigo-600"
          />
        </div>
      </div>

      {/* Policy Selector */}
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Sliders className="h-3.5 w-3.5 text-indigo-600" />
          Mô hình toán RMS đang chạy
        </label>
        <select
          value={hotelState.active_policy}
          onChange={(e) => onUpdateState({ active_policy: e.target.value as PolicyId })}
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          {POLICIES.map((pid) => (
            <option key={pid} value={pid}>
              {POLICY_META[pid].label}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
          {POLICY_META[hotelState.active_policy].summary}
        </p>
      </div>

      {/* PMS Quick Actions */}
      <div className="mt-auto grid grid-cols-3 gap-2 pt-2">
        <button
          type="button"
          onClick={onSimulateRandomBooking}
          disabled={hotelState.remaining_rooms <= 0}
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-2.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Đặt 1 phòng
        </button>
        <button
          type="button"
          onClick={onAdvanceDay}
          disabled={hotelState.days_left <= 1}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <CalendarClock className="h-3.5 w-3.5" />
          Qua 1 ngày
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Đặt lại
        </button>
      </div>
    </section>
  );
}
