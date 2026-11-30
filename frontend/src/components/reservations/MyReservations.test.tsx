import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Reservation } from '../../api/types';
import { jsonResponse, mockFetch, renderWithProviders } from '../../test/utils';
import { MyReservations } from './MyReservations';

const NOW = new Date('2026-11-30T12:00:00Z');

function reservation(id: number, start: string, end: string): Reservation {
  return {
    id,
    chargerId: 1,
    chargerCode: 'LDN-01',
    chargerName: "King's Cross Hub",
    chargerLocation: 'London',
    startTime: start,
    endTime: end,
    durationHours: 2,
    status: 'ACTIVE',
    createdAt: '2026-11-29T10:00:00Z',
  };
}

describe('MyReservations', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('splits upcoming and past reservations', async () => {
    mockFetch(() =>
      jsonResponse([
        reservation(1, '2026-11-29T10:00:00Z', '2026-11-29T12:00:00Z'),
        reservation(2, '2026-12-01T10:00:00Z', '2026-12-01T12:00:00Z'),
      ]),
    );
    renderWithProviders(<MyReservations />);

    expect(await screen.findByText('Upcoming')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Cancel' })).toHaveLength(1); // past ones can't be cancelled
    expect(screen.getByText('Past (1)')).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    mockFetch(() => jsonResponse([]));
    renderWithProviders(<MyReservations />);

    expect(await screen.findByText("You don't have any reservations yet.")).toBeInTheDocument();
  });

  it('asks for confirmation before cancelling', async () => {
    let reservations = [reservation(2, '2026-12-01T10:00:00Z', '2026-12-01T12:00:00Z')];
    const fetchMock = mockFetch((_url, init) => {
      if (init?.method === 'DELETE') {
        reservations = [];
        return new Response(null, { status: 204 });
      }
      return jsonResponse(reservations);
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderWithProviders(<MyReservations />);

    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    // nothing is deleted until the user confirms
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false);
    const item = screen.getByRole('listitem');
    expect(within(item).getByText('Cancel this booking?')).toBeInTheDocument();

    await user.click(within(item).getByRole('button', { name: 'Yes, cancel' }));

    expect(await screen.findByText('Reservation cancelled.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/reservations\/2$/),
      expect.objectContaining({ method: 'DELETE' }),
    );
    expect(await screen.findByText("You don't have any reservations yet.")).toBeInTheDocument();
  });
});
