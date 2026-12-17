import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  LogOut,
  User,
} from 'lucide-react';
import type {
  HotelDatasetProfile,
  RoomTypeId,
  UserAccount,
} from '../../shared/types/rms';
import { getHotelRooms } from './roomCatalog';

export type MegaMenuKey = 'rooms' | 'offers' | 'experiences' | null;

interface LuxuryMegaNavProps {
  user: UserAccount;
  activeHotel?: HotelDatasetProfile;
  destinationOptions: { location: string; count: number }[];
  selectedRoomType: RoomTypeId;
  myBookingsCount: number;
  activeTab: 'book' | 'my_bookings';
  onLogout: () => void;
  onGoHome?: () => void;
  onBookNow: () => void;
  onSelectMyBookings: () => void;
  onSelectRoomType: (roomType: RoomTypeId) => void;
  onApplyOfferPreset: (
    preset: 'direct_0fee' | 'holiday_30_4' | 'weekday_deal' | 'business_corp',
  ) => void;
  onSelectDestination: (location: string) => void;
}

const OFFER_ITEMS: {
  id: 'direct_0fee' | 'holiday_30_4' | 'weekday_deal' | 'business_corp';
  label: string;
}[] = [
  {
    id: 'direct_0fee',
    label: 'Đặt trực tiếp Website riêng (0% phí trung gian)',
  },
  {
    id: 'holiday_30_4',
    label: 'Kỳ nghỉ Lễ 30/4 – 2/5 (Trọn gói 2 đêm)',
  },
  {
    id: 'weekday_deal',
    label: 'Ưu đãi Ngày thường (Giá tốt nhất)',
  },
  {
    id: 'business_corp',
    label: 'Gói Khách Doanh nghiệp (Corporate Rate)',
  },
];

export function LuxuryMegaNav({
  user,
  activeHotel,
  destinationOptions,
  selectedRoomType,
  myBookingsCount,
  activeTab,
  onLogout,
  onGoHome,
  onBookNow,
  onSelectMyBookings,
  onSelectRoomType,
  onApplyOfferPreset,
  onSelectDestination,
}: LuxuryMegaNavProps) {
  const location = useLocation();
  const [openMenu, setOpenMenu] = useState<MegaMenuKey>(null);
  const navWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOpenMenu(null);
  }, [location.pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navWrapRef.current && !navWrapRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleMenu = (key: Exclude<MegaMenuKey, null>) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  const isHome = location.pathname === '/';
  const isRoomsRoute = location.pathname.includes('/rooms/');
  const hotelName = activeHotel?.name ?? 'StayYield Resort & Lodge';
  const hotelLocation = activeHotel?.location ?? 'Việt Nam';
  const brandSubtitle = isHome
    ? 'HOTELS & RESORTS'
    : (activeHotel?.name ?? 'HOTELS & RESORTS');

  return (
    <div ref={navWrapRef} className="sticky top-0 z-40 shadow-xs">
      {/* 1. Top Thin Deep Burgundy Strip (matching Victoria top bar) */}
      <div className="bg-[#6A1D1D] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-[11px] font-medium tracking-[0.16em] uppercase sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onSelectDestination('');
            }}
            className="inline-flex items-center gap-2 text-white/95 uppercase transition-colors hover:text-[#F4E6D4]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>STAYYIELD HOTELS &amp; RESORTS</span>
          </button>

          <div className="flex items-center gap-3 tracking-normal normal-case">
            <span className="hidden items-center gap-1.5 text-xs text-white/90 sm:inline-flex">
              <User className="h-3.5 w-3.5 text-[#F4D9B0]" />
              {user.name}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1 rounded-full border border-white/25 px-2.5 py-0.5 text-[11px] font-medium text-white transition-colors hover:bg-white/15"
            >
              <LogOut className="h-3 w-3" />
              Đăng xuất
            </button>
          </div>
        </div>
      </div>

      {/* 2. Main Warm Ivory Navbar */}
      <div className="border-b border-[#E5DDD0] bg-[#FAF7F2]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-4 py-3 sm:px-6 lg:flex-nowrap lg:px-8">
          {/* Architectural Brand Emblem */}
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              (onGoHome ?? onBookNow)();
            }}
            className="flex shrink-0 items-center gap-2.5 text-left"
          >
            <svg
              viewBox="0 0 44 40"
              className="h-8 w-9 shrink-0 text-[#6A1D1D]"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 15L22 5L40 15"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9 17H35"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <rect
                x="13"
                y="21"
                width="18"
                height="13"
                stroke="currentColor"
                strokeWidth="2.2"
              />
              <path d="M10 34H34" stroke="currentColor" strokeWidth="1.8" />
            </svg>
            <div className="min-w-0">
              <div className="font-display text-lg leading-tight font-medium tracking-[0.16em] text-[#4E3B31] uppercase xl:text-xl">
                STAYYIELD
              </div>
              <div
                title={brandSubtitle}
                className="max-w-[200px] truncate text-[10px] tracking-[0.08em] text-[#7D6D61] uppercase xl:max-w-[240px]"
              >
                {brandSubtitle}
              </div>
            </div>
          </button>

          {/* Center Mega-Menu Triggers */}
          <nav className="order-3 flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-[#ECE4D8] pt-2.5 lg:order-2 lg:w-auto lg:flex-nowrap lg:gap-x-4 lg:border-t-0 lg:pt-0 xl:gap-x-6">
            <button
              type="button"
              onClick={() => toggleMenu('rooms')}
              className={`inline-flex items-center gap-1 border-b-2 py-1 text-[11px] font-semibold tracking-[0.07em] whitespace-nowrap uppercase transition-colors xl:text-xs xl:tracking-[0.11em] ${
                openMenu === 'rooms' || isRoomsRoute
                  ? 'border-[#6A1D1D] text-[#6A1D1D]'
                  : 'border-transparent text-[#3A2E27] hover:text-[#6A1D1D]'
              }`}
            >
              <span>Phòng &amp; Suite</span>
              {openMenu === 'rooms' ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleMenu('offers')}
              className={`inline-flex items-center gap-1 border-b-2 py-1 text-[11px] font-semibold tracking-[0.07em] whitespace-nowrap uppercase transition-colors xl:text-xs xl:tracking-[0.11em] ${
                openMenu === 'offers'
                  ? 'border-[#6A1D1D] text-[#6A1D1D]'
                  : 'border-transparent text-[#3A2E27] hover:text-[#6A1D1D]'
              }`}
            >
              <span>Ưu đãi đặc biệt</span>
              {openMenu === 'offers' ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleMenu('experiences')}
              className={`inline-flex items-center gap-1 border-b-2 py-1 text-[11px] font-semibold tracking-[0.07em] whitespace-nowrap uppercase transition-colors xl:text-xs xl:tracking-[0.11em] ${
                openMenu === 'experiences'
                  ? 'border-[#6A1D1D] text-[#6A1D1D]'
                  : 'border-transparent text-[#3A2E27] hover:text-[#6A1D1D]'
              }`}
            >
              <span>Trải nghiệm</span>
              {openMenu === 'experiences' ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onSelectMyBookings();
              }}
              className={`border-b-2 py-1 text-[11px] font-semibold tracking-[0.07em] whitespace-nowrap uppercase transition-colors xl:text-xs xl:tracking-[0.11em] ${
                activeTab === 'my_bookings'
                  ? 'border-[#6A1D1D] text-[#6A1D1D]'
                  : 'border-transparent text-[#3A2E27] hover:text-[#6A1D1D]'
              }`}
            >
              Đơn của tôi ({myBookingsCount})
            </button>
          </nav>

          {/* Right Pill CTA */}
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onBookNow();
            }}
            className="order-2 shrink-0 rounded-full bg-[#6A1D1D] px-4 py-2 text-[11px] font-bold tracking-[0.12em] whitespace-nowrap text-white uppercase shadow-xs transition-colors hover:bg-[#521515] lg:order-3 xl:px-5 xl:text-xs"
          >
            ĐẶT NGAY
          </button>
        </div>

        {/* 3. Full-Width 2-Column Mega-Menu Panel (matching screenshot) */}
        {openMenu && (
          <div className="border-t border-[#EAE0D3] bg-[#FAF7F2] shadow-xl">
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-6 py-10 md:grid-cols-12">
              {openMenu === 'rooms' && (
                <>
                  <div className="border-[#E5DDD0] pr-6 md:col-span-5 md:border-r">
                    <div className="text-[11px] font-semibold tracking-[0.18em] text-[#7B2828] uppercase">
                      CHỐN NGHỈ DƯỠNG TẠI {hotelLocation}
                    </div>
                    <h3 className="font-display mt-2 text-3xl font-medium text-[#2A211C]">
                      Phòng &amp; Suite
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#5E5248]">
                      Các hạng phòng tại {hotelName} mang phong cách thanh lịch, tầm nhìn rộng mở cùng mức giá cập nhật theo thời gian thực.
                    </p>
                  </div>
                  <div className="md:col-span-7 md:pl-4">
                    <div className="text-[11px] font-semibold tracking-[0.18em] text-[#7D6D61] uppercase">
                      PHÒNG
                    </div>
                    <div className="mt-3 space-y-2.5">
                      {getHotelRooms(activeHotel?.id).map((item) => {
                        const isSel = selectedRoomType === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              onSelectRoomType(item.id);
                              setOpenMenu(null);
                            }}
                            className={`flex w-full items-baseline justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                              isSel
                                ? 'bg-[#EFE6D8] text-[#6A1D1D]'
                                : 'text-[#2A211C] hover:bg-[#F2EAE0] hover:text-[#6A1D1D]'
                            }`}
                          >
                            <span className="font-display text-xl font-medium">
                              {item.title}
                            </span>
                            <span className="shrink-0 text-xs font-medium text-[#7D6D61]">
                              {item.area}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {openMenu === 'offers' && (
                <>
                  <div className="border-[#E5DDD0] pr-6 md:col-span-5 md:border-r">
                    <div className="text-[11px] font-semibold tracking-[0.18em] text-[#7B2828] uppercase">
                      ĐẶC QUYỀN ĐẶT PHÒNG TRỰC TUYẾN
                    </div>
                    <h3 className="font-display mt-2 text-3xl font-medium text-[#2A211C]">
                      Ưu đãi Đặc biệt
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#5E5248]">
                      Chọn nhanh các gói ưu đãi theo ngày lưu trú, đặt trực tiếp không hoa hồng hoặc gói dành cho khách công tác.
                    </p>
                  </div>
                  <div className="md:col-span-7 md:pl-4">
                    <div className="text-[11px] font-semibold tracking-[0.18em] text-[#7D6D61] uppercase">
                      GÓI ƯU ĐÃI ÁP DỤNG NGAY
                    </div>
                    <div className="mt-3 space-y-2">
                      {OFFER_ITEMS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onApplyOfferPreset(item.id);
                            setOpenMenu(null);
                          }}
                          className="block w-full rounded-xl px-3 py-2 text-left font-display text-xl font-medium text-[#2A211C] transition-colors hover:bg-[#F2EAE0] hover:text-[#6A1D1D]"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {openMenu === 'experiences' && (
                <>
                  <div className="border-[#E5DDD0] pr-6 md:col-span-5 md:border-r">
                    <div className="text-[11px] font-semibold tracking-[0.18em] text-[#7B2828] uppercase">
                      KHÁM PHÁ ĐIỂM ĐẾN
                    </div>
                    <h3 className="font-display mt-2 text-3xl font-medium text-[#2A211C]">
                      Trải nghiệm Bản địa
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#5E5248]">
                      Chọn điểm đến bạn muốn khám phá để lọc ngay các khách sạn phù hợp trong hệ thống.
                    </p>
                  </div>
                  <div className="md:col-span-7 md:pl-4">
                    <div className="text-[11px] font-semibold tracking-[0.18em] text-[#7D6D61] uppercase">
                      ĐIỂM ĐẾN NỔI BẬT
                    </div>
                    <div className="mt-3 space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectDestination('');
                          setOpenMenu(null);
                        }}
                        className="block w-full rounded-xl px-3 py-2 text-left font-display text-xl font-medium text-[#2A211C] hover:bg-[#F2EAE0] hover:text-[#6A1D1D]"
                      >
                        Tất cả điểm đến
                      </button>
                      {destinationOptions.map((opt) => (
                        <button
                          key={opt.location}
                          type="button"
                          onClick={() => {
                            onSelectDestination(opt.location);
                            setOpenMenu(null);
                          }}
                          className="flex w-full items-baseline justify-between rounded-xl px-3 py-2 text-left hover:bg-[#F2EAE0]"
                        >
                          <span className="font-display text-xl font-medium text-[#2A211C] hover:text-[#6A1D1D]">
                            {opt.location}
                          </span>
                          <span className="font-mono text-xs text-[#7D6D61]">
                            {opt.count} khách sạn
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
