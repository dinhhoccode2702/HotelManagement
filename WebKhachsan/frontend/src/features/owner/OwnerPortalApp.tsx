import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  Database,
  FlaskConical,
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
  ScenarioPresetId,
  SyncLogEntry,
  UserAccount,
} from '../../shared/types/rms';

const DatasetManager = lazy(() =>
  import('../datasets/DatasetManager').then((m) => ({ default: m.DatasetManager })),
);
const ModelGuide = lazy(() =>
  import('../guide/ModelGuide').then((m) => ({ default: m.ModelGuide })),
);
const OperationsDashboard = lazy(() =>
  import('../operations/OperationsDashboard').then((m) => ({ default: m.OperationsDashboard })),
);
const SimulationLab = lazy(() =>
  import('../simulation/SimulationLab').then((m) => ({ default: m.SimulationLab })),
);
const ScenarioGallery = lazy(() =>
  import('./ScenarioGallery').then((m) => ({ default: m.ScenarioGallery })),
);

interface OwnerPortalAppProps {
  user: UserAccount;
  onLogout: () => void;
}

type OwnerTab = 'operations' | 'scenarios' | 'simulation' | 'datasets' | 'guide';

const TABS: { id: OwnerTab; label: string; icon: typeof Activity }[] = [
  { id: 'operations', label: 'Vận hành (PMS → RMS → CM)', icon: Activity },
  { id: 'scenarios', label: 'Kịch bản Test', icon: FlaskConical },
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

  const handleApplyPreset = async (preset: ScenarioPresetId) => {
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

  const handleApplyScenarioAndOpenOps = async (preset: ScenarioPresetId) => {
    await handleApplyPreset(preset);
    navigate('/owner/operations');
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

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1714]">
      {/* Deep Espresso Luxury Executive Header */}
      <header className="sticky top-0 z-30 border-b border-[#2D251F] bg-[#181411] text-[#F4E6D4]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <StayYieldLogo />
              <span className="rounded-full bg-[#D9B07B] px-3 py-0.5 text-[11px] font-bold text-[#14110F]">
                Bên Chủ khách sạn
              </span>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#F4E6D4]">
                {activeProfile.name} ({activeProfile.capacity} phòng)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#E5D7C4]">
                {isSyncing && <RefreshCw className="h-3 w-3 animate-spin text-[#D9B07B]" />}
                Còn {hotelState.remaining_rooms} trống ({occPct}%) · {decision.open_segments_count}/5 nhóm mở
              </span>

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

        <Suspense
          fallback={
            <div className="flex min-h-[40vh] items-center justify-center rounded-2xl border border-[#E7DFD5] bg-white">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C89B63]" />
              <span className="text-xs font-medium text-[#6E6257]">Đang tải module...</span>
            </div>
          }
        >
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
                onOpenScenarios={() => navigate('/owner/scenarios')}
                onOpenSeasonalGuide={() => navigate('/owner/guide')}
              />
            }
          />
          <Route
            path="/owner/scenarios"
            element={
              <ScenarioGallery
                activeProfile={activeProfile}
                activeState={hotelState}
                isApplying={isSyncing}
                onApplyScenario={handleApplyScenarioAndOpenOps}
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
                  isSyncing={isSyncing}
                  onApplySeasonalConfig={async (patch) => {
                    await handleUpdateState(patch);
                    navigate('/owner/operations');
                  }}
                />
              }
            />
          <Route path="*" element={<Navigate to="/owner/operations" replace />} />
        </Routes>
        </Suspense>
      </main>
    </div>
  );
}
