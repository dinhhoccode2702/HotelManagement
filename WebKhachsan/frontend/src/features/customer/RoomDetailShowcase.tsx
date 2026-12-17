import { ArrowRight, Check, Feather, LayoutGrid, Monitor } from 'lucide-react';
import type { PublicHotelOfferResponse, RoomTypeId } from '../../shared/types/rms';
import { formatVndLabel } from '../../shared/utils/format';
import { getHotelRooms, getRoomSpec, type RoomHighlight } from './roomCatalog';

interface RoomDetailShowcaseProps {
  offersData: PublicHotelOfferResponse;
  roomType: RoomTypeId;
  selectedChannelId: string;
  onSelectRoomType: (rt: RoomTypeId) => void;
  onBookRoomClick: () => void;
  onGoHome?: () => void;
}

function HighlightIcon({ kind }: { kind: RoomHighlight['icon'] }) {
  if (kind === 'view') return <Feather className="h-4 w-4 text-[#6A1D1D]" />;
  if (kind === 'craft') return <LayoutGrid className="h-4 w-4 text-[#6A1D1D]" />;
  return <Monitor className="h-4 w-4 text-[#6A1D1D]" />;
}

export function RoomDetailShowcase({
  offersData,
  roomType,
  selectedChannelId,
  onSelectRoomType,
  onBookRoomClick,
  onGoHome,
}: RoomDetailShowcaseProps) {
  const rooms = getHotelRooms(offersData.dataset_id);
  const currentRoom = getRoomSpec(offersData.dataset_id, roomType);
  const otherRooms = rooms.filter((r) => r.id !== currentRoom.id);

  // Determine live price: selected channel if open, else lowest open channel
  const selectedOffer = offersData.offers.find(
    (o) => o.channel_id === selectedChannelId && o.is_open,
  );
  const lowestOpenOffer = offersData.offers
    .filter((o) => o.is_open)
    .sort((a, b) => a.retail_price - b.retail_price)[0];
  const displayPrice =
    selectedOffer?.retail_price ?? lowestOpenOffer?.retail_price ?? 0;

  return (
    <div className="space-y-10">
      {/* SECTION A: Breadcrumb + Serif Title + Asymmetric Gallery (Screenshot 1) */}
      <section className="rounded-2xl border border-[#E7DFD5] bg-white p-6 shadow-xs sm:p-8">
        <div className="text-xs text-[#7D6D61]">
          <button
            type="button"
            onClick={onGoHome}
            className="hover:text-[#6A1D1D] hover:underline"
          >
            Trang Chủ
          </button>
          <span className="mx-1.5">/</span>
          <button
            type="button"
            onClick={onGoHome}
            className="text-[#6A1D1D] underline hover:opacity-80"
          >
            {offersData.hotel_name}
          </button>
          <span className="mx-1.5">/</span>
          <span>Phòng &amp; Suite</span>
          <span className="mx-1.5">/</span>
          <span className="font-medium text-[#1C1714]">{currentRoom.title}</span>
        </div>

        <div className="mt-3">
          <h2 className="font-display text-3xl font-medium text-[#1C1714] sm:text-5xl">
            {currentRoom.title}
          </h2>
          <p className="mt-1.5 font-display text-lg italic text-[#5E5248]">
            {currentRoom.subtitle}
          </p>
        </div>

        {/* Gallery Grid (1 big left + 2 stacked right) */}
        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="overflow-hidden rounded-xl bg-[#EFE6D8] md:col-span-7">
            <img
              src={currentRoom.primaryImage}
              alt={currentRoom.title}
              className="h-72 w-full object-cover transition-transform duration-500 hover:scale-[1.02] sm:h-[380px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 md:col-span-5 md:grid-cols-1">
            <div className="overflow-hidden rounded-xl bg-[#EFE6D8]">
              <img
                src={currentRoom.galleryImages[1] ?? currentRoom.primaryImage}
                alt={`${currentRoom.title} — Góc nhìn 2`}
                className="h-36 w-full object-cover sm:h-[184px]"
              />
            </div>
            <div className="relative overflow-hidden rounded-xl bg-[#EFE6D8]">
              <img
                src={currentRoom.galleryImages[2] ?? currentRoom.primaryImage}
                alt={`${currentRoom.title} — Góc nhìn 3`}
                className="h-36 w-full object-cover sm:h-[184px]"
              />
              <span className="absolute right-3 bottom-3 rounded bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#1C1714] shadow-xs">
                {offersData.location}
              </span>
            </div>
          </div>
        </div>

        {/* SECTION B: CHI TIẾT PHÒNG + 3 Highlight Boxes + Sticky Burgundy Price Card (Screenshots 2 & 3) */}
        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left 8 cols */}
          <div className="space-y-8 lg:col-span-8">
            <div>
              <div className="text-[11px] font-bold tracking-[0.18em] text-[#6A1D1D] uppercase">
                Chi tiết phòng
              </div>
              <p className="mt-3 font-display text-2xl leading-snug text-[#1C1714]">
                {currentRoom.description}
              </p>

              {/* 3 Highlight Cards */}
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {currentRoom.highlights.map((hl) => (
                  <div
                    key={hl.title}
                    className="rounded-xl border-t-2 border-[#6A1D1D] bg-[#F7F2EA] p-4"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-2xs">
                      <HighlightIcon kind={hl.icon} />
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-[#1C1714]">{hl.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5E5248]">{hl.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Tiện nghi trong phòng. (2x2 Grid matching Screenshot 3) */}
            <div>
              <h3 className="font-display text-3xl font-medium text-[#1C1714]">
                Tiện nghi trong phòng.
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(
                  [
                    { title: 'Tiện nghi & nội thất', items: currentRoom.amenities.furniture },
                    { title: 'Đồ uống', items: currentRoom.amenities.drinks },
                    { title: 'Phòng tắm', items: currentRoom.amenities.bathroom },
                    { title: 'Tiện ích trong phòng', items: currentRoom.amenities.tech },
                  ] as const
                ).map((group) => (
                  <div
                    key={group.title}
                    className="rounded-xl border border-[#EAE0D3] bg-white p-5"
                  >
                    <div className="border-b border-[#F1EAE0] pb-2.5 font-display text-lg font-medium text-[#1C1714]">
                      {group.title}
                    </div>
                    <ul className="mt-3 space-y-2">
                      {group.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs text-[#4B4138]"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6A1D1D]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 4 cols: Burgundy Price Box (Screenshots 2 & 3) */}
          <aside className="overflow-hidden rounded-xl border border-[#E7DFD5] bg-white shadow-md lg:sticky lg:top-28 lg:col-span-4">
            <div className="bg-[#6A1D1D] px-6 py-5 text-white">
              <div className="text-[10px] font-bold tracking-[0.2em] text-white/80 uppercase">
                Giá từ
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-semibold tracking-wide">
                  {displayPrice > 0
                    ? formatVndLabel(displayPrice, offersData.currency)
                    : 'Liên hệ'}
                </span>
                {displayPrice > 0 && (
                  <span className="text-xs text-white/85">/ đêm</span>
                )}
              </div>
            </div>

            <div className="divide-y divide-[#F1EAE0] px-6 py-2 text-xs">
              <div className="flex items-center justify-between py-3">
                <span className="text-[#7D6D61]">Sức chứa</span>
                <span className="font-semibold text-[#1C1714]">{currentRoom.capacity}</span>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <span className="shrink-0 text-[#7D6D61]">Giường</span>
                <span className="text-right font-semibold text-[#1C1714]">
                  {currentRoom.bed}
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-[#7D6D61]">Diện tích</span>
                <span className="font-semibold text-[#1C1714]">{currentRoom.area}</span>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <span className="shrink-0 text-[#7D6D61]">Hướng phòng</span>
                <span className="text-right font-semibold text-[#1C1714]">
                  {currentRoom.view}
                </span>
              </div>
            </div>

            <div className="px-6 pb-6 pt-3">
              <button
                type="button"
                onClick={onBookRoomClick}
                className="w-full rounded bg-[#6A1D1D] py-3 text-xs font-bold tracking-[0.18em] text-white uppercase transition-colors hover:bg-[#521515]"
              >
                ĐẶT NGAY
              </button>
              <p className="mt-3 text-center text-[11px] text-[#7D6D61]">
                Đảm bảo giá tốt nhất khi đặt trực tiếp trên Website riêng.
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* SECTION C: CÁC HẠNG PHÒNG KHÁC / Phòng khác. (Screenshot 4) */}
      <section className="rounded-2xl border border-[#E7DFD5] bg-[#F7F2EA] p-6 sm:p-8">
        <div className="text-[11px] font-bold tracking-[0.18em] text-[#6A1D1D] uppercase">
          Các hạng phòng khác tại {offersData.hotel_name}
        </div>
        <h3 className="font-display mt-1 text-3xl font-medium text-[#1C1714]">
          Phòng khác.
        </h3>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {otherRooms.map((rm) => (
            <div
              key={rm.id}
              className="flex flex-col overflow-hidden rounded-xl border border-[#E7DFD5] bg-white shadow-xs transition-shadow hover:shadow-md"
            >
              <div className="h-52 overflow-hidden bg-[#EFE6D8]">
                <img
                  src={rm.primaryImage}
                  alt={rm.title}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h4 className="font-display text-2xl font-medium text-[#1C1714]">
                    {rm.title}
                  </h4>
                  <div className="mt-1 font-mono text-xs font-bold text-[#6A1D1D]">
                    {rm.area.toUpperCase()}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {rm.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#EAE0D3] bg-[#FAF7F2] px-3 py-0.5 text-[11px] font-medium text-[#5E5248]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#5E5248]">
                    {rm.shortExcerpt}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRoomType(rm.id)}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-[#6A1D1D] uppercase hover:underline"
                >
                  Chi tiết
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
