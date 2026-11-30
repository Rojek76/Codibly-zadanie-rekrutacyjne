import type { MessageKey } from '../../i18n/messages';

export interface FuelInfo {
  labelKey: MessageKey | null;
  color: string;
  clean: boolean;
}

// Order matters: clean sources first, so in the stacked chart the green part is one block on the left.
export const FUELS: Record<string, FuelInfo> = {
  wind: { labelKey: 'fuel.wind', color: '#2fa36b', clean: true },
  solar: { labelKey: 'fuel.solar', color: '#f2b705', clean: true },
  hydro: { labelKey: 'fuel.hydro', color: '#2b7bb9', clean: true },
  nuclear: { labelKey: 'fuel.nuclear', color: '#8a5cd0', clean: true },
  biomass: { labelKey: 'fuel.biomass', color: '#7c9a35', clean: true },
  gas: { labelKey: 'fuel.gas', color: '#e0793a', clean: false },
  coal: { labelKey: 'fuel.coal', color: '#5a5f63', clean: false },
  imports: { labelKey: 'fuel.imports', color: '#9aa5b1', clean: false },
  other: { labelKey: 'fuel.other', color: '#c4b8a8', clean: false },
};

const FALLBACK: FuelInfo = { labelKey: null, color: '#b0b7bd', clean: false };

export function fuelInfo(fuel: string): FuelInfo {
  return FUELS[fuel] ?? FALLBACK;
}

/** Translated name of a fuel; fuels the app doesn't know yet are shown capitalised. */
export function fuelLabel(fuel: string, t: (key: MessageKey) => string): string {
  const key = fuelInfo(fuel).labelKey;
  return key ? t(key) : fuel.charAt(0).toUpperCase() + fuel.slice(1);
}

/** Known fuels in display order, then any unknown fuels the API might add. */
export function orderedFuels(present: Iterable<string>): string[] {
  const all = new Set(present);
  const known = Object.keys(FUELS).filter((f) => all.has(f));
  const unknown = [...all].filter((f) => !(f in FUELS)).sort();
  return [...known, ...unknown];
}
