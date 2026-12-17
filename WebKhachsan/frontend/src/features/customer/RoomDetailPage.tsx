import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Loader2, Users } from 'lucide-react';
import { apiClient } from '../../api/client';
import type { PublicHotelOfferResponse, RoomTypeId } from '../../shared/types/rms';
import { RoomDetailShowcase } from './RoomDetailShowcase';
import {
  calcNights,
  formatDateVi,
  parseRoomType,
  type CustomerSearchCriteria,
} from './customerUtils';

interface RoomDetailPageProps {
  selectedChannelId: string;
  search: CustomerSearchCriteria;
  onActiveHotelChange: (hotelId: string) => void;
  onSelectRoomType: (rt: RoomTypeId) => void;
}

export function RoomDetailPage({
  selectedChannelId,
  search,
  onActiveHotelChange,
  onSelectRoomType,
}: RoomDetailPageProps) {
  const { hotelId, roomType: roomParam } = useParams<{
    hotelId: string;
    roomType: string;
  }>();
  const navigate = useNavigate();

  const resolvedHotelId = hotelId ?? '';
  const activeRoomType = parseRoomType(roomParam);
  const nights = calcNights(search.checkIn, search.checkOut);

  const [offersData, setOffersData] = useState<PublicHotelOfferResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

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
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không tải được thông tin phòng.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [resolvedHotelId, search.checkIn, search.checkOut, activeRoomType]);

  if (loading && !offersData) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center text-sm text-[#7D6D61]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#6A1D1D]" />
        Đang tải không gian hạng phòng...
      </div>
    );
  }

  if (error || !offersData) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="font-display text-2xl text-[#1C1714]">Không tìm thấy hạng phòng</p>
        <p className="mt-2 text-xs text-[#7D6D61]">{error || 'Khách sạn không tồn tại.'}</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#6A1D1D] px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase hover:bg-[#521515]"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách khách sạn
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-12">
      {/* Compact Stay Context Bar */}
      <div className="border-b border-[#E7DFD5] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-semibold text-[#6A1D1D] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Chọn khách sạn khác
          </Link>

          <div className="flex flex-wrap items-center gap-4 text-[#4B4138]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#6A1D1D]" />
              {formatDateVi(search.checkIn)} — {formatDateVi(search.checkOut)} ({nights} đêm)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#6A1D1D]" />
              {search.adults} người lớn · {search.children} trẻ em · {search.rooms} phòng
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <RoomDetailShowcase
          offersData={offersData}
          roomType={activeRoomType}
          selectedChannelId={selectedChannelId}
          onGoHome={() => navigate('/')}
          onSelectRoomType={(nextRt) => navigate(`/hotels/${resolvedHotelId}/rooms/${nextRt}`)}
          onBookRoomClick={() => navigate(`/hotels/${resolvedHotelId}/book?room=${activeRoomType}`)}
        />
      </div>
    </div>
  );
}
