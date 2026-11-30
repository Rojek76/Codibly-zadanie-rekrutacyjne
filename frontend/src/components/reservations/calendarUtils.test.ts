import type { BookedSlot } from '../../api/types';
import { isHourTaken, segmentsForWeek } from './calendarUtils';

// local times on purpose - the calendar works in the user's time zone
const weekStart = new Date(2026, 10, 30); // Monday 30 Nov 2026, 00:00 local

function slot(start: Date, end: Date, mine = false): BookedSlot {
  return { chargerId: 1, startTime: start.toISOString(), endTime: end.toISOString(), mine, reservationId: null };
}

describe('segmentsForWeek', () => {
  it('places a booking on its day and hours', () => {
    const segments = segmentsForWeek([slot(new Date(2026, 11, 1, 10, 30), new Date(2026, 11, 1, 12, 30))], weekStart);

    expect(segments).toHaveLength(1);
    expect(segments[0]).toMatchObject({ dayIndex: 1, startHour: 10.5, endHour: 12.5 });
  });

  it('splits a booking that crosses midnight', () => {
    const segments = segmentsForWeek([slot(new Date(2026, 11, 2, 22), new Date(2026, 11, 3, 1))], weekStart);

    expect(segments).toEqual([
      expect.objectContaining({ dayIndex: 2, startHour: 22, endHour: 24 }),
      expect.objectContaining({ dayIndex: 3, startHour: 0, endHour: 1 }),
    ]);
  });

  it('ignores bookings outside the week', () => {
    const segments = segmentsForWeek([slot(new Date(2026, 11, 8, 10), new Date(2026, 11, 8, 11))], weekStart);
    expect(segments).toEqual([]);
  });
});

describe('isHourTaken', () => {
  const segments = segmentsForWeek([slot(new Date(2026, 11, 1, 10, 30), new Date(2026, 11, 1, 12))], weekStart);

  it('treats an hour as taken when a booking covers any part of it', () => {
    expect(isHourTaken(segments, 1, 10)).toBe(true); // 10:30-11:00 is booked
    expect(isHourTaken(segments, 1, 11)).toBe(true);
  });

  it('leaves neighbouring hours and other days free', () => {
    expect(isHourTaken(segments, 1, 9)).toBe(false);
    expect(isHourTaken(segments, 1, 12)).toBe(false); // the booking ends exactly at 12:00
    expect(isHourTaken(segments, 2, 10)).toBe(false);
  });
});
