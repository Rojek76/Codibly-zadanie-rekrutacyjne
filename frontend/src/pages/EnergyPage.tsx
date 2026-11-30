import { useEnergyMix } from '../api/energy';
import { BestWindowCard } from '../components/energy/BestWindowCard';
import { DayCards } from '../components/energy/DayCards';
import { MixChart } from '../components/energy/MixChart';
import { ErrorMessage, Loading } from '../components/StatusMessage';

export default function EnergyPage() {
  const mix = useEnergyMix();

  return (
    <>
      <section>
        <h1 className="page-title">How green is the grid?</h1>
        <p className="muted">
          Average energy mix in Great Britain for today and the next two days. Charge when the share of clean energy
          is high.
        </p>
      </section>

      <section aria-labelledby="mix-heading">
        <h2 id="mix-heading" className="visually-hidden">
          Energy mix by day
        </h2>
        {mix.isPending && <Loading label="Loading energy mix…" />}
        {mix.isError && <ErrorMessage error={mix.error} onRetry={() => mix.refetch()} />}
        {mix.data && (
          <div className="stack">
            <DayCards days={mix.data} />
            <div className="card">
              <div className="card__header">
                <div>
                  <h3 className="section-title">Where the electricity comes from</h3>
                  <p className="muted">Average share of each source per day. Clean sources are on the left.</p>
                </div>
              </div>
              <MixChart days={mix.data} />
            </div>
          </div>
        )}
      </section>

      <section>
        <BestWindowCard days={mix.data} />
      </section>
    </>
  );
}
