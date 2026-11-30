import { useState, type FormEvent } from 'react';
import { useCreateReservation } from '../../api/reservations';
import type { Charger, Reservation } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { addHours, fromLocal, HALF_HOUR_TIMES, toDateInput } from '../../lib/dates';
import { formatLocalDay, formatNumber, formatRange, formatTime } from '../../lib/format';
import { useErrorText } from '../StatusMessage';
import type { Draft } from './draft';

const HOURS = [1, 2, 3, 4, 5, 6];

interface Props {
  chargers: Charger[];
  draft: Draft;
  onChange: (draft: Draft) => void;
  notice?: string | null;
}

export function ReservationForm({ chargers, draft, onChange, notice }: Props) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const create = useCreateReservation();
  const [validationError, setValidationError] = useState<string | null>(null);
  const [created, setCreated] = useState<Reservation | null>(null);

  const now = new Date();
  const start = fromLocal(draft.date, draft.time);
  const end = addHours(start, draft.hours);
  const today = toDateInput(now);

  function update(changes: Partial<Draft>) {
    setValidationError(null);
    setCreated(null);
    create.reset();
    onChange({ ...draft, ...changes });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setCreated(null);
    setValidationError(null);
    if (draft.chargerId === null) {
      setValidationError(t('form.err.charger'));
      return;
    }
    if (start < now) {
      setValidationError(t('form.err.past'));
      return;
    }
    create.mutate(
      { chargerId: draft.chargerId, startTime: start.toISOString(), durationHours: draft.hours },
      { onSuccess: setCreated },
    );
  }

  return (
    <form className="card reservation-form" onSubmit={submit} noValidate>
      <h2 className="section-title">{t('form.title')}</h2>

      {notice && <div className="alert alert--success">{notice}</div>}

      <fieldset className="field">
        <legend>{t('form.charger')}</legend>
        <div className="charger-options">
          {chargers.map((charger) => (
            <label key={charger.id} className="charger-option">
              <input
                type="radio"
                name="charger"
                value={charger.id}
                checked={draft.chargerId === charger.id}
                onChange={() => update({ chargerId: charger.id })}
              />
              <span className="charger-option__body">
                <span className="charger-option__name">
                  {charger.name} <span className="muted">· {charger.code}</span>
                </span>
                <span className="muted charger-option__meta">{charger.location}</span>
                <span className="charger-option__meta">
                  ⚡ {formatNumber(charger.powerKw)} kW · {charger.connectorType}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="form-row">
        <div className="field">
          <label htmlFor="res-date">{t('form.date')}</label>
          <input
            id="res-date"
            className="input"
            type="date"
            min={today}
            value={draft.date}
            onChange={(e) => e.target.value && update({ date: e.target.value })}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="res-time">{t('form.time')}</label>
          <select id="res-time" className="select" value={draft.time} onChange={(e) => update({ time: e.target.value })}>
            {HALF_HOUR_TIMES.map((time) => (
              <option key={time} value={time} disabled={fromLocal(draft.date, time) < now}>
                {time}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="field">
        <legend id="res-hours">{t('form.duration')}</legend>
        <div className="segmented" role="group" aria-labelledby="res-hours">
          {HOURS.map((h) => (
            <button key={h} type="button" aria-pressed={draft.hours === h} onClick={() => update({ hours: h })}>
              {t('hours', { n: h })}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="reservation-form__summary">
        {t('form.summary', { date: formatLocalDay(start), from: formatTime(start), to: formatTime(end) })}
      </p>

      <div aria-live="polite">
        {validationError && (
          <div className="alert alert--error" role="alert">
            {validationError}
          </div>
        )}
        {create.isError && (
          <div className="alert alert--error" role="alert">
            {errorText(create.error, { 409: 'form.err.taken' })}
          </div>
        )}
        {created && (
          <div className="alert alert--success" role="status">
            {t('form.success', {
              charger: `${created.chargerName} (${created.chargerCode})`,
              when: formatRange(created.startTime, created.endTime),
            })}
          </div>
        )}
      </div>

      <button type="submit" className="btn" disabled={create.isPending}>
        {create.isPending ? t('form.submitting') : t('form.submit')}
      </button>
    </form>
  );
}
