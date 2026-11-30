import { useEffect, useState } from 'react';

/**
 * Loading placeholder. The backend runs on a free plan that sleeps when idle, so the first request
 * can take ~30-60 s - after a few seconds we tell the user why it's slow.
 */
export function Loading({ label = 'Loading…' }: { label?: string }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="status" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
      {slow && <p className="status__hint">The server is waking up after a break, this can take up to a minute.</p>}
    </div>
  );
}

export function ErrorMessage({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : 'Something went wrong.';
  return (
    <div className="alert alert--error" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn--ghost btn--small" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
