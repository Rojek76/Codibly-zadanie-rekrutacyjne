import { useState, type FormEvent } from 'react';
import { useBestWindow } from '../../api/energy';
import type { DailyMix } from '../../api/types';
import { formatDateTime, formatPercent, timeZoneName } from '../../lib/format';
import { ErrorMessage, Loading } from '../StatusMessage';
import { weightedCleanShare } from './mixUtils';

const HOURS = [1, 2, 3, 4, 5, 6];

interface Props {
  /** Daily mix, used to compare the window with the average of the forecast days (optional). */
  days?: DailyMix[];
}

export function BestWindowCard({ days }: Props) {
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
          <h2 className="section-title">Find the best time to charge</h2>
          <p className="muted">
            We look through the forecast for tomorrow and the day after and find the hours with the most clean energy.
          </p>
        </div>
      </div>

      <form className="window-form" onSubmit={submit}>
        <fieldset className="field">
          <legend id="hours-label">How long do you need to charge?</legend>
          <div className="segmented" role="group" aria-labelledby="hours-label">
            {HOURS.map((h) => (
              <button key={h} type="button" aria-pressed={selected === h} onClick={() => setSelected(h)}>
                {h} h
              </button>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn" disabled={result.isFetching}>
          Find the cleanest time
        </button>
      </form>

      <div aria-live="polite">
        {result.isFetching && <Loading label="Searching the forecast…" />}
        {result.isError && !result.isFetching && <ErrorMessage error={result.error} onRetry={() => result.refetch()} />}
        {result.data && !result.isFetching && (
          <div className="window-result">
            <div className="window-result__share">
              <strong>{formatPercent(result.data.cleanEnergyShare)}</strong>
              <span className="muted">clean energy on average</span>
            </div>
            <dl className="window-result__times">
              <div>
                <dt>Start</dt>
                <dd>{formatDateTime(result.data.start)}</dd>
              </div>
              <div>
                <dt>End</dt>
                <dd>{formatDateTime(result.data.end)}</dd>
              </div>
              <div>
                <dt>Duration</dt>
                <dd>{result.data.durationHours} h</dd>
              </div>
            </dl>
            <p className="muted window-result__note">
              Times in your time zone ({timeZoneName()}).
              {forecastAverage !== null && (
                <>
                  {' '}
                  That's {(result.data.cleanEnergyShare - forecastAverage).toFixed(1)} percentage points above the
                  average for these two days ({formatPercent(forecastAverage)}).
                </>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
