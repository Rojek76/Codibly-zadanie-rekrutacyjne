import type { ProblemDetail } from './types';

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/$/, '');

/**
 * Error from an API call. {@code serverMessage} is the human readable `detail` the backend sent,
 * if any; otherwise the UI shows a generic message based on {@code status} (0 = network error).
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly serverMessage: string | null,
  ) {
    super(serverMessage ?? (status === 0 ? 'Network error' : `HTTP ${status}`));
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });
  } catch {
    // network error, CORS, server down...
    throw new ApiError(0, null);
  }

  if (!response.ok) {
    throw new ApiError(response.status, await problemDetail(response));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

async function problemDetail(response: Response): Promise<string | null> {
  try {
    const problem = (await response.json()) as ProblemDetail;
    return problem.detail ?? null;
  } catch {
    return null; // body wasn't JSON
  }
}
