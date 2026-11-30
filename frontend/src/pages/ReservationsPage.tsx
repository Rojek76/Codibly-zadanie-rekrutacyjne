import { useEffect, useRef, useState } from 'react';
import { useChargers } from '../api/reservations';
import { defaultDraft, type Draft } from '../components/reservations/draft';
import { MyReservations } from '../components/reservations/MyReservations';
import { ReservationForm } from '../components/reservations/ReservationForm';
import { WeekCalendar } from '../components/reservations/WeekCalendar';
import { ErrorMessage, Loading } from '../components/StatusMessage';
import { useI18n } from '../i18n/I18nProvider';

export default function ReservationsPage() {
  const { t } = useI18n();
  const chargers = useChargers();
  const [draft, setDraft] = useState<Draft>(() => defaultDraft());
  const [notice, setNotice] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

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
