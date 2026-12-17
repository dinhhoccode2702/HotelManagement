import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Globe,
  Loader2,
  Lock,
  Sparkles,
  User,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import type {
  BookingRecord,
  PublicHotelOfferResponse,
  RoomTypeId,
  UserAccount,
} from '../../shared/types/rms';
import { formatMoney, formatVndLabel } from '../../shared/utils/format';
import { getHotelRooms, getRoomSpec } from './roomCatalog';
import {
  addDaysIso,
  calcNights,
  formatDateVi,
  parseRoomType,
  type CustomerSearchCriteria,
} from './customerUtils';

interface BookingCheckoutPageProps {
  user: UserAccount;
  selectedChannelId: string;
  onSelectChannelId: (channelId: string) => void;
  search: CustomerSearchCriteria;
  onUpdateSearch: (patch: Partial<CustomerSearchCriteria>) => void;
  onActiveHotelChange: (hotelId: string) => void;
  onSelectRoomType: (rt: RoomTypeId) => void;
  onBookingCreated: (booking: BookingRecord) => void;
}

export function BookingCheckoutPage({
  user,
  selectedChannelId,
  onSelectChannelId,
  search,
  onUpdateSearch,
  onActiveHotelChange,
  onSelectRoomType,
  onBookingCreated,
}: BookingCheckoutPageProps) {
  const { hotelId } = useParams<{ hotelId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const resolvedHotelId = hotelId ?? '';
  const activeRoomType = parseRoomType(searchParams.get('room'));
  const nights = calcNights(search.checkIn, search.checkOut);

  const [offersData, setOffersData] = useState<PublicHotelOfferResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [guestName, setGuestName] = useState<string>(user.name);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (!resolvedHotelId) return;
    onActiveHotelChange(resolvedHotelId);
  }, [resolvedHotelId, onActiveHotelChange]);

  useEffect(() => {
    onSelectRoomType(activeRoomType);
  }, [activeRoomType, onSelectRoomType]);

  useEffect(() => {
    if (!resolvedHotelId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    apiClient
      .getPublicHotelOffers(resolvedHotelId, search.checkIn, search.checkOut, activeRoomType)
      .then((res) => {
        if (!cancelled) {
          setOffersData(res);
          const selectedStillOpen = res.offers.some(
            (o) => o.channel_id === selectedChannelId && o.is_open,
          );
          if (!selectedStillOpen) {
            const firstOpen = res.offers.find((o) => o.is_open);
            if (firstOpen) onSelectChannelId(firstOpen.channel_id);
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không tải được giá phòng.');
          setLoading(false);
        }
      });
  }, [resolvedHotelId, search.checkIn, search.checkOut, activeRoomType, selectedChannelId, onSelectChannelId]);

  const handleRoomSwitch = (rt: RoomTypeId) => {
    setConfirmedBooking(null);
    setSearchParams({ room: rt });
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offersData || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await apiClient.createBooking({
        dataset_id: offersData.dataset_id,
        channel_id: selectedChannelId,
        guest_name: guestName.trim() || user.name,
        rooms: search.rooms,
        check_in: search.checkIn,
        check_out: search.checkOut,
        adults: search.adults,
        children: search.children,
        is_business_trip: search.isBusinessTrip,
        room_type: activeRoomType,
      });
      setConfirmedBooking(res.booking);
      onBookingCreated(res.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đặt phòng thất bại, vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !offersData) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center text-sm text-[#7D6D61]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#6A1D1D]" />
        Đang đồng bộ giá trực tiếp từ hệ thống khách sạn...
      </div>
    );
  }

  if (!offersData) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-display text-2xl text-[#1C1714]">Không tải được trang đặt phòng</p>
        <p className="mt-2 text-xs text-[#7D6D61]">{error || 'Khách sạn không tồn tại.'}</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#6A1D1D] px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại trang chủ
        </Link>
      </div>
    );
  }

  const catalogRooms = getHotelRooms(offersData.dataset_id);
  const currentRoom = getRoomSpec(offersData.dataset_id, activeRoomType);
  const activeOffer = offersData.offers.find((o) => o.channel_id === selectedChannelId);
  const fallbackOpenOffer = offersData.offers.find((o) => o.is_open);
  const perNightRate = activeOffer?.retail_price ?? fallbackOpenOffer?.retail_price ?? 0;
  const totalEstimated = perNightRate * nights * search.rooms;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb & quick back links */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFD5] pb-4 text-xs">
        <div className="flex items-center gap-2 text-[#7D6D61]">
          <Link to="/" className="hover:text-[#6A1D1D] hover:underline">
            Trang Chủ
          </Link>
          <span>/</span>
          <Link
            to={`/hotels/${offersData.dataset_id}/rooms/${activeRoomType}`}
            className="text-[#6A1D1D] hover:underline"
          >
            {offersData.hotel_name} · {currentRoom.title}
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#1C1714]">Chọn kênh &amp; Xác nhận đặt phòng</span>
        </div>

        <Link
          to={`/hotels/${offersData.dataset_id}/rooms/${activeRoomType}`}
          className="inline-flex items-center gap-1.5 font-semibold text-[#6A1D1D] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Xem lại ảnh &amp; tiện nghi phòng
        </Link>
      </div>

      {/* Confirmation Banner */}
      {confirmedBooking && (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
              <div>
                <h2 className="font-display text-xl font-semibold text-emerald-950">
                  Đặt phòng thành công! Mã đơn #{confirmedBooking.id}
                </h2>
                <p className="mt-1 text-xs text-emerald-800">
                  {currentRoom.title} · {confirmedBooking.rooms} phòng × {nights} đêm · Tổng thanh
                  toán{' '}
                  <strong>
                    {formatMoney(
                      confirmedBooking.total_retail_price ??
                        confirmedBooking.retail_price_per_room *
                          confirmedBooking.rooms *
                          confirmedBooking.nights,
                      offersData.currency,
                    )}
                  </strong>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/my-bookings')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold tracking-wider text-white uppercase hover:bg-emerald-800"
              >
                <CalendarCheck className="h-4 w-4" />
                Xem Đặt phòng của tôi
              </button>
              <Link
                to="/"
                className="rounded-lg border border-emerald-300 bg-white px-4 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
              >
                Về trang chủ
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Room Tier Selector Strip */}
      <section className="mt-6">
        <div className="text-[11px] font-bold tracking-[0.2em] text-[#6A1D1D] uppercase">
          Bước 1 · Chọn hạng phòng tại {offersData.hotel_name}
        </div>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {catalogRooms.map((rm) => {
            const isSelected = rm.id === activeRoomType;
            return (
              <button
                key={rm.id}
                type="button"
                onClick={() => handleRoomSwitch(rm.id)}
                className={`flex items-center gap-3.5 rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? 'border-[#6A1D1D] bg-[#FAF4EE] ring-1 ring-[#6A1D1D]'
                    : 'border-[#E7DFD5] bg-white hover:border-[#CBBBA8]'
                }`}
              >
                <img
                  src={rm.primaryImage}
                  alt={rm.title}
                  className="h-16 w-20 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-base font-medium text-[#1C1714]">
                    {rm.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#7D6D61]">
                    {rm.area} · {rm.capacity}
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-[#6A1D1D]">
                    {rm.tags[0]}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-column Checkout Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left 7 cols: Stay Dates editor & Booking Channels */}
        <div className="space-y-6 lg:col-span-7">
          {/* Editable Dates & Guests */}
          <div className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#6A1D1D] uppercase">
              <Calendar className="h-4 w-4" />
              Bước 2 · Ngày lưu trú &amp; số khách
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <label className="text-xs font-medium text-[#4B4138]">
                Nhận phòng
                <input
                  type="date"
                  value={search.checkIn}
                  onChange={(e) => {
                    const nextIn = e.target.value;
                    const nextOut =
                      nextIn >= search.checkOut ? addDaysIso(nextIn, 1) : search.checkOut;
                    onUpdateSearch({ checkIn: nextIn, checkOut: nextOut });
                  }}
                  className="mt-1 w-full rounded-lg border border-[#DCD2C4] px-2.5 py-2 text-xs text-[#1C1714]"
                />
              </label>
              <label className="text-xs font-medium text-[#4B4138]">
                Trả phòng
                <input
                  type="date"
                  value={search.checkOut}
                  min={addDaysIso(search.checkIn, 1)}
                  onChange={(e) => onUpdateSearch({ checkOut: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#DCD2C4] px-2.5 py-2 text-xs text-[#1C1714]"
                />
              </label>
              <label className="text-xs font-medium text-[#4B4138]">
                Số phòng
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={search.rooms}
                  onChange={(e) =>
                    onUpdateSearch({ rooms: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="mt-1 w-full rounded-lg border border-[#DCD2C4] px-2.5 py-2 text-xs text-[#1C1714]"
                />
              </label>
              <label className="text-xs font-medium text-[#4B4138]">
                Người lớn
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={search.adults}
                  onChange={(e) =>
                    onUpdateSearch({ adults: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="mt-1 w-full rounded-lg border border-[#DCD2C4] px-2.5 py-2 text-xs text-[#1C1714]"
                />
              </label>
            </div>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs text-[#4B4138]">
              <input
                type="checkbox"
                checked={search.isBusinessTrip}
                onChange={(e) => onUpdateSearch({ isBusinessTrip: e.target.checked })}
                className="h-4 w-4 accent-[#6A1D1D]"
              />
              <Briefcase className="h-3.5 w-3.5 text-[#6A1D1D]" />
              Đặt phòng cho chuyến công tác
            </label>
          </div>

          {/* Channel Selection */}
          <div className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#6A1D1D] uppercase">
                <Globe className="h-4 w-4" />
                Bước 3 · Chọn kênh đặt phòng (Channel Manager)
              </div>
              {loading && <Loader2 className="h-4 w-4 animate-spin text-[#6A1D1D]" />}
            </div>

            <div className="mt-4 space-y-3">
              {offersData.offers.map((offer) => {
                const isSelected = offer.channel_id === selectedChannelId;
                return (
                  <button
                    key={offer.channel_id}
                    type="button"
                    disabled={!offer.is_open}
                    onClick={() => onSelectChannelId(offer.channel_id)}
                    className={`flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition ${
                      !offer.is_open
                        ? 'cursor-not-allowed border-[#EFE6DA] bg-[#F7F3EE] opacity-65'
                        : isSelected
                          ? 'border-[#6A1D1D] bg-[#FAF4EE] ring-1 ring-[#6A1D1D]'
                          : 'border-[#E7DFD5] bg-white hover:border-[#CBBBA8]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#1C1714]">{offer.channel_name}</span>
                        {offer.channel_id === 'web_direct' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#6A1D1D]/10 px-2 py-0.5 text-[10px] font-bold text-[#6A1D1D]">
                            <Sparkles className="h-2.5 w-2.5" />
                            Ưu đãi trực tiếp
                          </span>
                        )}
                        {!offer.is_open && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                            <Lock className="h-2.5 w-2.5" />
                            Đã khóa bởi RMS
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#7D6D61]">{offer.status_note}</p>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="font-display text-lg font-semibold text-[#6A1D1D]">
                        {formatVndLabel(offer.retail_price, offersData.currency)}
                      </div>
                      <div className="text-[11px] text-[#7D6D61]">/ đêm</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 5 cols: Booking Summary & Submit */}
        <aside className="lg:col-span-5">
          <form
            onSubmit={handleConfirmBooking}
            className="sticky top-28 overflow-hidden rounded-2xl border border-[#E7DFD5] bg-white shadow-md"
          >
            <div className="relative h-40">
              <img
                src={currentRoom.primaryImage}
                alt={currentRoom.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-5 right-5 text-white">
                <div className="text-[10px] font-bold tracking-widest text-[#F1D58B] uppercase">
                  {offersData.hotel_name}
                </div>
                <div className="font-display text-xl font-medium">{currentRoom.title}</div>
              </div>
            </div>

            <div className="space-y-4 p-6">
              <label className="block text-xs font-semibold text-[#4B4138]">
                Tên khách nhận phòng
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7D6D61]" />
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full rounded-lg border border-[#DCD2C4] py-2 pl-9 pr-3 text-sm text-[#1C1714] focus:border-[#6A1D1D] focus:outline-none"
                  />
                </div>
              </label>

              <div className="divide-y divide-[#F1EAE0] rounded-xl border border-[#EFE6DA] bg-[#FCF9F5] px-4 py-1 text-xs">
                <div className="flex justify-between py-2.5">
                  <span className="text-[#7D6D61]">Kênh đã chọn</span>
                  <span className="font-semibold text-[#1C1714]">
                    {activeOffer?.channel_name ?? 'Chưa mở'}
                  </span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#7D6D61]">Thời gian lưu trú</span>
                  <span className="font-semibold text-[#1C1714]">
                    {formatDateVi(search.checkIn)} – {formatDateVi(search.checkOut)} ({nights} đêm)
                  </span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#7D6D61]">Số lượng</span>
                  <span className="font-semibold text-[#1C1714]">
                    {search.rooms} phòng · {search.adults} người lớn, {search.children} trẻ em
                  </span>
                </div>
                <div className="flex justify-between py-2.5">
                  <span className="text-[#7D6D61]">Đơn giá / đêm</span>
                  <span className="font-semibold text-[#1C1714]">
                    {formatMoney(perNightRate, offersData.currency)}
                  </span>
                </div>
              </div>

              <div className="flex items-baseline justify-between border-t border-[#E7DFD5] pt-4">
                <div>
                  <div className="text-xs font-bold text-[#1C1714] uppercase">Tổng thanh toán</div>
                  <div className="text-[11px] text-[#7D6D61]">
                    {search.rooms} phòng × {nights} đêm (VNĐ)
                  </div>
                </div>
                <div className="font-display text-2xl font-semibold text-[#6A1D1D]">
                  {formatMoney(totalEstimated, offersData.currency)}
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !activeOffer?.is_open}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#6A1D1D] py-3.5 text-xs font-bold tracking-[0.18em] text-white uppercase transition hover:bg-[#521515] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    Xác nhận đặt phòng
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
}
