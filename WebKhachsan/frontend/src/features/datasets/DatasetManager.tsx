import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  MapPin,
  UploadCloud,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { CollapsibleSection } from '../../shared/components/CollapsibleSection';
import type { HotelDatasetProfile } from '../../shared/types/rms';
import { formatMoney } from '../../shared/utils/format';

interface DatasetManagerProps {
  datasets: HotelDatasetProfile[];
  activeProfile: HotelDatasetProfile;
  onSelectDataset: (id: string) => void;
  onDatasetUploaded: (profile: HotelDatasetProfile) => void;
  canDelete?: boolean;
  onDeleteDataset?: (id: string) => void;
  singleHotelMode?: boolean;
}

export function DatasetManager({
  datasets,
  activeProfile,
  onSelectDataset,
  onDatasetUploaded,
  canDelete = false,
  onDeleteDataset,
  singleHotelMode = false,
}: DatasetManagerProps) {
  const [name, setName] = useState(singleHotelMode ? activeProfile.name : '');
  const [location, setLocation] = useState(
    singleHotelMode ? activeProfile.location : 'Việt Nam',
  );
  const [capacity, setCapacity] = useState(
    singleHotelMode ? activeProfile.capacity : 150,
  );
  const [otaCommission, setOtaCommission] = useState(
    singleHotelMode ? Math.round(activeProfile.ota_commission * 100) : 15,
  );
  const [currency, setCurrency] = useState(
    singleHotelMode ? activeProfile.currency : 'VND',
  );
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setStatusMsg({ ok: false, text: 'Vui lòng chọn một file CSV đặt phòng.' });
      return;
    }

    setUploading(true);
    setStatusMsg(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('name', name.trim() || file.name.replace(/\.csv$/i, ''));
      fd.append('location', location.trim() || 'Việt Nam');
      fd.append('capacity', String(capacity));
      fd.append('currency', currency);
      fd.append('ota_commission', String(otaCommission / 100));

      const created = await apiClient.uploadDatasetCsv(fd);
      onDatasetUploaded(created);
      setStatusMsg({
        ok: true,
        text: `Đã nạp & hiệu chỉnh thành công "${created.name}" (${created.valid_bookings} lượt hợp lệ). Hệ thống đã chuyển sang bộ dữ liệu mới này.`,
      });
      setName('');
      setFile(null);
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Upload CSV thất bại.',
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Available Hotels Grid + CSV Upload Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Built-in & Uploaded Hotels */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {singleHotelMode
                    ? `Khách sạn của bạn: ${activeProfile.name}`
                    : `Kho Dữ liệu Khách sạn (${datasets.length} bộ dữ liệu)`}
                </h2>
                <p className="text-xs text-slate-500">
                  {singleHotelMode
                    ? 'Tài khoản chủ khách sạn chỉ được phép xem và hiệu chỉnh dữ liệu của khách sạn mình.'
                    : 'Chọn bất kỳ khách sạn nào để nạp tham số phân khúc & đường cong cầu vào RMS và Mô phỏng.'}
                </p>
              </div>
              <Database className="h-5 w-5 text-indigo-600" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {datasets.map((ds) => {
                const isActive = ds.id === activeProfile.id;
                return (
                  <div
                    key={ds.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-all ${
                      isActive
                        ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-bold text-slate-900">{ds.name}</div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            ds.source === 'uploaded'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {ds.source === 'uploaded' ? 'CSV ngoài' : 'Mẫu chuẩn'}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3" />
                        {ds.location}
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2 text-center text-[11px]">
                        <div>
                          <div className="text-slate-500">Quy mô</div>
                          <div className="font-mono font-bold text-slate-900">
                            {ds.capacity} ph
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Lượt đặt</div>
                          <div className="font-mono font-bold text-slate-900">
                            {ds.valid_bookings}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Trước T-30</div>
                          <div className="font-mono font-bold text-indigo-700">
                            {Math.round(ds.pre_t30_ratio * 100)}%
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectDataset(ds.id)}
                        disabled={isActive}
                        className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-indigo-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
                        }`}
                      >
                        {isActive && <CheckCircle2 className="h-3.5 w-3.5" />}
                        {isActive ? 'Đang kích hoạt' : 'Chọn để test'}
                      </button>
                      {canDelete && ds.id !== 'lisbon_city_hotel' && onDeleteDataset && (
                        <button
                          type="button"
                          onClick={() => onDeleteDataset(ds.id)}
                          className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Upload External Hotel CSV */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleUpload}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {singleHotelMode
                    ? 'Nạp dữ liệu CSV lịch sử cho khách sạn của bạn'
                    : 'Import dữ liệu CSV khách sạn bên ngoài'}
                </h3>
                <p className="text-xs text-slate-500">
                  Hỗ trợ CSV xuất từ PMS hoặc dataset Kaggle Hotel Booking Demand
                </p>
              </div>
              <a
                href="/api/v1/datasets/template.csv"
                download="hotel_bookings_template.csv"
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Download className="h-3 w-3" />
                File CSV mẫu
              </a>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tên khách sạn
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Nha Trang Pearl Hotel"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Địa điểm
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tổng số phòng (C)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={2000}
                    value={capacity}
                    onChange={(e) => setCapacity(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Hoa hồng OTA (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={45}
                    value={otaCommission}
                    onChange={(e) => setOtaCommission(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Đơn vị tiền tệ
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="VND">VND (₫)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Chọn file dữ liệu (.csv)
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center hover:border-indigo-400 hover:bg-indigo-50/40">
                  <UploadCloud className="h-6 w-6 text-indigo-600" />
                  <span className="mt-1.5 text-xs font-semibold text-slate-700">
                    {file ? file.name : 'Nhấn để chọn file CSV đặt phòng'}
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-500">
                    Tự nhận diện cột: market_segment/segment, adr/price, lead_time, is_canceled
                  </span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
              >
                {uploading ? 'Đang xử lý file CSV...' : 'Tải lên & Cập nhật dữ liệu'}
              </button>

              {statusMsg && (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    statusMsg.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-rose-200 bg-rose-50 text-rose-900'
                  }`}
                >
                  {statusMsg.text}
                </div>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Collapsible Calibrated Segments & Raw CSV Sample Rows */}
      <CollapsibleSection
        title="Chi tiết tham số hiệu chỉnh & Dữ liệu thô CSV"
        subtitle="Xem mức giá từng phân khúc sau khi trừ hoa hồng và 8 dòng dữ liệu đầu tiên trong file CSV"
        badge={`${activeProfile.valid_bookings}/${activeProfile.total_rows} đơn hợp lệ`}
        defaultOpen={false}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="mb-3 flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-indigo-600" />
              <h4 className="text-xs font-bold text-slate-900">
                Tham số đã hiệu chỉnh từ CSV: {activeProfile.name}
              </h4>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Phân khúc</th>
                    <th className="px-2 py-2 text-right">Thực nhận</th>
                    <th className="px-2 py-2 text-right">Đặt trước</th>
                    <th className="px-2 py-2 text-right">Tỉ trọng</th>
                    <th className="px-3 py-2 text-right">Cầu 30 ngày cuối</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeProfile.segments.map((seg) => (
                    <tr key={seg.id}>
                      <td className="px-3 py-2 font-semibold text-slate-800">
                        {seg.short_name}
                      </td>
                      <td className="px-2 py-2 text-right font-mono text-slate-900">
                        {formatMoney(seg.net_price, activeProfile.currency, 1)}
                      </td>
                      <td className="px-2 py-2 text-right font-mono text-slate-600">
                        {seg.median_lead_days} ngày
                      </td>
                      <td className="px-2 py-2 text-right font-mono text-slate-600">
                        {seg.share_pct}%
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-indigo-700">
                        {seg.last30_expected_demand.toFixed(1)} phòng
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900">
                Xem trước dữ liệu thô (8 dòng đầu trong CSV)
              </h4>
              <span className="text-[11px] text-slate-500">
                Đã loại {activeProfile.canceled_rows} đơn hủy
              </span>
            </div>
            {activeProfile.sample_rows.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-50 font-semibold text-slate-600">
                    <tr>
                      {Object.keys(activeProfile.sample_rows[0])
                        .slice(0, 6)
                        .map((col) => (
                          <th key={col} className="px-2.5 py-2">
                            {col}
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {activeProfile.sample_rows.map((row, idx) => (
                      <tr key={idx}>
                        {Object.keys(activeProfile.sample_rows[0])
                          .slice(0, 6)
                          .map((col) => (
                            <td key={col} className="px-2.5 py-1.5 text-slate-700">
                              {String(row[col])}
                            </td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </CollapsibleSection>
    </div>
  );
}
