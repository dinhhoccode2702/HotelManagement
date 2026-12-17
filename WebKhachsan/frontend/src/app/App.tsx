import { Suspense, lazy, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { apiClient, getAuthToken, setAuthToken } from '../api/client';
import { LoginPage } from '../features/auth/LoginPage';
import type { UserAccount } from '../shared/types/rms';

const CustomerPortalApp = lazy(() =>
  import('../features/customer/CustomerPortalApp').then((m) => ({
    default: m.CustomerPortalApp,
  })),
);
const OwnerPortalApp = lazy(() =>
  import('../features/owner/OwnerPortalApp').then((m) => ({
    default: m.OwnerPortalApp,
  })),
);
const AdminPortalApp = lazy(() =>
  import('../features/admin/AdminPortalApp').then((m) => ({
    default: m.AdminPortalApp,
  })),
);

function PortalFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2]">
      <div className="flex items-center gap-3 rounded-2xl border border-[#E7DFD5] bg-white px-6 py-4 shadow-xs">
        <Loader2 className="h-5 w-5 animate-spin text-[#6A1D1D]" />
        <span className="text-sm font-medium text-[#4B4138]">
          Đang tải giao diện làm việc...
        </span>
      </div>
    </div>
  );
}

export function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserAccount | null>(null);
  const [checkingAuth, setCheckingAuth] = useState<boolean>(true);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    (async () => {
      try {
        const me = await apiClient.getMe();
        setUser(me);
      } catch {
        setAuthToken(null);
        setUser(null);
      } finally {
        setCheckingAuth(false);
      }
    })();
  }, []);

  const handleLogout = () => {
    void apiClient.logout().catch(() => {});
    setAuthToken(null);
    setUser(null);
    navigate('/', { replace: true });
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-xs">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          <span className="text-sm font-medium text-slate-700">
            Đang kiểm tra phiên đăng nhập...
          </span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onAuthenticated={setUser} />;
  }

  return (
    <Suspense fallback={<PortalFallback />}>
      {user.role === 'customer' ? (
        <CustomerPortalApp user={user} onLogout={handleLogout} />
      ) : user.role === 'hotel_owner' ? (
        <OwnerPortalApp user={user} onLogout={handleLogout} />
      ) : (
        <AdminPortalApp user={user} onLogout={handleLogout} />
      )}
    </Suspense>
  );
}

export default App;
