import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DailyMix } from '../../api/types';
import { useI18n } from '../../i18n/I18nProvider';
import { formatDay, formatPercent } from '../../lib/format';
import { fuelInfo, fuelLabel, orderedFuels } from './fuels';
import { DAY_NAMES } from './mixUtils';

/**
 * One horizontal 100% bar per day, split into energy sources. Clean sources come first,
 * so it's easy to compare the green part between days.
 */
export function MixChart({ days }: { days: DailyMix[] }) {
  const { t } = useI18n();
  const withData = days.filter((d) => d.slotCount > 0);
  const fuels = orderedFuels(withData.flatMap((d) => Object.keys(d.fuels)));
  // short axis labels: "Today", "Tomorrow", then the date
  const rows = withData.map((day) => {
    const index = days.indexOf(day);
    return { name: index < 2 ? t(DAY_NAMES[index]) : formatDay(day.date), ...day.fuels };
  });

  if (rows.length === 0) {
    return <p className="muted">{t('chart.noData')}</p>;
  }

  return (
    <>
      <div className="chart" aria-hidden="true">
        <ResponsiveContainer width="100%" height={70 + rows.length * 56}>
          <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barSize={28}>
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} unit="%" />
            <YAxis type="category" dataKey="name" width={84} />
            <Tooltip
              formatter={(value, name) => [formatPercent(Number(value)), fuelLabel(String(name), t)]}
              cursor={{ fill: 'var(--surface-2)' }}
              contentStyle={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                color: 'var(--text)',
              }}
            />
            <Legend itemSorter={null} formatter={(value) => fuelLabel(String(value), t)} />
            {fuels.map((fuel) => (
              <Bar key={fuel} dataKey={fuel} stackId="mix" fill={fuelInfo(fuel).color} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <details className="table-toggle">
        <summary>{t('chart.showTable')}</summary>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{t('chart.source')}</th>
                {withData.map((day) => (
                  <th scope="col" key={day.date}>
                    {formatDay(day.date)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fuels.map((fuel) => (
                <tr key={fuel}>
                  <th scope="row">
                    {fuelLabel(fuel, t)}
                    {fuelInfo(fuel).clean && <span className="visually-hidden"> {t('chart.clean')}</span>}
                  </th>
                  {withData.map((day) => (
                    <td key={day.date}>{formatPercent(day.fuels[fuel] ?? 0)}</td>
                  ))}
                </tr>
              ))}
              <tr className="table__total">
                <th scope="row">{t('chart.cleanTotal')}</th>
                {withData.map((day) => (
                  <td key={day.date}>{formatPercent(day.cleanEnergyShare)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
