import type { DailyMix } from '../api/types';

export function day(date: string, clean: number | null, overrides: Partial<DailyMix> = {}): DailyMix {
  return {
    date,
    fuels: clean === null ? {} : { wind: clean, gas: 100 - clean },
    cleanEnergyShare: clean,
    slotCount: clean === null ? 0 : 48,
    expectedSlotCount: 48,
    complete: clean !== null,
    ...overrides,
  };
}
