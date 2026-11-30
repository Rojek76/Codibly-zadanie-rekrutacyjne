import { defaultDraft, draftFromParams } from './draft';

describe('defaultDraft', () => {
  it('starts at the next half hour', () => {
    const draft = defaultDraft(new Date(2026, 10, 30, 14, 10));
    expect(draft).toMatchObject({ date: '2026-11-30', time: '14:30', chargerId: null });
  });

  it('moves to the next day just before midnight', () => {
    expect(defaultDraft(new Date(2026, 10, 30, 23, 45))).toMatchObject({ date: '2026-12-01', time: '00:00' });
  });
});

describe('draftFromParams', () => {
  it('reads start and duration from the link of the best window', () => {
    const start = new Date(2026, 11, 1, 2, 30);
    const params = new URLSearchParams({ start: start.toISOString(), hours: '3' });

    expect(draftFromParams(params)).toEqual({ date: '2026-12-01', time: '02:30', hours: 3 });
  });

  it.each([
    [''],
    ['hours=3'],
    ['start=yesterday&hours=3'],
    ['start=2026-12-01T10:00:00Z&hours=9'],
    ['start=2026-12-01T10:00:00Z&hours=abc'],
  ])('ignores invalid params: %s', (query) => {
    expect(draftFromParams(new URLSearchParams(query))).toBeNull();
  });
});
