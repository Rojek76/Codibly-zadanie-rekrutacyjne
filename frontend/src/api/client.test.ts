import { jsonResponse, mockFetch } from '../test/utils';
import { ApiError, apiFetch } from './client';

describe('apiFetch', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns parsed JSON', async () => {
    mockFetch(() => jsonResponse([{ id: 1 }]));
    await expect(apiFetch('/api/chargers')).resolves.toEqual([{ id: 1 }]);
  });

  it('uses the problem detail from the API as the error message', async () => {
    mockFetch(() => jsonResponse({ status: 409, detail: 'Charger LDN-01 is already booked' }, 409));

    const error = await apiFetch('/api/reservations').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(409);
    expect((error as ApiError).message).toBe('Charger LDN-01 is already booked');
  });

  it('falls back to a generic message when the error body is not JSON', async () => {
    mockFetch(() => new Response('Bad gateway', { status: 502 }));
    await expect(apiFetch('/api/energy/mix')).rejects.toThrow('Something went wrong (HTTP 502)');
  });

  it('explains network errors in plain words', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(apiFetch('/api/energy/mix')).rejects.toThrow(/cannot reach the server/i);
  });

  it('returns undefined for 204 No Content', async () => {
    mockFetch(() => new Response(null, { status: 204 }));
    await expect(apiFetch('/api/reservations/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});
