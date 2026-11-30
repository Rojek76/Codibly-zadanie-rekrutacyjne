import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '../../test/utils';
import { day } from '../../test/fixtures';
import { DayCards } from './DayCards';

describe('DayCards', () => {
  it('shows clean share for each day and marks the cleanest one', () => {
    renderWithProviders(<DayCards days={[day('2026-11-30', 61.2), day('2026-12-01', 78.4), day('2026-12-02', 70)]} />);

    const tomorrow = screen.getByRole('article', { name: /^tomorrow/i });
    expect(within(tomorrow).getByText('78.4%', { selector: 'strong' })).toBeInTheDocument();
    expect(within(tomorrow).getByText(/cleanest day/i)).toBeInTheDocument();

    const today = screen.getByRole('article', { name: /^today/i });
    expect(within(today).getByText('61.2%', { selector: 'strong' })).toBeInTheDocument();
    expect(within(today).queryByText(/cleanest day/i)).not.toBeInTheDocument();
  });

  it('warns when a day has only part of the data', () => {
    renderWithProviders(
      <DayCards
        days={[
          day('2026-11-30', 60),
          day('2026-12-01', 70),
          day('2026-12-02', 65, { slotCount: 24, complete: false }),
        ]}
      />,
    );

    expect(screen.getByText('Partial data: 24/48 half-hours')).toBeInTheDocument();
  });

  it('handles a day with no forecast at all', () => {
    renderWithProviders(<DayCards days={[day('2026-11-30', 60), day('2026-12-01', 70), day('2026-12-02', null)]} />);

    const last = screen.getByRole('article', { name: /day after tomorrow/i });
    expect(within(last).getByText(/no forecast for this day yet/i)).toBeInTheDocument();
  });
});
