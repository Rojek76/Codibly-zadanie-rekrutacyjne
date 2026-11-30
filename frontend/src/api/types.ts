// Shapes returned by the backend API (see backend/.../dto)

export interface DailyMix {
  date: string; // yyyy-MM-dd, UK local day
  fuels: Record<string, number>; // fuel -> average share in %
  cleanEnergyShare: number | null; // null when there's no data for the day
  slotCount: number;
  expectedSlotCount: number;
  complete: boolean;
}

export interface ChargingWindow {
  start: string; // ISO instant
  end: string;
  durationHours: number;
  cleanEnergyShare: number;
  searchedFrom: string;
  searchedTo: string;
}

export interface Charger {
  id: number;
  code: string;
  name: string;
  location: string;
  powerKw: number;
  connectorType: string;
}

export interface Reservation {
  id: number;
  chargerId: number;
  chargerCode: string;
  chargerName: string;
  chargerLocation: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  status: 'ACTIVE' | 'CANCELLED';
  createdAt: string;
}

export interface BookedSlot {
  chargerId: number;
  startTime: string;
  endTime: string;
  mine: boolean;
  reservationId: number | null;
}

export interface CreateReservation {
  chargerId: number;
  startTime: string;
  durationHours: number;
}

/** RFC 9457 problem detail returned by the API on errors. */
export interface ProblemDetail {
  title?: string;
  status?: number;
  detail?: string;
}
