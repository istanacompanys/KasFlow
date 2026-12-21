const MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const MONTHS_FULL_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toLocalISOString(date: Date = new Date()): string {
  return `${toLocalDateString(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

export function getCurrentMonthYear(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function formatMonthYearLabel(monthYear: string): string {
  const [y, m] = monthYear.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return monthYear;
  return `${MONTHS_FULL_ID[m - 1]} ${y}`;
}

export function parseLocalDate(iso: string): Date {
  const datePart = iso.slice(0, 10);
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return new Date(iso);
  return new Date(y, m - 1, d);
}

export function formatDateShort(iso: string): string {
  const d = parseLocalDate(iso);
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateHeader(iso: string): string {
  const target = toLocalDateString(parseLocalDate(iso));
  const today = toLocalDateString();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = toLocalDateString(yesterdayDate);

  if (target === today) return 'Hari Ini';
  if (target === yesterday) return 'Kemarin';

  const d = parseLocalDate(iso);
  return `${DAYS_ID[d.getDay()]}, ${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatTime(iso: string): string {
  if (iso.includes('T') && iso.length >= 16) {
    return iso.slice(11, 16);
  }
  return '';
}

export function daysUntil(targetIso: string): number {
  const now = parseLocalDate(toLocalDateString());
  const target = parseLocalDate(targetIso);
  const diffMs = target.getTime() - now.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function addFrequencyToDate(
  isoDate: string,
  frequency: 'weekly' | 'monthly' | 'yearly'
): string {
  const d = parseLocalDate(isoDate);
  const originalDay = d.getDate();

  if (frequency === 'weekly') {
    d.setDate(originalDay + 7);
    return toLocalDateString(d);
  }

  if (frequency === 'monthly') {
    const targetYear = d.getFullYear() + Math.floor((d.getMonth() + 1) / 12);
    const targetMonth = (d.getMonth() + 1) % 12;
    const lastDayOfTarget = new Date(targetYear, targetMonth + 1, 0).getDate();
    return toLocalDateString(new Date(targetYear, targetMonth, Math.min(originalDay, lastDayOfTarget)));
  }

  // yearly
  const targetYear = d.getFullYear() + 1;
  const targetMonth = d.getMonth();
  const lastDayOfTarget = new Date(targetYear, targetMonth + 1, 0).getDate();
  return toLocalDateString(new Date(targetYear, targetMonth, Math.min(originalDay, lastDayOfTarget)));
}
