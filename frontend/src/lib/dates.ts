// Helpers for working with dates in the user's local time zone (what <input type="date"> uses).

const HALF_HOUR = 30 * 60 * 1000;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Date -> "YYYY-MM-DD" in local time */
export function toDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Date -> "HH:mm" in local time */
export function toTimeInput(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "YYYY-MM-DD" + "HH:mm" (local) -> Date */
export function fromLocal(date: string, time: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

/** "00:00", "00:30", ... "23:30" */
export const HALF_HOUR_TIMES: string[] = Array.from({ length: 48 }, (_, i) => `${pad(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`);

/** The first full or half hour after now. */
export function nextHalfHour(now: Date = new Date()): Date {
  return new Date(Math.floor(now.getTime() / HALF_HOUR) * HALF_HOUR + HALF_HOUR);
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

/** Local midnight of the Monday of the week containing the date. */
export function startOfWeek(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - daysSinceMonday);
  return result;
}

export function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}
