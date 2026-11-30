import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useBestWindow } from '../../api/energy';
import type { DailyMix } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { formatDateTime, formatNumber, formatPercent, timeZoneName } from '../../lib/format';
import { ErrorMessage, Loading } from '../StatusMessage';
import { weightedCleanShare } from './mixUtils';

const HOURS = [1, 2, 3, 4, 5, 6];

interface Props {
  /** Daily mix, used to compare the window with the average of the forecast days (optional). */
  days?: DailyMix[];
}

export function BestWindowCard({ days }: Props) {
  const { t } = useI18n();
  const [selected, setSelected] = useState(3);
  const [requested, setRequested] = useState<number | null>(null);
  const result = useBestWindow(requested);

  function submit(event: FormEvent) {
    event.preventDefault();
    setRequested(selected);
  }

  // the window is searched in tomorrow + the day after, so compare with those two days
  const forecastAverage = days ? weightedCleanShare(days.slice(1, 3)) : null;

  return (
    <div className="card">
      <div className="card__header">
        <div>
          <h2 className="section-title">{t('window.title')}</h2>
          <p className="muted">{t('window.subtitle')}</p>
        </div>
      </div>

      <form className="window-form" onSubmit={submit}>
        <fieldset className="field">
          <legend id="hours-label">{t('window.howLong')}</legend>
          <div className="segmented" role="group" aria-labelledby="hours-label">
            {HOURS.map((h) => (
              <button key={h} type="button" aria-pressed={selected === h} onClick={() => setSelected(h)}>
                {t('hours', { n: h })}
              </button>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn" disabled={result.isFetching}>
          {t('window.submit')}
        </button>
      </form>

      <div aria-live="polite">
        {result.isFetching && <Loading label={t('window.searching')} />}
        {result.isError && !result.isFetching && <ErrorMessage error={result.error} onRetry={() => result.refetch()} />}
        {result.data && !result.isFetching && (
          <div className="window-result">
            <div className="window-result__share">
              <strong>{formatPercent(result.data.cleanEnergyShare)}</strong>
              <span className="muted">{t('window.cleanAvg')}</span>
            </div>
            <dl className="window-result__times">
              <div>
                <dt>{t('window.start')}</dt>
                <dd>{formatDateTime(result.data.start)}</dd>
              </div>
              <div>
                <dt>{t('window.end')}</dt>
                <dd>{formatDateTime(result.data.end)}</dd>
              </div>
              <div>
                <dt>{t('window.duration')}</dt>
                <dd>{t('hours', { n: result.data.durationHours })}</dd>
              </div>
            </dl>
            <p className="muted window-result__note">
              {t('window.timeZone', { tz: timeZoneName() })}
              {forecastAverage !== null &&
                ' ' +
                  t('window.compare', {
                    diff: formatNumber(result.data.cleanEnergyShare - forecastAverage),
                    avg: formatPercent(forecastAverage),
                  })}
            </p>
            <div className="window-result__actions">
              <Link
                className="btn"
                to={`/reservations?${new URLSearchParams({
                  start: result.data.start,
                  hours: String(result.data.durationHours),
                })}`}
              >
                {t('window.book')} →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
