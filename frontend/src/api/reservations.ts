import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getUserId } from '../lib/userId';
import { apiFetch } from './client';
import type { BookedSlot, Charger, CreateReservation, Reservation } from './types';

function userHeaders(): HeadersInit {
  return { 'X-User-Id': getUserId() };
}

export function useChargers() {
  return useQuery({
    queryKey: ['chargers'],
    queryFn: () => apiFetch<Charger[]>('/api/chargers'),
    staleTime: Infinity, // chargers don't change while the app is open
  });
}

export function useMyReservations() {
  return useQuery({
    queryKey: ['reservations', 'mine'],
    queryFn: () => apiFetch<Reservation[]>('/api/reservations', { headers: userHeaders() }),
  });
}

export function useBookedSlots(from: Date, to: Date) {
  const params = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
  return useQuery({
    queryKey: ['reservations', 'calendar', from.toISOString(), to.toISOString()],
    queryFn: () => apiFetch<BookedSlot[]>(`/api/reservations/calendar?${params}`, { headers: userHeaders() }),
  });
}

export function useCreateReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateReservation) =>
      apiFetch<Reservation>('/api/reservations', { method: 'POST', body: JSON.stringify(body), headers: userHeaders() }),
    // both "my reservations" and the calendar change
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['reservations'] }),
  });
}

export function useCancelReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/api/reservations/${id}`, { method: 'DELETE', headers: userHeaders() }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['reservations'] }),
  });
}
