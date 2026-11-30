import { useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { useI18n } from '../i18n/I18nProvider';
import type { MessageKey } from '../i18n/messages';

/**
 * Loading placeholder. The backend runs on a free plan that sleeps when idle, so the first request
 * can take ~30-60 s - after a few seconds we tell the user why it's slow.
 */
export function Loading({ label }: { label?: string }) {
  const { t } = useI18n();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="status" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label ?? t('status.loading')}</span>
      {slow && <p className="status__hint">{t('status.slow')}</p>}
    </div>
  );
}

/**
 * Turns any error into text for the user. Messages for specific HTTP statuses can be overridden
 * (e.g. 409 on booking -> translated "already booked").
 */
export function useErrorText() {
  const { t } = useI18n();
  return (error: unknown, overrides: Partial<Record<number, MessageKey>> = {}): string => {
    if (error instanceof ApiError) {
      const override = overrides[error.status];
      if (override) return t(override);
      if (error.status === 0) return t('error.network');
      return error.serverMessage ?? t('error.http', { status: error.status });
    }
    return t('error.generic');
  };
}

export function ErrorMessage({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useI18n();
  const errorText = useErrorText();
  return (
    <div className="alert alert--error" role="alert">
      <span>{errorText(error)}</span>
      {onRetry && (
        <button type="button" className="btn btn--ghost btn--small" onClick={onRetry}>
          {t('status.tryAgain')}
        </button>
      )}
    </div>
  );
}
