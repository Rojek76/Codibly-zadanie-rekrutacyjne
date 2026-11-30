import { useState } from 'react';
import { useCancelReservation, useMyReservations } from '../../api/reservations';
import type { Reservation } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { downloadFile, toCsv, toIcs } from '../../lib/export';
import { formatRange } from '../../lib/format';
import { ErrorMessage, Loading, useErrorText } from '../StatusMessage';

export function MyReservations() {
  const { t } = useI18n();
  const reservations = useMyReservations();
  const [cancelledMessage, setCancelledMessage] = useState(false);

  const now = new Date();
  const all = reservations.data ?? [];
  const upcoming = all.filter((r) => new Date(r.endTime) > now);
  const past = all.filter((r) => new Date(r.endTime) <= now).reverse();

  return (
    <section className="card" aria-labelledby="my-reservations">
      <div className="card__header">
        <h2 id="my-reservations" className="section-title">
          {t('list.title')}
        </h2>
        {upcoming.length > 0 && (
          <div className="export-actions">
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={() => downloadFile('greencharge-reservations.ics', toIcs(upcoming), 'text/calendar')}
            >
              📅 {t('list.exportIcs')}
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={() => downloadFile('greencharge-reservations.csv', toCsv(all), 'text/csv')}
            >
              {t('list.exportCsv')}
            </button>
          </div>
        )}
      </div>

      {reservations.isPending && <Loading />}
      {reservations.isError && <ErrorMessage error={reservations.error} onRetry={() => reservations.refetch()} />}
      {cancelledMessage && (
        <div className="alert alert--success" role="status">
          {t('list.cancelled')}
        </div>
      )}

      {reservations.data && (
        <>
          {upcoming.length === 0 && <p className="muted">{t('list.empty')}</p>}
          {upcoming.length > 0 && (
            <>
              <h3 className="list-heading">{t('list.upcoming')}</h3>
              <ul className="reservation-list">
                {upcoming.map((r) => (
                  <ReservationItem key={r.id} reservation={r} now={now} onCancelled={() => setCancelledMessage(true)} />
                ))}
              </ul>
            </>
          )}
          {past.length > 0 && (
            <details className="past-reservations">
              <summary>{t('list.past', { count: past.length })}</summary>
              <ul className="reservation-list reservation-list--past">
                {past.map((r) => (
                  <ReservationItem key={r.id} reservation={r} now={now} />
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      <p className="muted small">{t('list.anonymous')}</p>
    </section>
  );
}

interface ItemProps {
  reservation: Reservation;
  now: Date;
  onCancelled?: () => void;
}

function ReservationItem({ reservation: r, now, onCancelled }: ItemProps) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const cancel = useCancelReservation();
  const [confirming, setConfirming] = useState(false);

  const ended = new Date(r.endTime) <= now;
  const inProgress = !ended && new Date(r.startTime) <= now;

  return (
    <li className="reservation-item">
      <div className="reservation-item__main">
        <div className="reservation-item__when">
          {formatRange(r.startTime, r.endTime)}
          {inProgress && <span className="badge">{t('list.now')}</span>}
        </div>
        <div>
          {r.chargerName} <span className="muted">· {r.chargerCode}</span>
        </div>
        <div className="muted small">
          {r.chargerLocation} · {t('hours', { n: r.durationHours })}
        </div>
        {cancel.isError && (
          <div className="alert alert--error small" role="alert">
            {errorText(cancel.error)}
          </div>
        )}
      </div>

      {!ended && (
        <div className="reservation-item__actions">
          {confirming ? (
            <>
              <span className="small">{t('list.confirm')}</span>
              <button
                type="button"
                className="btn btn--danger btn--small"
                disabled={cancel.isPending}
                onClick={() => cancel.mutate(r.id, { onSuccess: () => onCancelled?.() })}
              >
                {t('list.confirmYes')}
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => setConfirming(false)}>
                {t('list.confirmNo')}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn--ghost btn--small btn--icon"
                onClick={() => downloadFile(`greencharge-${r.id}.ics`, toIcs([r]), 'text/calendar')}
                aria-label={t('list.addOne')}
                title={t('list.addOne')}
              >
                <span aria-hidden="true">📅</span>
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => setConfirming(true)}>
                {t('list.cancel')}
              </button>
            </>
          )}
        </div>
      )}
    </li>
  );
}
