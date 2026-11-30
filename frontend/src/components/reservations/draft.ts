import { HALF_HOUR_TIMES, nextHalfHour, toDateInput, toTimeInput } from '../../lib/dates';

/** What the user is filling in the reservation form. Lives in the page so the calendar can set it too. */
export interface Draft {
  chargerId: number | null;
  date: string; // YYYY-MM-DD, local
  time: string; // HH:mm, local, on a full or half hour
  hours: number;
}

export function defaultDraft(now: Date = new Date()): Draft {
  const start = nextHalfHour(now);
  return { chargerId: null, date: toDateInput(start), time: toTimeInput(start), hours: 2 };
}

/**
 * Draft from "?start=<ISO>&hours=<n>" (link from the best charging window), or null if the params
 * are missing or invalid.
 */
export function draftFromParams(params: URLSearchParams): Omit<Draft, 'chargerId'> | null {
  const start = params.get('start');
  const hours = Number(params.get('hours'));
  if (!start || !Number.isInteger(hours) || hours < 1 || hours > 6) return null;

  const date = new Date(start);
  if (Number.isNaN(date.getTime())) return null;
  const time = toTimeInput(date);
  if (!HALF_HOUR_TIMES.includes(time)) return null;

  return { date: toDateInput(date), time, hours };
}
