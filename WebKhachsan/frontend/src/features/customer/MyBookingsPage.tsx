import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calendar,
  CalendarCheck,
  Loader2,
  Trash2,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import type { BookingRecord, HotelDatasetProfile, RoomTypeId } from '../../shared/types/rms';
import { formatMoney } from '../../shared/utils/format';
import { getRoomSpec } from './roomCatalog';
import { formatDateVi } from './customerUtils';

interface MyBookingsPageProps {
  bookings: BookingRecord[];
  datasets: HotelDatasetProfile[];
  loading: boolean;
  onRefreshBookings: () => Promise<void>;
}

export function MyBookingsPage({
  bookings,
  datasets,
  loading,
  onRefreshBookings,
}: MyBookingsPageProps) {
  const [cancellingId, setCancellingId] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    setError('');
    try {
      await apiClient.cancelBooking(bookingId);
      await onRefreshBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể hủy đặt phòng.');
    } finally {
      setCancellingId('');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFD5] pb-5">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6A1D1D] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại trang chủ
          </Link>
          <h1 className="mt-2 font-display text-3xl font-medium text-[#1C1714]">
            Đặt phòng của tôi ({bookings.length})
          </h1>
          <p className="mt-1 text-xs text-[#6B5D52]">
            Theo dõi lịch trình lưu trú, hạng phòng đã đặt và giá thanh toán VNĐ theo từng đơn.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[#6A1D1D] px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase hover:bg-[#521515]"
        >
          Tìm khách sạn mới
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-[#7D6D61]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#6A1D1D]" />
          Đang tải danh sách đặt phòng...
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E7DFD5] bg-white p-12 text-center shadow-xs">
          <CalendarCheck className="mx-auto h-10 w-10 text-[#C4B29D]" />
          <h2 className="mt-3 font-display text-xl text-[#1C1714]">
            Bạn chưa có đơn đặt phòng nào
          </h2>
          <p className="mt-1 text-xs text-[#7D6D61]">
            Hãy quay lại trang chủ để khám phá các khách sạn &amp; resort đang mở bán.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#6A1D1D] px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase hover:bg-[#521515]"
          >
            Khám phá khách sạn
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((bk) => {
            const roomType: RoomTypeId = bk.room_type ?? 'superior';
            const roomSpec = getRoomSpec(bk.dataset_id, roomType);
            const hotelProfile = datasets.find((d) => d.id === bk.dataset_id);
            const currency = hotelProfile?.currency ?? 'VND';
            const totalAmount =
              bk.total_retail_price ?? bk.retail_price_per_room * bk.rooms * bk.nights;

            return (
              <div
                key={bk.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <img
                  src={roomSpec.primaryImage}
                  alt={roomSpec.title}
                  className="h-28 w-full shrink-0 rounded-xl object-cover sm:w-40"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#FAF4EE] px-2 py-0.5 text-[10px] font-bold text-[#6A1D1D]">
                      #{bk.id}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 uppercase">
                      Đã xác nhận
                    </span>
                    {bk.is_business_trip && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        <Briefcase className="h-2.5 w-2.5" />
                        Công tác
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 font-display text-xl font-medium text-[#1C1714]">
                    {bk.hotel_name || hotelProfile?.name || bk.dataset_id} · {roomSpec.title}
                  </h3>

                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B5D52]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#6A1D1D]" />
                      {formatDateVi(bk.check_in)} – {formatDateVi(bk.check_out)} ({bk.nights} đêm)
                    </span>
                    <span>
                      {bk.rooms} phòng · {bk.adults} người lớn
                      {bk.children > 0 ? `, ${bk.children} trẻ em` : ''}
                    </span>
                    <span>Kênh: {bk.channel_name}</span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  <div className="text-right">
                    <div className="text-[10px] font-bold tracking-wider text-[#7D6D61] uppercase">
                      Tổng thanh toán
                    </div>
                    <div className="font-display text-xl font-semibold text-[#6A1D1D]">
                      {formatMoney(totalAmount, currency)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/hotels/${bk.dataset_id}/rooms/${roomType}`}
                      className="rounded-lg border border-[#E7DFD5] px-3 py-1.5 text-xs font-semibold text-[#4B4138] hover:border-[#6A1D1D] hover:text-[#6A1D1D]"
                    >
                      Xem lại phòng
                    </Link>
                    <button
                      type="button"
                      disabled={cancellingId === bk.id}
                      onClick={() => handleCancel(bk.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      {cancellingId === bk.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Hủy
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
