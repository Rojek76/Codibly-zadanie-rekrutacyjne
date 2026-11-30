import type { BookedSlot } from '../../api/types';
import { addDays } from '../../lib/dates';

/** Part of a booking that falls on one day of the week (bookings can cross midnight). */
export interface DaySegment {
  slot: BookedSlot;
  dayIndex: number; // 0 = Monday
  startHour: number; // hours since local midnight, e.g. 10.5 = 10:30
  endHour: number;
}

/** Splits bookings into per-day segments for a week starting at local midnight {@code weekStart}. */
export function segmentsForWeek(slots: BookedSlot[], weekStart: Date): DaySegment[] {
  const segments: DaySegment[] = [];
  for (let day = 0; day < 7; day++) {
    const dayStart = addDays(weekStart, day);
    const dayEnd = addDays(weekStart, day + 1);
    for (const slot of slots) {
      const start = new Date(slot.startTime);
      const end = new Date(slot.endTime);
      if (start >= dayEnd || end <= dayStart) continue;
      const segStart = start < dayStart ? dayStart : start;
      const segEnd = end > dayEnd ? dayEnd : end;
      segments.push({
        slot,
        dayIndex: day,
        startHour: hoursSince(dayStart, segStart),
        endHour: hoursSince(dayStart, segEnd),
      });
    }
  }
  return segments;
}

function hoursSince(dayStart: Date, time: Date): number {
  // wall-clock hours, so blocks stay on the right row on DST change days too
  if (time.getDate() !== dayStart.getDate()) return 24;
  return time.getHours() + time.getMinutes() / 60;
}

/** Whether any booking covers part of the hour [hour, hour + 1) on that day. */
export function isHourTaken(segments: DaySegment[], dayIndex: number, hour: number): boolean {
  return segments.some((s) => s.dayIndex === dayIndex && s.startHour < hour + 1 && s.endHour > hour);
}
