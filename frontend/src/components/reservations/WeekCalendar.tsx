import { useEffect, useMemo, useRef, useState } from 'react';
import { useBookedSlots } from '../../api/reservations';
import type { Charger } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { addDays, startOfWeek, toDateInput } from '../../lib/dates';
import { formatLocalDay, formatTime } from '../../lib/format';
import { ErrorMessage, Loading } from '../StatusMessage';
import { isHourTaken, segmentsForWeek } from './calendarUtils';

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const HOUR_HEIGHT = 30; // px, keep in sync with --hour-height in CSS
const FIRST_VISIBLE_HOUR = 7;

interface Props {
  charger: Charger | undefined;
  /** Called with a free hour the user clicked: local date "YYYY-MM-DD" and time "HH:00". */
  onPick: (date: string, time: string) => void;
}

export function WeekCalendar({ charger, onPick }: Props) {
  const { t } = useI18n();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart]);
  const booked = useBookedSlots(weekStart, weekEnd);
  const scrollRef = useRef<HTMLDivElement>(null);

  // start scrolled to the morning, the night hours are rarely interesting
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = FIRST_VISIBLE_HOUR * HOUR_HEIGHT;
  }, [booked.isSuccess]);

  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const slots = (booked.data ?? []).filter((s) => s.chargerId === charger?.id);
  const segments = segmentsForWeek(slots, weekStart);
  const isCurrentWeek = weekStart.getTime() === startOfWeek(now).getTime();

  return (
    <section className="card" aria-labelledby="calendar-heading">
      <div className="card__header">
        <div>
          <h2 id="calendar-heading" className="section-title">
            {t('cal.title')}
            {charger && <span className="muted"> · {charger.name}</span>}
          </h2>
          <p className="muted">{t('cal.subtitle')}</p>
        </div>
        <div className="calendar-nav">
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => setWeekStart(addDays(weekStart, -7))}
            disabled={isCurrentWeek}
            aria-label={t('cal.prev')}
          >
            ←
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => setWeekStart(startOfWeek(now))}
            disabled={isCurrentWeek}
          >
            {t('cal.today')}
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => setWeekStart(addDays(weekStart, 7))}
            aria-label={t('cal.next')}
          >
            →
          </button>
        </div>
      </div>

      <div className="calendar-legend small">
        <span>
          <i className="legend-box legend-box--mine" /> {t('cal.mine')}
        </span>
        <span>
          <i className="legend-box legend-box--taken" /> {t('cal.taken')}
        </span>
        <span>
          <i className="legend-box" /> {t('cal.free')}
        </span>
      </div>

      {booked.isPending && <Loading label={t('cal.loading')} />}
      {booked.isError && <ErrorMessage error={booked.error} onRetry={() => booked.refetch()} />}

      {booked.data && (
        <div className="calendar-scroll" ref={scrollRef}>
          <div className="calendar" style={{ ['--hour-height' as string]: `${HOUR_HEIGHT}px` }}>
            <div className="calendar__corner" />
            {days.map((day) => (
              <div
                key={day.toISOString()}
                className={`calendar__day-name${toDateInput(day) === toDateInput(now) ? ' calendar__day-name--today' : ''}`}
              >
                {formatLocalDay(day)}
              </div>
            ))}

            <div className="calendar__hours" aria-hidden="true">
              {HOURS.map((h) => (
                <div key={h} className="calendar__hour-label">
                  {String(h).padStart(2, '0')}:00
                </div>
              ))}
            </div>

            {days.map((day, dayIndex) => (
              <div key={day.toISOString()} className="calendar__column">
                {HOURS.map((h) => {
                  const cellStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h);
                  const past = cellStart < now;
                  const taken = isHourTaken(segments, dayIndex, h);
                  const time = `${String(h).padStart(2, '0')}:00`;
                  return past || taken ? (
                    <div key={h} className={`calendar__cell${past ? ' calendar__cell--past' : ''}`} />
                  ) : (
                    <button
                      key={h}
                      type="button"
                      className="calendar__cell calendar__cell--free"
                      onClick={() => onPick(toDateInput(day), time)}
                      aria-label={t('cal.pick', { when: `${formatLocalDay(day)} ${time}` })}
                    />
                  );
                })}

                {segments
                  .filter((s) => s.dayIndex === dayIndex)
                  .map((s) => (
                    <div
                      key={`${s.slot.startTime}-${s.dayIndex}`}
                      className={`calendar__booking${s.slot.mine ? ' calendar__booking--mine' : ''}`}
                      style={{
                        top: `calc(${s.startHour} * var(--hour-height))`,
                        height: `calc(${s.endHour - s.startHour} * var(--hour-height) - 2px)`,
                      }}
                      title={`${formatTime(s.slot.startTime)} – ${formatTime(s.slot.endTime)}`}
                    >
                      <span>{s.slot.mine ? t('cal.mine') : t('cal.taken')}</span>
                      <span className="calendar__booking-time">
                        {formatTime(s.slot.startTime)}–{formatTime(s.slot.endTime)}
                      </span>
                    </div>
                  ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
