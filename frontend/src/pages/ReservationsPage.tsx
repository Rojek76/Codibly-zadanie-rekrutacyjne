import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useChargers } from '../api/reservations';
import { defaultDraft, draftFromParams, type Draft } from '../components/reservations/draft';
import { MyReservations } from '../components/reservations/MyReservations';
import { ReservationForm } from '../components/reservations/ReservationForm';
import { WeekCalendar } from '../components/reservations/WeekCalendar';
import { ErrorMessage, Loading } from '../components/StatusMessage';
import { useI18n } from '../i18n/I18nProvider';

export default function ReservationsPage() {
  const { t } = useI18n();
  const chargers = useChargers();
  const [searchParams, setSearchParams] = useSearchParams();
  // "?start=...&hours=..." comes from the "book this time" button of the best charging window
  const [prefill] = useState(() => draftFromParams(searchParams));
  const [draft, setDraft] = useState<Draft>(() => (prefill ? { ...prefill, chargerId: null } : defaultDraft()));
  const [notice, setNotice] = useState<string | null>(() => (prefill ? t('form.prefilled') : null));
  const formRef = useRef<HTMLDivElement>(null);

  // the params did their job - drop them so a refresh doesn't fill the form again
  useEffect(() => {
    if (searchParams.has('start')) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // preselect the first charger once they are loaded
  useEffect(() => {
    if (chargers.data?.length && draft.chargerId === null) {
      setDraft((d) => ({ ...d, chargerId: chargers.data[0].id }));
    }
  }, [chargers.data, draft.chargerId]);

  function changeDraft(next: Draft) {
    setDraft(next);
    setNotice(null);
  }

  function pickFromCalendar(date: string, time: string) {
    setDraft((d) => ({ ...d, date, time }));
    setNotice(t('form.picked'));
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const selectedCharger = chargers.data?.find((c) => c.id === draft.chargerId);

  return (
    <>
      <section>
        <h1 className="page-title">{t('res.title')}</h1>
        <p className="muted">{t('res.subtitle')}</p>
      </section>

      <div className="grid-2">
        <div ref={formRef} className="scroll-target">
          {chargers.isPending && <Loading label={t('res.chargersLoading')} />}
          {chargers.isError && <ErrorMessage error={chargers.error} onRetry={() => chargers.refetch()} />}
          {chargers.data && (
            <ReservationForm chargers={chargers.data} draft={draft} onChange={changeDraft} notice={notice} />
          )}
        </div>
        <MyReservations />
      </div>

      {chargers.data && <WeekCalendar charger={selectedCharger} onPick={pickFromCalendar} />}
    </>
  );
}
