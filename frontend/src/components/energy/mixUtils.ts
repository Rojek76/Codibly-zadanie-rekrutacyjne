import type { DailyMix } from '../../api/types';
import type { MessageKey } from '../../i18n/messages';

/** Names of the three days returned by the API, in order. */
export const DAY_NAMES: MessageKey[] = ['day.today', 'day.tomorrow', 'day.dayAfter'];

/** Date of the day with the highest clean energy share, or null if no day has data. */
export function cleanestDate(days: DailyMix[]): string | null {
  let best: DailyMix | null = null;
  for (const day of days) {
    if (day.cleanEnergyShare === null) continue;
    if (best === null || day.cleanEnergyShare > (best.cleanEnergyShare ?? -1)) {
      best = day;
    }
  }
  return best?.date ?? null;
}

/** The three biggest sources of the day, e.g. [["wind", 52.1], ["gas", 20.3], ...] */
export function topSources(day: DailyMix, count = 3): [string, number][] {
  return Object.entries(day.fuels)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count);
}

/** Average clean share over several days, weighted by how many half-hour slots each day has. */
export function weightedCleanShare(days: DailyMix[]): number | null {
  let sum = 0;
  let slots = 0;
  for (const day of days) {
    if (day.cleanEnergyShare === null || day.slotCount === 0) continue;
    sum += day.cleanEnergyShare * day.slotCount;
    slots += day.slotCount;
  }
  return slots === 0 ? null : sum / slots;
}
