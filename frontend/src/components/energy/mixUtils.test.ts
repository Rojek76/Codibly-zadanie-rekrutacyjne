import { day } from '../../test/fixtures';
import { cleanestDate, topSources, weightedCleanShare } from './mixUtils';

describe('cleanestDate', () => {
  it('returns the day with the highest clean share', () => {
    expect(cleanestDate([day('2026-11-30', 60), day('2026-12-01', 75), day('2026-12-02', 70)])).toBe('2026-12-01');
  });

  it('ignores days without data', () => {
    expect(cleanestDate([day('2026-11-30', 40), day('2026-12-01', null)])).toBe('2026-11-30');
    expect(cleanestDate([day('2026-11-30', null)])).toBeNull();
  });
});

describe('topSources', () => {
  it('sorts sources from the biggest share', () => {
    const d = day('2026-11-30', 50, { fuels: { gas: 20, wind: 50, solar: 5, nuclear: 25 } });
    expect(topSources(d)).toEqual([
      ['wind', 50],
      ['nuclear', 25],
      ['gas', 20],
    ]);
  });
});

describe('weightedCleanShare', () => {
  it('weights days by how many slots they have', () => {
    // a full day at 80% and a quarter of a day at 40%
    const result = weightedCleanShare([day('2026-12-01', 80), day('2026-12-02', 40, { slotCount: 12 })]);
    expect(result).toBeCloseTo((80 * 48 + 40 * 12) / 60);
  });

  it('returns null when there is no data', () => {
    expect(weightedCleanShare([day('2026-12-01', null)])).toBeNull();
  });
});
