import { useQuery } from '@tanstack/react-query';
import { apiFetch } from './client';
import type { ChargingWindow, DailyMix } from './types';

// forecast data changes every 30 minutes, no need to refetch more often
const FIVE_MINUTES = 5 * 60 * 1000;

export function useEnergyMix() {
  return useQuery({
    queryKey: ['energy-mix'],
    queryFn: () => apiFetch<DailyMix[]>('/api/energy/mix'),
    staleTime: FIVE_MINUTES,
  });
}

/** Runs only once the user has picked a duration (hours !== null). */
export function useBestWindow(hours: number | null) {
  return useQuery({
    queryKey: ['best-window', hours],
    queryFn: () => apiFetch<ChargingWindow>(`/api/energy/best-window?hours=${hours}`),
    enabled: hours !== null,
    staleTime: FIVE_MINUTES,
  });
}
