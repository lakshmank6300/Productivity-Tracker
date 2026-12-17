export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function addDays(iso: string, days: number): string {
  const dt = parseISODate(iso);
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

export function addMonths(iso: string, months: number): string {
  const dt = parseISODate(iso);
  dt.setMonth(dt.getMonth() + months);
  return toISODate(dt);
}

export function diffDays(fromIso: string, toIso: string): number {
  const a = parseISODate(fromIso);
  const b = parseISODate(toIso);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

/**
 * Returns the Monday (start) of the week containing `iso`.
 */
export function getWeekStartISO(iso: string): string {
  const dt = parseISODate(iso);
  const day = dt.getDay(); // 0 Sun .. 6 Sat
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return toISODate(dt);
}

export function getWeekDays(iso: string): string[] {
  const start = getWeekStartISO(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getMonthDays(monthPrefixOrIso: string): string[] {
  const dt = parseISODate(
    monthPrefixOrIso.length === 7 ? `${monthPrefixOrIso}-01` : monthPrefixOrIso
  );
  const year = dt.getFullYear();
  const month = dt.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) =>
    toISODate(new Date(year, month, i + 1))
  );
}

export function formatWeekdayLong(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-US', { weekday: 'long' });
}

export function formatWeekdayShort(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatMonthDay(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatFullDayHeader(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortListDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthYear(iso: string): string {
  const normalized = iso.length === 7 ? `${iso}-01` : iso;
  return parseISODate(normalized).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function formatWeekRange(iso: string): string {
  const days = getWeekDays(iso);
  const first = parseISODate(days[0]);
  const last = parseISODate(days[6]);
  const firstStr = first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const lastStr =
    first.getMonth() === last.getMonth()
      ? String(last.getDate())
      : last.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${firstStr} – ${lastStr}`;
}

export function formatTime12h(time24: string): string {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr || 0);
  if (Number.isNaN(h)) return time24;
  const period = h >= 12 ? 'pm' : 'am';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatCurrency(amount: number, symbol: '₹' | '$' = '₹'): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

/**
 * Returns a 42-cell (6x7) Monday-to-Sunday calendar grid for the month of `iso`.
 */
export function getMonthGrid(iso: string): { date: string; inCurrentMonth: boolean }[] {
  const dt = parseISODate(iso.length === 7 ? `${iso}-01` : iso);
  const year = dt.getFullYear();
  const month = dt.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startDay = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const offset = startDay === 0 ? 6 : startDay - 1; // Monday=0
  const gridStart = new Date(year, month, 1 - offset);

  return Array.from({ length: 42 }, (_, i) => {
    const cellDate = new Date(gridStart);
    cellDate.setDate(gridStart.getDate() + i);
    return {
      date: toISODate(cellDate),
      inCurrentMonth: cellDate.getMonth() === month,
    };
  });
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}
