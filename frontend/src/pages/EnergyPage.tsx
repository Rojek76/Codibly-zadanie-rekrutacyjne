import { useEnergyMix } from '../api/energy';
import { BestWindowCard } from '../components/energy/BestWindowCard';
import { DayCards } from '../components/energy/DayCards';
import { MixChart } from '../components/energy/MixChart';
import { ErrorMessage, Loading } from '../components/StatusMessage';
import { useI18n } from '../i18n/I18nProvider';

export default function EnergyPage() {
  const { t } = useI18n();
  const mix = useEnergyMix();

  return (
    <>
      <section>
        <h1 className="page-title">{t('energy.title')}</h1>
        <p className="muted">{t('energy.subtitle')}</p>
      </section>

      <section aria-labelledby="mix-heading">
        <h2 id="mix-heading" className="visually-hidden">
          {t('energy.mixHeading')}
        </h2>
        {mix.isPending && <Loading label={t('energy.loading')} />}
        {mix.isError && <ErrorMessage error={mix.error} onRetry={() => mix.refetch()} />}
        {mix.data && (
          <div className="stack">
            <DayCards days={mix.data} />
            <div className="card">
              <div className="card__header">
                <div>
                  <h3 className="section-title">{t('chart.title')}</h3>
                  <p className="muted">{t('chart.subtitle')}</p>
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
