import type { DailyMix } from '../../api/types';
import { formatDay, formatPercent } from '../../lib/format';
import { fuelInfo } from './fuels';
import { cleanestDate, DAY_NAMES, topSources } from './mixUtils';

export function DayCards({ days }: { days: DailyMix[] }) {
  const best = cleanestDate(days);

  return (
    <div className="grid-3">
      {days.map((day, index) => (
        <DayCard key={day.date} day={day} name={DAY_NAMES[index] ?? formatDay(day.date)} cleanest={day.date === best} />
      ))}
    </div>
  );
}

function DayCard({ day, name, cleanest }: { day: DailyMix; name: string; cleanest: boolean }) {
  const share = day.cleanEnergyShare;
  const noData = day.slotCount === 0;

  return (
    <article className={`card day-card${cleanest ? ' day-card--best' : ''}`} aria-label={`${name}, ${formatDay(day.date)}`}>
      <div className="day-card__top">
        <div>
          <h2 className="day-card__name">{name}</h2>
          <div className="muted">{formatDay(day.date)}</div>
        </div>
        {cleanest && <span className="badge">🌿 Cleanest day</span>}
      </div>

      {noData ? (
        <p className="muted day-card__empty">No forecast for this day yet.</p>
      ) : (
        <>
          <div className="day-card__value">
            <strong>{formatPercent(share)}</strong>
            <span className="muted">clean energy</span>
          </div>
          <div
            className="meter"
            role="meter"
            aria-label="Clean energy share"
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
                {fuelInfo(fuel).label}
                <span className="muted">{formatPercent(value)}</span>
              </li>
            ))}
          </ul>

          {!day.complete && (
            <span
              className="badge badge--warning"
              title="The forecast API did not return data for every half hour of this day"
            >
              Partial data: {day.slotCount}/{day.expectedSlotCount} half-hours
            </span>
          )}
        </>
      )}
    </article>
  );
}
