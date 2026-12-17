import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Building2,
  Database,
  FileText,
  Loader2,
  LogOut,
  RefreshCw,
  Users,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { StayYieldLogo } from '../../shared/components/StayYieldLogo';
import { formatMoney } from '../../shared/utils/format';
import {
  POLICY_META,
  type AdminOverviewResponse,
  type BookingRecord,
  type HotelDatasetProfile,
  type SyncLogEntry,
  type UserAccount,
} from '../../shared/types/rms';
import { DatasetManager } from '../datasets/DatasetManager';

interface AdminPortalAppProps {
  user: UserAccount;
  onLogout: () => void;
}

type AdminTab = 'overview' | 'datasets' | 'users' | 'audit';

const TABS: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Tổng quan Toàn hệ thống', icon: BarChart3 },
  { id: 'datasets', label: 'Quản lý Khách sạn & CSV', icon: Database },
  { id: 'users', label: 'Tài khoản 3 bên', icon: Users },
  { id: 'audit', label: 'Nhật ký Đơn & API', icon: FileText },
];

const ROLE_BADGE: Record<string, { label: string; cls: string }> = {
  customer: { label: 'Khách hàng', cls: 'bg-emerald-100 text-emerald-900' },
  hotel_owner: { label: 'Chủ khách sạn', cls: 'bg-[#F5E6D0] text-[#7D511E]' },
  admin: { label: 'Quản trị viên', cls: 'bg-[#1C1714] text-[#D9B07B]' },
};

export function AdminPortalApp({ user, onLogout }: AdminPortalAppProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const tab: AdminTab =
    TABS.find((t) => location.pathname === `/admin/${t.id}`)?.id ?? 'overview';
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [datasets, setDatasets] = useState<HotelDatasetProfile[]>([]);
  const [activeDatasetId, setActiveDatasetId] = useState<string>('lisbon_city_hotel');
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [auditBookings, setAuditBookings] = useState<BookingRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<SyncLogEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    const [ov, dsRes, usrList, audit] = await Promise.all([
      apiClient.getAdminOverview(),
      apiClient.listDatasets(),
      apiClient.getAdminUsers(),
      apiClient.getAdminAudit(),
    ]);
    setOverview(ov);
    setDatasets(dsRes.datasets);
    setActiveDatasetId(dsRes.active_dataset_id);
    setUsers(usrList);
    setAuditBookings(audit.bookings);
    setAuditLogs(audit.sync_logs);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await loadAdminData();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu quản trị.');
      } finally {
        setLoading(false);
      }
    })();
  }, [loadAdminData]);

  const handleActivate = async (id: string) => {
    await apiClient.activateDataset(id);
    await loadAdminData();
  };

  const handleDeleteDataset = async (id: string) => {
    try {
      await apiClient.deleteDataset(id);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa bộ dữ liệu.');
    }
  };

  const activeProfile =
    datasets.find((d) => d.id === activeDatasetId) ?? datasets[0] ?? null;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2]">
        <Loader2 className="h-6 w-6 animate-spin text-[#C89B63]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1714]">
      {/* Deep Espresso Luxury Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[#2D251F] bg-[#181411] text-[#F4E6D4]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <StayYieldLogo subtitle="Platform Administration" />
              <span className="rounded-full bg-[#D9B07B] px-3 py-0.5 text-[11px] font-bold text-[#14110F]">
                Bên Quản trị viên
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadAdminData()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#F4E6D4] hover:border-[#D9B07B]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#D9B07B]" />
                Làm mới
              </button>
              <div className="hidden rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-[#F4E6D4] sm:block">
                {user.name}
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-[#E5D7C4] hover:border-[#D9B07B] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Đăng xuất
              </button>
            </div>
          </div>

          <nav className="-mb-px flex gap-1 overflow-x-auto border-t border-white/10">
            {TABS.map((t) => {
              const Icon = t.icon;
              const isActive = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => navigate(`/admin/${t.id}`)}
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold tracking-wider uppercase transition-colors ${
                    isActive
                      ? 'border-[#D9B07B] text-[#D9B07B]'
                      : 'border-transparent text-[#C8B9A6] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="underline">
              Đóng
            </button>
          </div>
        )}

        <Routes>
          <Route
            path="/admin/overview"
            element={
              overview ? (
                <div className="space-y-6">
            {/* NGĂN 1: 4 KPI cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-[#6E6257]">Tổng số khách sạn</div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#1C1714]">
                  {overview.total_hotels}
                </div>
                <div className="mt-1 text-[11px] text-[#6E6257]">
                  Tổng quy mô: {overview.total_rooms.toLocaleString('vi-VN')} phòng
                </div>
              </div>

              <div className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-[#6E6257]">Tỉ lệ lấp đầy TB</div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#9A6F3A]">
                  {overview.avg_occupancy_pct.toFixed(1)}%
                </div>
                <div className="mt-1 text-[11px] text-[#6E6257]">
                  Trên toàn hệ thống PMS
                </div>
              </div>

              <div className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-[#6E6257]">Đơn mới ghi nhận</div>
                <div className="mt-1 font-mono text-2xl font-bold text-emerald-700">
                  {overview.total_bookings}
                </div>
                <div className="mt-1 text-[11px] text-[#6E6257]">
                  Doanh thu Net: {formatMoney(overview.total_net_revenue, 'VND', 0)}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
                <div className="text-xs font-medium text-[#6E6257]">Tài khoản 3 bên</div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#1C1714]">
                  {overview.total_users}
                </div>
                <div className="mt-1 text-[11px] text-[#6E6257]">
                  Khách hàng · Chủ KS · Admin
                </div>
              </div>
            </section>

            {/* NGĂN 2: Bảng tình trạng từng khách sạn */}
            <section className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
              <div className="mb-4 flex items-center gap-2 border-b border-[#F1EAE0] pb-3">
                <Building2 className="h-4 w-4 text-[#9A6F3A]" />
                <h2 className="font-display text-xl font-semibold text-[#1C1714]">
                  Tình Trạng Vận Hành Từng Khách Sạn
                </h2>
              </div>
              <div className="overflow-x-auto rounded-xl border border-[#E7DFD5]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF7F2] text-[11px] font-semibold text-[#5C5147]">
                    <tr>
                      <th className="px-3 py-2.5">Khách sạn</th>
                      <th className="px-3 py-2.5">Nguồn</th>
                      <th className="px-3 py-2.5 text-right">Còn trống / Tổng</th>
                      <th className="px-3 py-2.5 text-right">Lấp đầy</th>
                      <th className="px-3 py-2.5">Mô hình RMS</th>
                      <th className="px-3 py-2.5 text-right">Giá sàn Δ / Hệ số</th>
                      <th className="px-3 py-2.5 text-right">Đơn / Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EAE0]">
                    {overview.hotels.map((h) => (
                      <tr key={h.dataset_id}>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-[#1C1714]">{h.name}</div>
                          <div className="text-[11px] text-[#6E6257]">{h.location}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              h.source === 'uploaded'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-[#F1EAE0] text-[#4B4138]'
                            }`}
                          >
                            {h.source === 'uploaded' ? 'CSV ngoài' : 'Mẫu chuẩn'}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">
                          <strong>{h.remaining_rooms}</strong> / {h.capacity}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold text-[#9A6F3A]">
                          {h.occupancy_pct.toFixed(1)}%
                        </td>
                        <td className="px-3 py-2.5 text-[#4B4138]">
                          {POLICY_META[h.active_policy].shortLabel}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">
                          Δ={formatMoney(h.shadow_price, h.currency, 0)} · ×{h.headline_multiplier.toFixed(2)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">
                          {h.bookings_count} đơn ·{' '}
                          <strong className="text-emerald-700">
                            {formatMoney(h.net_revenue, h.currency, 0)}
                          </strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
              ) : null
            }
          />

          <Route
            path="/admin/datasets"
            element={
              activeProfile ? (
                <DatasetManager
                  datasets={datasets}
                  activeProfile={activeProfile}
                  onSelectDataset={(id) => void handleActivate(id)}
                  onDatasetUploaded={() => void loadAdminData()}
                  canDelete
                  onDeleteDataset={(id) => void handleDeleteDataset(id)}
                />
              ) : null
            }
          />

          <Route
            path="/admin/users"
            element={
              <section className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between border-b border-[#F1EAE0] pb-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1714]">
                  Danh Sách Tài Khoản 3 Bên ({users.length} người dùng)
                </h2>
                <p className="text-xs text-[#6E6257]">
                  Các tài khoản khách hàng mới đăng ký từ màn hình Đăng ký sẽ tự động hiển thị tại đây.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#E7DFD5]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF7F2] text-[11px] font-semibold text-[#5C5147]">
                  <tr>
                    <th className="px-3 py-2.5">Họ tên</th>
                    <th className="px-3 py-2.5">Email</th>
                    <th className="px-3 py-2.5">Vai trò</th>
                    <th className="px-3 py-2.5">Khách sạn quản lý</th>
                    <th className="px-3 py-2.5">Ngày tạo</th>
                    <th className="px-3 py-2.5 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EAE0]">
                  {users.map((u) => {
                    const badge = ROLE_BADGE[u.role] ?? ROLE_BADGE.customer;
                    const assignedHotel = u.hotel_id
                      ? datasets.find((d) => d.id === u.hotel_id)?.name ?? u.hotel_id
                      : '—';
                    return (
                      <tr key={u.id}>
                        <td className="px-3 py-2.5 font-semibold text-[#1C1714]">
                          {u.name}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[#5C5147]">{u.email}</td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-[#4B4138]">
                          {assignedHotel}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[#6E6257]">
                          {u.created_at}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            Hoạt động
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
            }
          />

          <Route
            path="/admin/audit"
            element={
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* NGĂN 1: Toàn bộ đơn đặt phòng */}
            <section className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2 border-b border-[#F1EAE0] pb-3">
                <Activity className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-[#1C1714]">
                  Toàn bộ Đơn đặt phòng ({auditBookings.length})
                </h2>
              </div>
              {auditBookings.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#6E6257]">
                  Chưa có đơn đặt phòng mới nào trong phiên này.
                </div>
              ) : (
                <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                  {auditBookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl border border-[#EAE0D3] bg-[#FAF7F2] px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#1C1714]">
                          {b.guest_name} · {b.hotel_name || b.dataset_id}
                        </div>
                        <div className="text-[11px] text-[#6E6257]">
                          {b.timestamp} · {b.channel_name} · {b.rooms} phòng
                        </div>
                      </div>
                      <div className="font-mono font-bold text-emerald-700">
                        +{formatMoney(b.total_net_revenue, 'VND', 0)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* NGĂN 2: Lịch sử đồng bộ Channel Manager */}
            <section className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2 border-b border-[#F1EAE0] pb-3">
                <RefreshCw className="h-4 w-4 text-[#9A6F3A]" />
                <h2 className="text-sm font-bold text-[#1C1714]">
                  Nhật ký Đồng bộ Channel Manager ({auditLogs.length})
                </h2>
              </div>
              <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl border border-[#EAE0D3] bg-[#FAF7F2] px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#1C1714]">{log.trigger}</div>
                      <div className="text-[11px] text-[#6E6257]">
                        {log.timestamp} · {log.dataset_id} · Δ={log.shadow_price.toFixed(1)} · ×
                        {log.headline_multiplier.toFixed(2)}
                      </div>
                    </div>
                    <div className="text-right font-mono text-[11px] text-[#5C5147]">
                      {log.open_channels}/6 mở
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
            }
          />
          <Route path="*" element={<Navigate to="/admin/overview" replace />} />
        </Routes>
      </main>
    </div>
  );
}
