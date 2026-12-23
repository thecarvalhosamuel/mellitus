import { useEffect, useState } from 'react';

import { logError } from '@/services/errorLog';
import type { GlucoseReading, MealContext } from '@/shared/types/reading';
import { toDateKey } from '@/shared/utils/date';
import { formatDayHeader } from '@/shared/utils/format';
import {
  combineDateAndTime,
  dayBounds,
  oldestDateKey,
  toTimeString,
  validateReadingMoment,
} from '@/shared/utils/readingTime';
import { useReadingsStore } from '@/stores/readings';
import { useSkipsStore } from '@/stores/skips';

type DayContexts = { done: MealContext[]; skipped: MealContext[] };

const EMPTY_DAY: DayContexts = { done: [], skipped: [] };

/**
 * Data e hora da leitura: começa em "agora" no registro novo e no instante
 * gravado na edição. Quando o dia muda, carrega o que já foi medido e pulado no
 * novo dia para recalcular o dia do ciclo e a posição na rotina.
 */
export function useReadingMoment(existing?: Pick<GlucoseReading, 'id' | 'timestamp'>) {
  const [original] = useState(() => {
    const at = existing ? new Date(existing.timestamp) : new Date();
    return { dateKey: toDateKey(at), time: toTimeString(at) };
  });
  const [dateKey, setDateKey] = useState(original.dateKey);
  const [time, setTime] = useState(original.time);
  const dateChanged = dateKey !== original.dateKey;
  const changed = dateChanged || time !== original.time;
  const when = combineDateAndTime(dateKey, time);

  const todayReadings = useReadingsStore((s) => s.today);
  const todaySkips = useSkipsStore((s) => s.today);
  const today = toDateKey(new Date());
  const isTodayDate = dateKey === today;
  const existingId = existing?.id;
  const [otherDay, setOtherDay] = useState<DayContexts>(EMPTY_DAY);
  useEffect(() => {
    if (!dateChanged || isTodayDate) return;
    let alive = true;
    const [from, to] = dayBounds(dateKey);
    Promise.all([
      useReadingsStore.getState().listRange(from.toISOString(), to.toISOString()),
      useSkipsStore.getState().listRange(from, to),
    ])
      .then(([readings, skips]) => {
        if (!alive) return;
        setOtherDay({
          done: readings.filter((r) => r.id !== existingId).map((r) => r.context),
          skipped: skips.map((s) => s.context),
        });
      })
      .catch((error: unknown) => {
        logError('readings.day', error);
        if (alive) setOtherDay(EMPTY_DAY);
      });
    return () => {
      alive = false;
    };
  }, [existingId, dateKey, dateChanged, isTodayDate]);

  // Na edição, uma leitura mais antiga que o limite pode manter o próprio dia.
  const error = changed ? validateReadingMoment(dateKey, time, new Date(), original.dateKey) : undefined;

  return {
    dateKey,
    dateChanged,
    when,
    /** Instante escolhido, em ISO; `undefined` se a pessoa não mexeu na data nem na hora. */
    timestamp: changed ? when.toISOString() : undefined,
    /** Momentos já medidos no dia (sem a própria leitura) e pulados. */
    doneContexts: isTodayDate
      ? todayReadings.filter((r) => r.id !== existingId).map((r) => r.context)
      : otherDay.done,
    skippedContexts: isTodayDate ? todaySkips.map((s) => s.context) : otherDay.skipped,
    error,
    field: {
      dateKey,
      dayLabel: formatDayHeader(when),
      minDate: oldestDateKey(new Date(), original.dateKey),
      maxDate: today,
      onDateChange: setDateKey,
      time,
      onTimeChange: setTime,
      error,
    },
  };
}
