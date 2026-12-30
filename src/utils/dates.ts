import { INDONESIAN_MONTHS, MAX_REPORT_YEAR, MIN_REPORT_YEAR } from '../constants/office';
import type { WorkItem } from '../types/models';

export function getTodayISO(): string {
  const now = new Date();
  const y = Math.min(Math.max(now.getFullYear(), MIN_REPORT_YEAR), MAX_REPORT_YEAR);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentYearMonth(): { year: number; month: number } {
  const now = new Date();
  return {
    year: Math.min(Math.max(now.getFullYear(), MIN_REPORT_YEAR), MAX_REPORT_YEAR),
    month: now.getMonth() + 1,
  };
}

export function parseDateParts(isoDate: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    const fallback = getCurrentYearMonth();
    return { year: fallback.year, month: fallback.month, day: 1 };
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

export function formatDateID(isoDate: string): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const month = INDONESIAN_MONTHS[monthIdx]?.short ?? String(monthIdx + 1);
  return `${day} ${month} ${year}`;
}

export function formatDateLongID(isoDate: string): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const month = INDONESIAN_MONTHS[monthIdx]?.label ?? String(monthIdx + 1);
  return `${day} ${month} ${year}`;
}

export function getMonthLabel(month: number): string {
  return INDONESIAN_MONTHS.find((m) => m.value === month)?.label ?? String(month);
}

/**
 * Returns Monday..Sunday inclusive range (YYYY-MM-DD) for the week containing `isoDate`.
 */
export function getWeekBounds(isoDate: string): { start: string; end: string } {
  const { year, month, day } = parseDateParts(isoDate);
  const date = new Date(year, month - 1, day);
  const dayOfWeek = date.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(date);
  monday.setDate(date.getDate() + diffToMonday);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const toISO = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  return { start: toISO(monday), end: toISO(sunday) };
}

export function shiftDateDays(isoDate: string, deltaDays: number): string {
  const { year, month, day } = parseDateParts(isoDate);
  const d = new Date(year, month - 1, day);
  d.setDate(d.getDate() + deltaDays);
  const clampedYear = Math.min(Math.max(d.getFullYear(), MIN_REPORT_YEAR), MAX_REPORT_YEAR);
  return `${clampedYear}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getDaysInRange(startISO: string, endISO: string): string[] {
  const result: string[] = [];
  const s = parseDateParts(startISO);
  const e = parseDateParts(endISO);
  const cur = new Date(s.year, s.month - 1, s.day);
  const end = new Date(e.year, e.month - 1, e.day);
  let guard = 0;
  while (cur <= end && guard < 31) {
    result.push(
      `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`,
    );
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return result;
}

export function filterByPeriod(
  items: WorkItem[],
  year: number | 'ALL',
  month: number | 'ALL',
): WorkItem[] {
  return items.filter((item) => {
    if (year !== 'ALL' && item.reportYear !== year) return false;
    if (month !== 'ALL' && item.reportMonth !== month) return false;
    return true;
  });
}
