export interface FuelInfo {
  label: string;
  color: string;
  clean: boolean;
}

// Order matters: clean sources first, so in the stacked chart the green part is one block on the left.
export const FUELS: Record<string, FuelInfo> = {
  wind: { label: 'Wind', color: '#2fa36b', clean: true },
  solar: { label: 'Solar', color: '#f2b705', clean: true },
  hydro: { label: 'Hydro', color: '#2b7bb9', clean: true },
  nuclear: { label: 'Nuclear', color: '#8a5cd0', clean: true },
  biomass: { label: 'Biomass', color: '#7c9a35', clean: true },
  gas: { label: 'Gas', color: '#e0793a', clean: false },
  coal: { label: 'Coal', color: '#5a5f63', clean: false },
  imports: { label: 'Imports', color: '#9aa5b1', clean: false },
  other: { label: 'Other', color: '#c4b8a8', clean: false },
};

const FALLBACK: FuelInfo = { label: '', color: '#b0b7bd', clean: false };

export function fuelInfo(fuel: string): FuelInfo {
  return FUELS[fuel] ?? { ...FALLBACK, label: fuel.charAt(0).toUpperCase() + fuel.slice(1) };
}

/** Known fuels in display order, then any unknown fuels the API might add. */
export function orderedFuels(present: Iterable<string>): string[] {
  const all = new Set(present);
  const known = Object.keys(FUELS).filter((f) => all.has(f));
  const unknown = [...all].filter((f) => !(f in FUELS)).sort();
  return [...known, ...unknown];
}
