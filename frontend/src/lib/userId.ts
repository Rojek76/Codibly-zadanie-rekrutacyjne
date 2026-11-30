import { readStorage, writeStorage } from './storage';

const KEY = 'greencharge.userId';
let cached: string | null = null;

/**
 * Anonymous id of this browser, sent as X-User-Id so the API knows which reservations are "mine".
 * There are no accounts in the app - see README for why.
 */
export function getUserId(): string {
  if (cached) return cached;
  const stored = readStorage(KEY);
  if (stored && /^[A-Za-z0-9-]{8,64}$/.test(stored)) {
    cached = stored;
  } else {
    cached = crypto.randomUUID();
    writeStorage(KEY, cached);
  }
  return cached;
}

/** For tests. */
export function resetUserIdCache(): void {
  cached = null;
}
