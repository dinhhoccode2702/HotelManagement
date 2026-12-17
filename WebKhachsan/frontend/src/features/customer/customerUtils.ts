import type { RoomTypeId } from '../../shared/types/rms';

export interface CustomerSearchCriteria {
  destinationQuery: string;
  appliedDestination: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  rooms: number;
  isBusinessTrip: boolean;
}

export const DATE_PRESETS = [
  { label: 'Lễ 30/4 – 1/5 (1 đêm)', checkIn: '2026-04-30', checkOut: '2026-05-01' },
  { label: 'Nghỉ lễ 30/4 – 2/5 (2 đêm)', checkIn: '2026-04-30', checkOut: '2026-05-02' },
  { label: 'Cuối tuần 24/4 – 26/4 (2 đêm)', checkIn: '2026-04-24', checkOut: '2026-04-26' },
  { label: 'Ngày thường 15/4 – 16/4 (1 đêm)', checkIn: '2026-04-15', checkOut: '2026-04-16' },
];

export const VALID_ROOM_TYPES: RoomTypeId[] = ['superior', 'deluxe', 'suite'];

export function parseRoomType(value?: string | null): RoomTypeId {
  if (value === 'deluxe' || value === 'suite' || value === 'superior') {
    return value;
  }
  return 'superior';
}

export function normalizeVi(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function formatDateVi(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function addDaysIso(iso: string, days: number): string {
  const dt = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '2026-05-01';
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calcNights(ci: string, co: string): number {
  const d1 = new Date(`${ci}T00:00:00`).getTime();
  const d2 = new Date(`${co}T00:00:00`).getTime();
  if (Number.isNaN(d1) || Number.isNaN(d2) || d2 <= d1) return 1;
  return Math.min(14, Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24))));
}
