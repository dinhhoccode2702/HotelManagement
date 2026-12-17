import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { apiClient } from '../../api/client';
import type {
  BookingRecord,
  HotelDatasetProfile,
  RoomTypeId,
  UserAccount,
} from '../../shared/types/rms';
import { BookingCheckoutPage } from './BookingCheckoutPage';
import { CustomerChatWidget } from './CustomerChatWidget';
import { CustomerHomePage } from './CustomerHomePage';
import type { CustomerSearchCriteria } from './customerUtils';
import { LuxuryMegaNav } from './LuxuryMegaNav';
import { MyBookingsPage } from './MyBookingsPage';
import { RoomDetailPage } from './RoomDetailPage';

interface CustomerPortalAppProps {
  user: UserAccount;
  onLogout: () => void;
}

export function CustomerPortalApp({ user, onLogout }: CustomerPortalAppProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const [datasets, setDatasets] = useState<HotelDatasetProfile[]>([]);
  const [loadingDatasets, setLoadingDatasets] = useState<boolean>(true);
  const [activeHotelId, setActiveHotelId] = useState<string>('');
  const [selectedRoomType, setSelectedRoomType] = useState<RoomTypeId>('superior');
  const [selectedChannelId, setSelectedChannelId] = useState<string>('web_direct');

  const [myBookings, setMyBookings] = useState<BookingRecord[]>([]);
  const [loadingBookings, setLoadingBookings] = useState<boolean>(false);

  const [search, setSearch] = useState<CustomerSearchCriteria>({
    destinationQuery: '',
    appliedDestination: '',
    checkIn: '2026-04-30',
    checkOut: '2026-05-01',
    adults: 2,
    children: 0,
    rooms: 1,
    isBusinessTrip: false,
  });

  const handleUpdateSearch = useCallback((patch: Partial<CustomerSearchCriteria>) => {
    setSearch((prev) => ({ ...prev, ...patch }));
  }, []);

  const refreshBookings = useCallback(async () => {
    setLoadingBookings(true);
    try {
      const list = await apiClient.listMyBookings();
      setMyBookings(list);
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingDatasets(true);
    apiClient
      .listDatasets()
      .then((res) => {
        if (cancelled) return;
        setDatasets(res.datasets);
        setActiveHotelId((prev) => prev || res.active_dataset_id || res.datasets[0]?.id || '');
      })
      .finally(() => {
        if (!cancelled) setLoadingDatasets(false);
      });

    refreshBookings();

    return () => {
      cancelled = true;
    };
  }, [refreshBookings]);

  const activeHotel = datasets.find((d) => d.id === activeHotelId) ?? datasets[0];
  const fallbackHotelId = activeHotel?.id ?? 'danang_beach_resort';
  const activeTab = location.pathname.startsWith('/my-bookings') ? 'my_bookings' : 'book';

  const destinationOptions = Array.from(
    datasets.reduce((acc, ds) => {
      acc.set(ds.location, (acc.get(ds.location) ?? 0) + 1);
      return acc;
    }, new Map<string, number>()),
  ).map(([locationName, count]) => ({ location: locationName, count }));

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1C1714]">
      <LuxuryMegaNav
        user={user}
        activeHotel={activeHotel}
        destinationOptions={destinationOptions}
        selectedRoomType={selectedRoomType}
        myBookingsCount={myBookings.length}
        activeTab={activeTab}
        onLogout={onLogout}
        onGoHome={() => navigate('/')}
        onBookNow={() => navigate(`/hotels/${fallbackHotelId}/book?room=${selectedRoomType}`)}
        onSelectMyBookings={() => navigate('/my-bookings')}
        onSelectRoomType={(rt) => {
          setSelectedRoomType(rt);
          navigate(`/hotels/${fallbackHotelId}/rooms/${rt}`);
        }}
        onApplyOfferPreset={(preset) => {
          if (preset === 'direct_0fee') {
            setSelectedChannelId('web_direct');
          } else if (preset === 'holiday_30_4') {
            handleUpdateSearch({ checkIn: '2026-04-30', checkOut: '2026-05-02' });
          } else if (preset === 'weekday_deal') {
            handleUpdateSearch({ checkIn: '2026-04-15', checkOut: '2026-04-16' });
          } else if (preset === 'business_corp') {
            handleUpdateSearch({ isBusinessTrip: true });
            setSelectedChannelId('corporate_portal');
          }
          navigate(`/hotels/${fallbackHotelId}/book?room=${selectedRoomType}`);
        }}
        onSelectDestination={(city) => {
          handleUpdateSearch({
            destinationQuery: city,
            appliedDestination: city,
          });
          navigate('/');
        }}
      />

      <main>
        <Routes>
          <Route
            path="/"
            element={
              <CustomerHomePage
                datasets={datasets}
                loadingDatasets={loadingDatasets}
                search={search}
                onUpdateSearch={handleUpdateSearch}
                onSelectRoomType={setSelectedRoomType}
              />
            }
          />
          <Route
            path="/hotels/:hotelId/rooms/:roomType"
            element={
              <RoomDetailPage
                selectedChannelId={selectedChannelId}
                search={search}
                onActiveHotelChange={setActiveHotelId}
                onSelectRoomType={setSelectedRoomType}
              />
            }
          />
          <Route
            path="/hotels/:hotelId/book"
            element={
              <BookingCheckoutPage
                user={user}
                selectedChannelId={selectedChannelId}
                onSelectChannelId={setSelectedChannelId}
                search={search}
                onUpdateSearch={handleUpdateSearch}
                onActiveHotelChange={setActiveHotelId}
                onSelectRoomType={setSelectedRoomType}
                onBookingCreated={(created) => setMyBookings((prev) => [created, ...prev])}
              />
            }
          />
          <Route
            path="/my-bookings"
            element={
              <MyBookingsPage
                bookings={myBookings}
                datasets={datasets}
                loading={loadingBookings}
                onRefreshBookings={refreshBookings}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="mt-16 border-t border-[#E7DFD5] bg-white py-8 text-center text-xs text-[#7D6D61]">
        StayYield Luxury Hotels &amp; Resorts · Hệ thống định giá phòng động EMSR-b / Quy hoạch động
        (VNĐ)
      </footer>

      <CustomerChatWidget activeHotelId={activeHotel?.id} search={search} />
    </div>
  );
}
