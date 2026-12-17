import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  Cpu,
  Database,
  Globe2,
  Loader2,
  LogOut,
  RefreshCw,
  User,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { StayYieldLogo } from '../../shared/components/StayYieldLogo';
import type {
  BookingRecord,
  ChannelConfig,
  HotelDatasetProfile,
  HotelState,
  RmsDecision,
  SyncLogEntry,
  UserAccount,
} from '../../shared/types/rms';
import { formatMoney } from '../../shared/utils/format';
import { DatasetManager } from '../datasets/DatasetManager';
import { ModelGuide } from '../guide/ModelGuide';
import { OperationsDashboard } from '../operations/OperationsDashboard';
import { SimulationLab } from '../simulation/SimulationLab';

interface OwnerPortalAppProps {
  user: UserAccount;
  onLogout: () => void;
}

type OwnerTab = 'operations' | 'simulation' | 'datasets' | 'guide';

const TABS: { id: OwnerTab; label: string; icon: typeof Activity }[] = [
  { id: 'operations', label: 'Vận hành (PMS → RMS → CM)', icon: Activity },
  { id: 'simulation', label: 'Mô phỏng 5 Mô hình', icon: BarChart3 },
  { id: 'datasets', label: 'Dữ liệu & Import CSV', icon: Database },
  { id: 'guide', label: 'Mô hình & Khuyến nghị', icon: BookOpen },
];

export function OwnerPortalApp({ user, onLogout }: OwnerPortalAppProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const activeTab: OwnerTab =
    TABS.find((t) => location.pathname === `/owner/${t.id}`)?.id ?? 'operations';
  const [datasets, setDatasets] = useState<HotelDatasetProfile[]>([]);
  const [activeProfile, setActiveProfile] = useState<HotelDatasetProfile | null>(null);
  const [hotelState, setHotelState] = useState<HotelState | null>(null);
  const [decision, setDecision] = useState<RmsDecision | null>(null);
  const [channels, setChannels] = useState<ChannelConfig[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLogEntry[]>([]);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    const [dsRes, pmsRes, chRes, bkRes, logRes] = await Promise.all([
      apiClient.listDatasets(),
      apiClient.getPmsState(),
      apiClient.listChannels(),
      apiClient.listBookings(),
      apiClient.listSyncLogs(),
    ]);
    setDatasets(dsRes.datasets);
    const active =
      dsRes.datasets.find((d) => d.id === dsRes.active_dataset_id) ??
      dsRes.datasets[0] ??
      null;
    setActiveProfile(active);
    setHotelState(pmsRes.state);
    setDecision(pmsRes.decision);
    setChannels(chRes);
    setBookings(bkRes);
    setSyncLogs(logRes);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await loadWorkspace();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu Chủ khách sạn.');
      } finally {
        setLoading(false);
      }
    })();
  }, [loadWorkspace]);

  const refreshLogs = async () => {
    setSyncLogs(await apiClient.listSyncLogs());
  };

  const handleSelectDataset = async (id: string) => {
    setIsSyncing(true);
    try {
      await apiClient.activateDataset(id);
      await loadWorkspace();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdateState = async (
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
  ) => {
    setIsSyncing(true);
    try {
      const res = await apiClient.patchPmsState(patch);
      setHotelState(res.state);
      setDecision(res.decision);
      await refreshLogs();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleApplyPreset = async (
    preset: 'slide8' | 'slide5' | 'scarce' | 'low_season',
  ) => {
    setIsSyncing(true);
    try {
      const res = await apiClient.applyPmsPreset(preset);
      setHotelState(res.state);
      setDecision(res.decision);
      await refreshLogs();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAdvanceDay = async () => {
    setIsSyncing(true);
    try {
      const res = await apiClient.advanceDay();
      setHotelState(res.state);
      setDecision(res.decision);
      await refreshLogs();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleReset = async () => {
    setIsSyncing(true);
    try {
      const res = await apiClient.resetPms();
      setHotelState(res.state);
      setDecision(res.decision);
      setBookings([]);
      await refreshLogs();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSimulateRandomBooking = async () => {
    setIsSyncing(true);
    try {
      const res = await apiClient.createRandomBooking();
      setHotelState(res.state);
      setDecision(res.decision);
      setBookings((prev) => [res.booking, ...prev]);
      await refreshLogs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo đặt phòng.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      await apiClient.triggerSync('Chủ khách sạn đồng bộ thủ công');
      await refreshLogs();
    } finally {
      setIsSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2]">
        <Loader2 className="h-6 w-6 animate-spin text-[#C89B63]" />
      </div>
    );
  }

  if (!activeProfile || !hotelState || !decision) {
    return (
      <div className="p-6 text-center text-sm text-rose-700">
        {error ?? 'Không tải được dữ liệu khách sạn.'}
      </div>
    );
  }

  const soldRooms = hotelState.total_rooms - hotelState.remaining_rooms;
  const occPct = Math.round((soldRooms / hotelState.total_rooms) * 100);
  const lastSyncedAt = syncLogs[0]?.timestamp ?? '--:--:--';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1714]">
      {/* Deep Espresso Luxury Executive Header */}
      <header className="sticky top-0 z-30 border-b border-[#2D251F] bg-[#181411] text-[#F4E6D4]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 py-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <StayYieldLogo />
              <span className="rounded-full bg-[#D9B07B] px-3 py-0.5 text-[11px] font-bold text-[#14110F]">
                Bên Chủ khách sạn
              </span>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#F4E6D4]">
                {activeProfile.name} ({activeProfile.capacity} phòng)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs">
                <span className="font-semibold text-[#E5D7C4]">
                  PMS: {hotelState.remaining_rooms}/{hotelState.total_rooms} ({occPct}%)
                </span>
                <ArrowRight className="h-3 w-3 text-[#9A8B7A]" />
                <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#D9B07B]">
                  <Cpu className="h-3 w-3" />
                  Δ={formatMoney(decision.shadow_price, activeProfile.currency, 0)} · ×{decision.headline_multiplier.toFixed(2)}
                </span>
                <ArrowRight className="h-3 w-3 text-[#9A8B7A]" />
                <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-300">
                  {isSyncing ? (
                    <RefreshCw className="h-3 w-3 animate-spin" />
                  ) : (
                    <Globe2 className="h-3 w-3" />
                  )}
                  {decision.open_segments_count}/5 mở · {lastSyncedAt}
                </span>
              </div>

              <div className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-[#F4E6D4] sm:flex">
                <User className="h-3.5 w-3.5 text-[#D9B07B]" />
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
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigate(`/owner/${tab.id}`)}
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold tracking-wider uppercase transition-colors ${
                    isActive
                      ? 'border-[#D9B07B] text-[#D9B07B]'
                      : 'border-transparent text-[#C8B9A6] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        <Routes>
          <Route
            path="/owner/operations"
            element={
              <OperationsDashboard
                activeProfile={activeProfile}
                hotelState={hotelState}
                decision={decision}
                channels={channels}
                bookings={bookings}
                syncLogs={syncLogs}
                isSyncing={isSyncing}
                onUpdateState={(p) => void handleUpdateState(p)}
                onApplyPreset={(pr) => void handleApplyPreset(pr)}
                onSimulateRandomBooking={() => void handleSimulateRandomBooking()}
                onAdvanceDay={() => void handleAdvanceDay()}
                onReset={() => void handleReset()}
                onSyncNow={() => void handleSyncNow()}
                onGoToPortal={() => navigate('/owner/simulation')}
              />
            }
          />
          <Route
            path="/owner/simulation"
            element={<SimulationLab activeProfile={activeProfile} />}
          />
          <Route
            path="/owner/datasets"
            element={
              <DatasetManager
                datasets={datasets}
                activeProfile={activeProfile}
                onSelectDataset={(id) => void handleSelectDataset(id)}
                onDatasetUploaded={() => void loadWorkspace()}
                singleHotelMode
              />
            }
          />
          <Route
            path="/owner/guide"
            element={
              <ModelGuide
                activeProfile={activeProfile}
                hotelState={hotelState}
                decision={decision}
              />
            }
          />
          <Route path="*" element={<Navigate to="/owner/operations" replace />} />
        </Routes>
      </main>
    </div>
  );
}
