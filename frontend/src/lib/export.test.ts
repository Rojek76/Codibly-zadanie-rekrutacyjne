import type { Reservation } from '../api/types';
import { toCsv, toIcs } from './export';

const reservation: Reservation = {
  id: 7,
  chargerId: 1,
  chargerCode: 'LDN-01',
  chargerName: "King's Cross Hub",
  chargerLocation: 'Goods Way, London N1C 4UR',
  startTime: '2026-12-01T10:00:00Z',
  endTime: '2026-12-01T12:30:00Z',
  durationHours: 2,
  status: 'ACTIVE',
  createdAt: '2026-11-30T09:00:00Z',
};

describe('toIcs', () => {
  const ics = toIcs([reservation], new Date('2026-11-30T12:00:00Z'));

  it('creates a valid calendar with CRLF line endings', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.split('\r\n').every((line) => !line.includes('\n'))).toBe(true);
  });

  it('writes times in UTC basic format', () => {
    expect(ics).toContain('DTSTART:20261201T100000Z');
    expect(ics).toContain('DTEND:20261201T123000Z');
    expect(ics).toContain('UID:reservation-7@greencharge');
  });

  it('escapes commas in text', () => {
    expect(ics).toContain('LOCATION:Goods Way\\, London N1C 4UR');
  });
});

describe('toCsv', () => {
  it('has a header and quotes fields with commas', () => {
    const lines = toCsv([reservation]).trim().split('\r\n');

    expect(lines[0]).toBe('id,charger_code,charger_name,location,start_utc,end_utc,duration_hours,status');
    expect(lines[1]).toBe(
      `7,LDN-01,King's Cross Hub,"Goods Way, London N1C 4UR",2026-12-01T10:00:00Z,2026-12-01T12:30:00Z,2,ACTIVE`,
    );
  });

  it('doubles quotes inside values', () => {
    const csv = toCsv([{ ...reservation, chargerName: 'The "Fast" one' }]);
    expect(csv).toContain('"The ""Fast"" one"');
  });
});
