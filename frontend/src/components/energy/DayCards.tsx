import type { DailyMix } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { formatDay, formatPercent } from '../../lib/format';
import { fuelInfo, fuelLabel } from './fuels';
import { cleanestDate, DAY_NAMES, topSources } from './mixUtils';

export function DayCards({ days }: { days: DailyMix[] }) {
  const { t } = useI18n();
  const best = cleanestDate(days);

  return (
    <div className="grid-3">
      {days.map((day, index) => (
        <DayCard
          key={day.date}
          day={day}
          name={DAY_NAMES[index] ? t(DAY_NAMES[index]) : formatDay(day.date)}
          cleanest={day.date === best}
        />
      ))}
    </div>
  );
}

function DayCard({ day, name, cleanest }: { day: DailyMix; name: string; cleanest: boolean }) {
  const { t } = useI18n();
  const share = day.cleanEnergyShare;
  const noData = day.slotCount === 0;

  return (
    <article className={`card day-card${cleanest ? ' day-card--best' : ''}`} aria-label={`${name}, ${formatDay(day.date)}`}>
      <div className="day-card__top">
        <div>
          <h2 className="day-card__name">{name}</h2>
          <div className="muted">{formatDay(day.date)}</div>
        </div>
        {cleanest && <span className="badge">🌿 {t('day.cleanest')}</span>}
      </div>

      {noData ? (
        <p className="muted day-card__empty">{t('day.noData')}</p>
      ) : (
        <>
          <div className="day-card__value">
            <strong>{formatPercent(share)}</strong>
            <span className="muted">{t('day.cleanEnergy')}</span>
          </div>
          <div
            className="meter"
            role="meter"
            aria-label={t('day.meter')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={share ?? 0}
          >
            <div className="meter__fill" style={{ width: `${Math.min(100, share ?? 0)}%` }} />
          </div>

          <ul className="day-card__sources">
            {topSources(day).map(([fuel, value]) => (
              <li key={fuel}>
                <span className="dot" style={{ background: fuelInfo(fuel).color }} aria-hidden="true" />
                {fuelLabel(fuel, t)}
                <span className="muted">{formatPercent(value)}</span>
              </li>
            ))}
          </ul>

          {!day.complete && (
            <span className="badge badge--warning" title={t('day.partialHint')}>
              {t('day.partial', { slots: day.slotCount, expected: day.expectedSlotCount })}
            </span>
          )}
        </>
      )}
    </article>
  );
}
