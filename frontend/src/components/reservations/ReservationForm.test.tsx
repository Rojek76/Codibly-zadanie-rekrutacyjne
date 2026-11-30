import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import type { Charger } from '../../api/types';
import { jsonResponse, mockFetch, renderWithProviders } from '../../test/utils';
import type { Draft } from './draft';
import { ReservationForm } from './ReservationForm';

const CHARGERS: Charger[] = [
  { id: 1, code: 'LDN-01', name: "King's Cross Hub", location: 'London', powerKw: 150, connectorType: 'CCS2' },
  { id: 2, code: 'MAN-01', name: 'Piccadilly Fast Charge', location: 'Manchester', powerKw: 50, connectorType: 'CCS2' },
];

// "now" for these tests: Mon 30 Nov 2026, 10:10 local time
const NOW = new Date(2026, 10, 30, 10, 10);

function Form({ initial }: { initial: Draft }) {
  const [draft, setDraft] = useState(initial);
  return <ReservationForm chargers={CHARGERS} draft={draft} onChange={setDraft} />;
}

function setup(initial: Partial<Draft> = {}) {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  renderWithProviders(<Form initial={{ chargerId: 1, date: '2026-12-01', time: '10:00', hours: 2, ...initial }} />);
  return user;
}

describe('ReservationForm', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('books the selected charger and time', async () => {
    const fetchMock = mockFetch((_, init) => {
      const body = JSON.parse(String(init?.body));
      return jsonResponse(
        {
          id: 5,
          chargerId: body.chargerId,
          chargerCode: 'MAN-01',
          chargerName: 'Piccadilly Fast Charge',
          chargerLocation: 'Manchester',
          startTime: body.startTime,
          endTime: new Date(new Date(body.startTime).getTime() + 3 * 3600_000).toISOString(),
          durationHours: 3,
          status: 'ACTIVE',
          createdAt: NOW.toISOString(),
        },
        201,
      );
    });
    const user = setup();

    await user.click(screen.getByLabelText(/piccadilly fast charge/i));
    await user.click(screen.getByRole('button', { name: '3 h' }));
    expect(screen.getByText(/10:00 – 13:00/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Book charger' }));

    expect(await screen.findByText(/booked! piccadilly fast charge \(MAN-01\)/i)).toBeInTheDocument();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/reservations$/);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({
      chargerId: 2,
      startTime: new Date(2026, 11, 1, 10, 0).toISOString(),
      durationHours: 3,
    });
    expect((init?.headers as Record<string, string>)['X-User-Id']).toMatch(/^[A-Za-z0-9-]{8,64}$/);
  });

  it('explains when the charger is already taken', async () => {
    mockFetch(() => jsonResponse({ status: 409, detail: 'Charger LDN-01 is already booked...' }, 409));
    const user = setup();

    await user.click(screen.getByRole('button', { name: 'Book charger' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This charger is already booked for part of this time. Pick another time or charger.',
    );
  });

  it('does not send a reservation that starts in the past', async () => {
    const fetchMock = mockFetch(() => jsonResponse({}));
    const user = setup({ date: '2026-11-30', time: '09:00' });

    await user.click(screen.getByRole('button', { name: 'Book charger' }));

    expect(screen.getByRole('alert')).toHaveTextContent('This time has already passed');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('disables start times that have already passed today', () => {
    setup({ date: '2026-11-30', time: '11:00' });

    expect(screen.getByRole('option', { name: '10:00' })).toBeDisabled();
    expect(screen.getByRole('option', { name: '10:30' })).toBeEnabled();
  });
});
