import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { day } from '../../test/fixtures';
import { jsonResponse, mockFetch, renderWithProviders } from '../../test/utils';
import { BestWindowCard } from './BestWindowCard';

const WINDOW = {
  start: '2026-12-01T23:00:00Z',
  end: '2026-12-02T01:00:00Z',
  durationHours: 2,
  cleanEnergyShare: 87.5,
  searchedFrom: '2026-12-01T00:00:00Z',
  searchedTo: '2026-12-03T00:00:00Z',
};

describe('BestWindowCard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks the API for the selected number of hours and shows the result', async () => {
    const fetchMock = mockFetch(() => jsonResponse(WINDOW));
    const user = userEvent.setup();
    renderWithProviders(
      <BestWindowCard days={[day('2026-11-30', 60), day('2026-12-01', 70), day('2026-12-02', 80)]} />,
    );

    // nothing is fetched until the user asks
    expect(fetchMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: '2 h' }));
    await user.click(screen.getByRole('button', { name: /find the cleanest time/i }));

    expect(await screen.findByText('87.5%')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/api/energy/best-window?hours=2'), expect.anything());
    expect(screen.getByText('Start')).toBeInTheDocument();
    expect(screen.getByText('End')).toBeInTheDocument();
    expect(screen.getByText('2 h', { selector: 'dd' })).toBeInTheDocument();
    // 87.5 vs the average of tomorrow and the day after (75)
    expect(screen.getByText(/12\.5 percentage points above/)).toBeInTheDocument();
  });

  it('marks the selected duration', async () => {
    const user = userEvent.setup();
    renderWithProviders(<BestWindowCard />);

    expect(screen.getByRole('button', { name: '3 h' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: '5 h' }));
    expect(screen.getByRole('button', { name: '5 h' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '3 h' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('shows the message from the API when there is not enough forecast data', async () => {
    mockFetch(() =>
      jsonResponse(
        { title: 'Not enough forecast data', status: 422, detail: 'The forecast does not contain 6 consecutive hour(s)' },
        422,
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<BestWindowCard />);

    await user.click(screen.getByRole('button', { name: '6 h' }));
    await user.click(screen.getByRole('button', { name: /find the cleanest time/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('The forecast does not contain 6 consecutive hour(s)');
  });
});
