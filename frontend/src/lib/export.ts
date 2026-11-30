import type { Reservation } from '../api/types';

// ---------- iCalendar (RFC 5545) ----------

/** 2026-11-30T10:00:00Z -> 20261130T100000Z */
function icsDate(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Commas, semicolons, backslashes and new lines must be escaped in text values. */
function icsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

export function toIcs(reservations: Reservation[], now: Date = new Date()): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GreenCharge//Reservations//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];
  for (const r of reservations) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:reservation-${r.id}@greencharge`,
      `DTSTAMP:${icsDate(now.toISOString())}`,
      `DTSTART:${icsDate(r.startTime)}`,
      `DTEND:${icsDate(r.endTime)}`,
      `SUMMARY:${icsText(`EV charging - ${r.chargerName} (${r.chargerCode})`)}`,
      `LOCATION:${icsText(r.chargerLocation)}`,
      `DESCRIPTION:${icsText(`Reservation #${r.id}, ${r.durationHours} h`)}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n'; // the spec requires CRLF line endings
}

// ---------- CSV ----------

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(reservations: Reservation[]): string {
  const header = ['id', 'charger_code', 'charger_name', 'location', 'start_utc', 'end_utc', 'duration_hours', 'status'];
  const rows = reservations.map((r) => [
    r.id,
    r.chargerCode,
    r.chargerName,
    r.chargerLocation,
    r.startTime,
    r.endTime,
    r.durationHours,
    r.status,
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

// ---------- download ----------

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
