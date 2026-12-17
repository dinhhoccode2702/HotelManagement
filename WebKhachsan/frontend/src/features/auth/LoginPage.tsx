import { useState } from 'react';
import {
  ArrowRight,
  Hotel,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { apiClient, setAuthToken } from '../../api/client';
import { StayYieldLogo } from '../../shared/components/StayYieldLogo';
import type { UserAccount } from '../../shared/types/rms';

interface LoginPageProps {
  onAuthenticated: (user: UserAccount) => void;
}

const DEMO_ACCOUNTS = [
  {
    roleLabel: '1. Bên Khách hàng',
    badgeClass: 'bg-emerald-100 text-emerald-900',
    borderClass: 'border-[#E7DFD5] hover:border-[#C89B63]',
    btnClass: 'bg-[#1C1714] text-[#D9B07B] hover:bg-[#2F2722]',
    icon: User,
    email: 'khachhang@stayyield.vn',
    pass: '123456',
    desc: 'Khám phá khách sạn theo giao diện nghỉ dưỡng, xem giá theo kênh & đặt phòng.',
  },
  {
    roleLabel: '2. Bên Chủ khách sạn',
    badgeClass: 'bg-[#F5E6D0] text-[#7D511E]',
    borderClass: 'border-[#E7DFD5] hover:border-[#C89B63]',
    btnClass: 'bg-[#D9B07B] text-[#14110F] hover:bg-[#E5C192]',
    icon: Hotel,
    email: 'chukhachsan@stayyield.vn',
    pass: '123456',
    desc: 'Vận hành chuỗi PMS → RMS (EMSR-b / QHĐ) → Channel Manager, mô phỏng & CSV.',
  },
  {
    roleLabel: '3. Bên Quản trị viên',
    badgeClass: 'bg-slate-200 text-slate-900',
    borderClass: 'border-[#E7DFD5] hover:border-[#C89B63]',
    btnClass: 'bg-[#1C1714] text-white hover:bg-[#2F2722]',
    icon: ShieldCheck,
    email: 'admin@stayyield.vn',
    pass: '123456',
    desc: 'Giám sát KPI đa khách sạn, quản lý dữ liệu CSV, tài khoản 3 bên & nhật ký API.',
  },
];

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('khachhang@stayyield.vn');
  const [password, setPassword] = useState('123456');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.login(email, password);
      setAuthToken(res.access_token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.registerCustomer({ name, email, password });
      setAuthToken(res.access_token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string, demoPass: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.login(demoEmail, demoPass);
      setAuthToken(res.access_token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập nhanh thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#14110F] px-4 py-10 sm:px-8">
      <img
        src="/hero-lobby.jpg"
        alt="Luxury Hotel Lobby"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#14110F]/85 via-[#14110F]/75 to-[#14110F]/95" />

      <div className="relative z-10 mx-auto max-w-5xl space-y-6">
        {/* Top Luxury Header */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#1C1714]/80 p-6 backdrop-blur-md sm:flex-row">
          <StayYieldLogo subtitle="Hệ thống Khách sạn &amp; Revenue Management 3 Bên" />
          <div className="text-right">
            <div className="font-display text-2xl font-light tracking-[0.14em] text-[#F4E6D4] uppercase">
              FEEL YOUR WAY
            </div>
            <div className="text-[11px] text-[#C8B9A6]">
              PMS → RMS (EMSR-b / QHĐ) → Channel Manager
            </div>
          </div>
        </div>

        {/* 2 Separated Cards */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* NGĂN 1: Đăng nhập & Đăng ký Khách mới */}
          <section className="rounded-2xl border border-[#E7DFD5] bg-[#FAF7F2] p-6 shadow-xl lg:col-span-5">
            <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-[#EAE0D3] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                  mode === 'login'
                    ? 'bg-[#1C1714] text-[#D9B07B] shadow-xs'
                    : 'text-[#5C5147] hover:text-[#1C1714]'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setEmail('');
                  setPassword('');
                  setError(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                  mode === 'register'
                    ? 'bg-[#1C1714] text-[#D9B07B] shadow-xs'
                    : 'text-[#5C5147] hover:text-[#1C1714]'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Đăng ký Khách mới
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#1C1714]">
                    Đăng Nhập Hệ Thống
                  </h2>
                  <p className="text-xs text-[#6E6257]">
                    Truy cập cổng Khách hàng, Chủ khách sạn hoặc Quản trị viên.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4B4138]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9A8B7A]" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-[#DDD2C3] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#C89B63] focus:outline-none"
                      placeholder="name@stayyield.vn"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4B4138]">
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9A8B7A]" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-[#DDD2C3] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#C89B63] focus:outline-none"
                      placeholder="••••••"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#1C1714] px-4 py-3 text-xs font-bold tracking-[0.14em] text-[#D9B07B] uppercase shadow-xs hover:bg-[#2F2722] disabled:opacity-50"
                >
                  {loading ? 'Đang xác thực...' : 'Đăng nhập'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#1C1714]">
                    Đăng Ký Khách Mới
                  </h2>
                  <p className="text-xs text-[#6E6257]">
                    Tạo tài khoản cá nhân để đặt phòng &amp; theo dõi kỳ nghỉ.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4B4138]">
                    Họ và tên
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9A8B7A]" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-[#DDD2C3] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#C89B63] focus:outline-none"
                      placeholder="VD: Lê Văn Nam"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4B4138]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#9A8B7A]" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-[#DDD2C3] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#C89B63] focus:outline-none"
                      placeholder="khachmoi@gmail.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#4B4138]">
                      Mật khẩu
                    </label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-[#DDD2C3] bg-white px-3 py-2 text-sm focus:border-[#C89B63] focus:outline-none"
                      placeholder="≥ 4 ký tự"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#4B4138]">
                      Nhập lại MK
                    </label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full rounded-xl border border-[#DDD2C3] bg-white px-3 py-2 text-sm focus:border-[#C89B63] focus:outline-none"
                      placeholder="Nhập lại"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#D9B07B] px-4 py-3 text-xs font-bold tracking-[0.14em] text-[#14110F] uppercase shadow-xs hover:bg-[#E5C192] disabled:opacity-50"
                >
                  {loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản & Vào đặt phòng'}
                </button>
              </form>
            )}

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}
          </section>

          {/* NGĂN 2: Truy cập nhanh 3 bên */}
          <section className="rounded-2xl border border-[#E7DFD5] bg-white p-6 shadow-xl lg:col-span-7">
            <div className="mb-4 border-b border-[#F1EAE0] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#1C1714]">
                Truy Cập Nhanh 3 Bên (Tài Khoản Demo)
              </h2>
              <p className="text-xs text-[#6E6257]">
                Nhấn <strong>Vào ngay</strong> ở từng ngăn để kiểm thử luồng dữ liệu liên thông giữa 3 vai trò.
              </p>
            </div>

            <div className="space-y-3.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <div
                    key={acc.email}
                    className={`flex flex-col justify-between gap-3 rounded-xl border bg-[#FAF7F2] p-4 transition-all sm:flex-row sm:items-center ${acc.borderClass}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-[#8A5D28]" />
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${acc.badgeClass}`}
                        >
                          {acc.roleLabel}
                        </span>
                      </div>
                      <p className="text-xs text-[#5C5147]">{acc.desc}</p>
                      <div className="font-mono text-[11px] text-[#6E6257]">
                        Email: <strong className="text-[#1C1714]">{acc.email}</strong> · MK:{' '}
                        <strong className="text-[#1C1714]">{acc.pass}</strong>
                      </div>
                      {acc.email === 'chukhachsan@stayyield.vn' && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                          <span className="text-[11px] font-medium text-[#6E6257]">
                            Chủ KS khác:
                          </span>
                          {[
                            { label: 'Đà Nẵng Resort', email: 'danang@stayyield.vn' },
                            { label: 'Hà Nội Business', email: 'hanoi@stayyield.vn' },
                            { label: 'Sài Gòn Boutique', email: 'saigon@stayyield.vn' },
                          ].map((o) => (
                            <button
                              key={o.email}
                              type="button"
                              disabled={loading}
                              onClick={() => void handleQuickLogin(o.email, '123456')}
                              className="rounded-full border border-[#DDD2C3] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#4B4138] hover:border-[#C89B63] hover:text-[#1C1714]"
                            >
                              {o.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleQuickLogin(acc.email, acc.pass)}
                      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold tracking-wider uppercase shadow-xs transition-colors disabled:opacity-50 ${acc.btnClass}`}
                    >
                      Vào ngay
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
