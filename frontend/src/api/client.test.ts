import { jsonResponse, mockFetch } from '../test/utils';
import { ApiError, apiFetch } from './client';

describe('apiFetch', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns parsed JSON', async () => {
    mockFetch(() => jsonResponse([{ id: 1 }]));
    await expect(apiFetch('/api/chargers')).resolves.toEqual([{ id: 1 }]);
  });

  it('keeps the problem detail from the API', async () => {
    mockFetch(() => jsonResponse({ status: 409, detail: 'Charger LDN-01 is already booked' }, 409));

    const error = await apiFetch('/api/reservations').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(409);
    expect((error as ApiError).serverMessage).toBe('Charger LDN-01 is already booked');
  });

  it('has no server message when the error body is not JSON', async () => {
    mockFetch(() => new Response('Bad gateway', { status: 502 }));

    const error = (await apiFetch('/api/energy/mix').catch((e: unknown) => e)) as ApiError;

    expect(error.status).toBe(502);
    expect(error.serverMessage).toBeNull();
  });

  it('reports network errors as status 0', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));

    const error = (await apiFetch('/api/energy/mix').catch((e: unknown) => e)) as ApiError;

    expect(error.status).toBe(0);
  });

  it('returns undefined for 204 No Content', async () => {
    mockFetch(() => new Response(null, { status: 204 }));
    await expect(apiFetch('/api/reservations/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});
