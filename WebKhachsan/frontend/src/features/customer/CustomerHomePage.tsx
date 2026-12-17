import { useMemo, useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  Briefcase,
  Calendar,
  ChevronDown,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { HotelDatasetProfile, RoomTypeId } from '../../shared/types/rms';
import { formatVndLabel } from '../../shared/utils/format';
import { getHotelRooms } from './roomCatalog';
import {
  addDaysIso,
  calcNights,
  DATE_PRESETS,
  formatDateVi,
  normalizeVi,
  type CustomerSearchCriteria,
} from './customerUtils';

type OpenPopover = 'destination' | 'dates' | 'guests' | null;

interface CustomerHomePageProps {
  datasets: HotelDatasetProfile[];
  loadingDatasets: boolean;
  search: CustomerSearchCriteria;
  onUpdateSearch: (patch: Partial<CustomerSearchCriteria>) => void;
  onSelectRoomType: (rt: RoomTypeId) => void;
}

export function CustomerHomePage({
  datasets,
  loadingDatasets,
  search,
  onUpdateSearch,
  onSelectRoomType,
}: CustomerHomePageProps) {
  const navigate = useNavigate();
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const searchBarRef = useRef<HTMLDivElement>(null);
  const hotelsSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBarRef.current && !searchBarRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const nights = calcNights(search.checkIn, search.checkOut);

  const filteredDatasets = useMemo(() => {
    const q = normalizeVi(search.appliedDestination);
    if (!q) return datasets;
    return datasets.filter((ds) => {
      const hay = normalizeVi(`${ds.name} ${ds.location}`);
      return hay.includes(q);
    });
  }, [datasets, search.appliedDestination]);

  const handleApplySearch = () => {
    onUpdateSearch({ appliedDestination: search.destinationQuery });
    setOpenPopover(null);
    hotelsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResetDestination = () => {
    onUpdateSearch({ destinationQuery: '', appliedDestination: '' });
  };

  const handleCheckInChange = (val: string) => {
    const nextOut = val >= search.checkOut ? addDaysIso(val, 1) : search.checkOut;
    onUpdateSearch({ checkIn: val, checkOut: nextOut });
  };

  return (
    <div>
      {/* Full-bleed Luxury Hero + Booking.com Search Bar */}
      <section className="relative overflow-visible bg-[#1C1411]">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-55"
          style={{ backgroundImage: "url('/hero-lobby.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/45 to-[#1C1411]/95" />

        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pb-20 lg:pt-20">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-black/40 px-3.5 py-1 text-[11px] font-semibold tracking-[0.2em] text-[#F1D58B] uppercase backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Bộ sưu tập nghỉ dưỡng 2026
            </div>
            <h1 className="mt-5 font-display text-4xl font-light tracking-[0.14em] text-white sm:text-6xl">
              STAY YOUR WAY
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              Khám phá hệ thống khách sạn &amp; resort sang trọng mang bản sắc địa phương, với giá
              phòng minh bạch bằng VNĐ và chính sách đặt trực tiếp tốt nhất.
            </p>
            <button
              type="button"
              onClick={() =>
                hotelsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="mt-6 inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#F1D58B] uppercase transition hover:text-white"
            >
              Lên kế hoạch ngay hôm nay
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Search Bar (Booking.com style with golden border) */}
          <div ref={searchBarRef} className="relative mt-10">
            <div className="flex flex-col gap-1.5 rounded-xl bg-[#FEBB02] p-1.5 shadow-2xl lg:flex-row lg:items-stretch">
              {/* Destination */}
              <div className="relative flex-1 rounded-lg bg-white">
                <button
                  type="button"
                  onClick={() =>
                    setOpenPopover((prev) => (prev === 'destination' ? null : 'destination'))
                  }
                  className="flex h-full w-full items-center gap-3 px-4 py-3 text-left"
                >
                  <BedDouble className="h-5 w-5 shrink-0 text-[#6A1D1D]" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold tracking-wider text-[#7D6D61] uppercase">
                      Nhập điểm đến
                    </div>
                    <input
                      type="text"
                      value={search.destinationQuery}
                      onFocus={() => setOpenPopover('destination')}
                      onChange={(e) => {
                        onUpdateSearch({
                          destinationQuery: e.target.value,
                          appliedDestination: e.target.value,
                        });
                        setOpenPopover('destination');
                      }}
                      placeholder="Bạn muốn đến đâu? (VD: Đà Nẵng, Hà Nội, Sài Gòn, Lisbon)"
                      className="w-full bg-transparent text-sm font-medium text-[#1C1714] placeholder:text-[#9C8D82] focus:outline-none"
                    />
                  </div>
                  {search.destinationQuery && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleResetDestination();
                      }}
                      className="rounded-full p-1 text-[#7D6D61] hover:bg-[#F5EFE6]"
                    >
                      <X className="h-4 w-4" />
                    </span>
                  )}
                </button>

                {openPopover === 'destination' && (
                  <div className="absolute left-0 top-[calc(100%+8px)] z-30 w-full min-w-[300px] rounded-xl border border-[#E7DFD5] bg-white p-2 shadow-2xl">
                    <div className="px-3 py-1.5 text-[11px] font-bold tracking-wider text-[#7D6D61] uppercase">
                      Điểm đến nổi bật
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleResetDestination();
                        setOpenPopover(null);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-[#FAF6F0]"
                    >
                      <MapPin className="h-4 w-4 text-[#6A1D1D]" />
                      <div>
                        <div className="font-semibold text-[#1C1714]">Tất cả điểm đến</div>
                        <div className="text-xs text-[#7D6D61]">
                          Hiển thị toàn bộ {datasets.length} khách sạn đối tác
                        </div>
                      </div>
                    </button>
                    {datasets.map((ds) => (
                      <button
                        key={ds.id}
                        type="button"
                        onClick={() => {
                          onUpdateSearch({
                            destinationQuery: ds.location,
                            appliedDestination: ds.location,
                          });
                          setOpenPopover(null);
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-[#FAF6F0]"
                      >
                        <MapPin className="h-4 w-4 shrink-0 text-[#6A1D1D]" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-[#1C1714]">{ds.location}</div>
                          <div className="truncate text-xs text-[#7D6D61]">{ds.name}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dates */}
              <div className="relative rounded-lg bg-white lg:w-[290px]">
                <button
                  type="button"
                  onClick={() => setOpenPopover((prev) => (prev === 'dates' ? null : 'dates'))}
                  className="flex h-full w-full items-center gap-3 px-4 py-3 text-left"
                >
                  <Calendar className="h-5 w-5 shrink-0 text-[#6A1D1D]" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold tracking-wider text-[#7D6D61] uppercase">
                      Chọn ngày ({nights} đêm)
                    </div>
                    <div className="truncate text-sm font-medium text-[#1C1714]">
                      {formatDateVi(search.checkIn)} — {formatDateVi(search.checkOut)}
                    </div>
                  </div>
                </button>

                {openPopover === 'dates' && (
                  <div className="absolute left-0 top-[calc(100%+8px)] z-30 w-full min-w-[320px] rounded-xl border border-[#E7DFD5] bg-white p-4 shadow-2xl">
                    <div className="grid grid-cols-2 gap-3">
                      <label className="text-xs font-semibold text-[#4B4138]">
                        Nhận phòng
                        <input
                          type="date"
                          value={search.checkIn}
                          onChange={(e) => handleCheckInChange(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[#DCD2C4] px-2.5 py-2 text-xs text-[#1C1714]"
                        />
                      </label>
                      <label className="text-xs font-semibold text-[#4B4138]">
                        Trả phòng
                        <input
                          type="date"
                          value={search.checkOut}
                          min={addDaysIso(search.checkIn, 1)}
                          onChange={(e) => onUpdateSearch({ checkOut: e.target.value })}
                          className="mt-1 w-full rounded-lg border border-[#DCD2C4] px-2.5 py-2 text-xs text-[#1C1714]"
                        />
                      </label>
                    </div>
                    <div className="mt-3 border-t border-[#F1EAE0] pt-3">
                      <div className="mb-2 text-[11px] font-bold tracking-wider text-[#7D6D61] uppercase">
                        Gợi ý kỳ nghỉ nhanh
                      </div>
                      <div className="grid gap-1.5">
                        {DATE_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              onUpdateSearch({
                                checkIn: preset.checkIn,
                                checkOut: preset.checkOut,
                              });
                              setOpenPopover(null);
                            }}
                            className="rounded-lg border border-[#EFE6DA] px-3 py-1.5 text-left text-xs font-medium text-[#3B322B] hover:border-[#6A1D1D] hover:bg-[#FAF6F0]"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Guests & Rooms */}
              <div className="relative rounded-lg bg-white lg:w-[270px]">
                <button
                  type="button"
                  onClick={() => setOpenPopover((prev) => (prev === 'guests' ? null : 'guests'))}
                  className="flex h-full w-full items-center gap-3 px-4 py-3 text-left"
                >
                  <User className="h-5 w-5 shrink-0 text-[#6A1D1D]" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold tracking-wider text-[#7D6D61] uppercase">
                      Chọn số lượng
                    </div>
                    <div className="truncate text-sm font-medium text-[#1C1714]">
                      {search.adults} người lớn · {search.children} trẻ em · {search.rooms} phòng
                    </div>
                  </div>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#7D6D61]" />
                </button>

                {openPopover === 'guests' && (
                  <div className="absolute right-0 top-[calc(100%+8px)] z-30 w-full min-w-[290px] rounded-xl border border-[#E7DFD5] bg-white p-4 shadow-2xl">
                    {[
                      { label: 'Người lớn', key: 'adults' as const, min: 1, max: 12, val: search.adults },
                      { label: 'Trẻ em', key: 'children' as const, min: 0, max: 8, val: search.children },
                      { label: 'Số phòng', key: 'rooms' as const, min: 1, max: 10, val: search.rooms },
                    ].map((row) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between py-2.5 text-sm text-[#1C1714]"
                      >
                        <span className="font-medium">{row.label}</span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            disabled={row.val <= row.min}
                            onClick={() =>
                              onUpdateSearch({ [row.key]: Math.max(row.min, row.val - 1) })
                            }
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCD2C4] text-[#4B4138] disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center font-semibold">{row.val}</span>
                          <button
                            type="button"
                            disabled={row.val >= row.max}
                            onClick={() =>
                              onUpdateSearch({ [row.key]: Math.min(row.max, row.val + 1) })
                            }
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCD2C4] text-[#4B4138] disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setOpenPopover(null)}
                      className="mt-2 w-full rounded-lg bg-[#6A1D1D] py-2 text-xs font-bold tracking-wider text-white uppercase hover:bg-[#521515]"
                    >
                      Xong
                    </button>
                  </div>
                )}
              </div>

              {/* Search CTA */}
              <button
                type="button"
                onClick={handleApplySearch}
                className="flex items-center justify-center gap-2 rounded-lg bg-[#006CE4] px-7 py-3 text-sm font-bold text-white transition hover:bg-[#0057B8]"
              >
                <Search className="h-4 w-4" />
                Tìm
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-white/90">
              <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                <input
                  type="checkbox"
                  checked={search.isBusinessTrip}
                  onChange={(e) => onUpdateSearch({ isBusinessTrip: e.target.checked })}
                  className="h-4 w-4 rounded border-white/40 accent-[#FEBB02]"
                />
                <Briefcase className="h-3.5 w-3.5 text-[#F1D58B]" />
                <span>Tôi đi công tác</span>
              </label>

              {search.appliedDestination && (
                <div className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 backdrop-blur-sm">
                  <span>
                    Đang lọc điểm đến: <strong>{search.appliedDestination}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleResetDestination}
                    className="text-[#F1D58B] underline hover:text-white"
                  >
                    Xóa lọc
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Hotel Collection Grid */}
      <section
        ref={hotelsSectionRef}
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[#E7DFD5] pb-5 sm:flex-row sm:items-end">
          <div>
            <div className="text-[11px] font-bold tracking-[0.2em] text-[#6A1D1D] uppercase">
              Điểm đến &amp; Khách sạn đối tác
            </div>
            <h2 className="mt-1 font-display text-2xl font-medium text-[#1C1714] sm:text-3xl">
              {search.appliedDestination
                ? `Khách sạn tại "${search.appliedDestination}" (${filteredDatasets.length})`
                : `Chọn khách sạn bạn muốn lưu trú (${filteredDatasets.length})`}
            </h2>
            <p className="mt-1 text-xs text-[#6B5D52]">
              Chọn từng khách sạn để xem chi tiết bộ sưu tập phòng văn hóa địa phương hoặc chuyển
              thẳng sang trang chọn kênh &amp; thanh toán.
            </p>
          </div>
          <div className="text-xs text-[#7D6D61]">
            Nhận phòng <strong>{formatDateVi(search.checkIn)}</strong> · Trả phòng{' '}
            <strong>{formatDateVi(search.checkOut)}</strong> ({nights} đêm)
          </div>
        </div>

        {loadingDatasets ? (
          <div className="flex items-center justify-center py-20 text-sm text-[#7D6D61]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#6A1D1D]" />
            Đang tải danh sách khách sạn...
          </div>
        ) : filteredDatasets.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#E7DFD5] bg-white p-10 text-center">
            <p className="font-display text-xl text-[#1C1714]">
              Không tìm thấy khách sạn phù hợp với &ldquo;{search.appliedDestination}&rdquo;
            </p>
            <p className="mt-2 text-xs text-[#7D6D61]">
              Hãy thử tìm theo tên thành phố (Lisbon, Đà Nẵng, Hà Nội, Sài Gòn) hoặc xem tất cả.
            </p>
            <button
              type="button"
              onClick={handleResetDestination}
              className="mt-5 rounded-lg bg-[#6A1D1D] px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase hover:bg-[#521515]"
            >
              Xem tất cả khách sạn
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-7 md:grid-cols-2">
            {filteredDatasets.map((ds) => {
              const catalogRooms = getHotelRooms(ds.id);
              const coverRoom = catalogRooms[1] ?? catalogRooms[0];
              const lowestBasePrice =
                ds.segments.length > 0
                  ? Math.min(...ds.segments.map((s) => s.retail_price))
                  : 0;
              return (
                <article
                  key={ds.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E7DFD5] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="relative h-60 overflow-hidden bg-[#241B17]">
                    <img
                      src={coverRoom.primaryImage}
                      alt={ds.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                    <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      <MapPin className="h-3 w-3 text-[#F1D58B]" />
                      {ds.location}
                    </div>
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <h3 className="font-display text-2xl font-medium tracking-wide">
                          {ds.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-white/80">
                          {ds.capacity} phòng · 3 hạng phòng đặc trưng bản địa
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs leading-relaxed text-[#5C4F45]">
                        {coverRoom.subtitle}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {catalogRooms.map((rm) => (
                          <button
                            key={rm.id}
                            type="button"
                            onClick={() => {
                              onSelectRoomType(rm.id);
                              navigate(`/hotels/${ds.id}/rooms/${rm.id}`);
                            }}
                            className="rounded-full border border-[#E7DFD5] bg-[#FAF6F0] px-2.5 py-1 text-[11px] font-medium text-[#4B4138] transition hover:border-[#6A1D1D] hover:text-[#6A1D1D]"
                          >
                            {rm.title}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#F1EAE0] pt-4">
                      <div>
                        <div className="text-[10px] font-bold tracking-wider text-[#7D6D61] uppercase">
                          Giá tham khảo từ
                        </div>
                        <div className="font-display text-xl font-semibold text-[#6A1D1D]">
                          {formatVndLabel(lowestBasePrice, ds.currency)}
                          <span className="font-sans text-xs font-normal text-[#7D6D61]">
                            {' '}
                            / đêm
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectRoomType('superior');
                            navigate(`/hotels/${ds.id}/rooms/superior`);
                          }}
                          className="rounded-lg border border-[#6A1D1D] px-4 py-2.5 text-xs font-bold tracking-wider text-[#6A1D1D] uppercase transition hover:bg-[#FAF4EE]"
                        >
                          Xem phòng
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectRoomType('superior');
                            navigate(`/hotels/${ds.id}/book`);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6A1D1D] px-4 py-2.5 text-xs font-bold tracking-wider text-white uppercase transition hover:bg-[#521515]"
                        >
                          Đặt ngay
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
