import { useEffect, useState } from 'react';

import type { GlucoseReading, MealContext } from '@/shared/types/reading';
import { toDateKey } from '@/shared/utils/date';
import { formatDayHeader } from '@/shared/utils/format';
import {
  combineDateAndTime,
  dayBoundsIso,
  getDateStepLimits,
  stepDateKey,
  toTimeString,
  validateReadingMoment,
} from '@/shared/utils/readingTime';
import { useReadingsStore } from '@/stores/readings';

/**
 * Data e hora de uma leitura em edição (o registro novo sempre usa "agora").
 * Quando o dia muda, carrega as outras leituras do novo dia para recalcular
 * o dia do ciclo e a posição na rotina.
 */
export function useEditMoment(existing?: GlucoseReading) {
  const [original] = useState(() => {
    const at = existing ? new Date(existing.timestamp) : new Date();
    return { dateKey: toDateKey(at), time: toTimeString(at) };
  });
  const [dateKey, setDateKey] = useState(original.dateKey);
  const [time, setTime] = useState(original.time);
  const dateChanged = dateKey !== original.dateKey;
  const changed = dateChanged || time !== original.time;

  // Outras leituras do dia escolhido (sem a própria), só quando o dia mudou.
  const todayReadings = useReadingsStore((s) => s.today);
  const isTodayDate = dateKey === toDateKey(new Date());
  const [otherDayContexts, setOtherDayContexts] = useState<MealContext[]>([]);
  useEffect(() => {
    if (!existing || !dateChanged || isTodayDate) return;
    let alive = true;
    const [from, to] = dayBoundsIso(dateKey);
    useReadingsStore
      .getState()
      .listRange(from, to)
      .then((list) => alive && setOtherDayContexts(list.filter((r) => r.id !== existing.id).map((r) => r.context)))
      .catch(() => alive && setOtherDayContexts([]));
    return () => {
      alive = false;
    };
  }, [existing, dateKey, dateChanged, isTodayDate]);
  const dayContexts = isTodayDate
    ? todayReadings.filter((r) => r.id !== existing?.id).map((r) => r.context)
    : otherDayContexts;

  const error = existing ? validateReadingMoment(dateKey, time, new Date(), original.dateKey) : undefined;
  const limits = getDateStepLimits(dateKey, new Date(), original.dateKey);
  const stepDay = (delta: 1 | -1) => setDateKey((key) => stepDateKey(key, delta, new Date(), original.dateKey));

  return {
    dateKey,
    dateChanged,
    /** Instante escolhido, em ISO (o original, se nada mudou). */
    timestamp: changed ? combineDateAndTime(dateKey, time).toISOString() : existing?.timestamp,
    dayContexts,
    error,
    field: {
      dayLabel: formatDayHeader(combineDateAndTime(dateKey, '12:00')),
      canGoBack: limits.canGoBack,
      canGoForward: limits.canGoForward,
      onPreviousDay: () => stepDay(-1),
      onNextDay: () => stepDay(1),
      time,
      onTimeChange: setTime,
      error,
    },
  };
}
