import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { logFailure } from '@/services/errorLog';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import { useTodayKey } from '@/shared/hooks/useTodayKey';
import { toDateKey } from '@/shared/utils/date';
import { formatLongDate } from '@/shared/utils/format';
import { getExpiryNotices } from '@/shared/utils/stripExpiry';
import { formatDaysLeft, formatPace, projectStrips } from '@/shared/utils/stripForecast';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';
import { useSkipsStore } from '@/stores/skips';
import { useStripsStore } from '@/stores/strips';

/** Previsão de quando as fitas acabam e avisos de validade, prontos para o Início e os Ajustes. */
export function useStripForecast() {
  const lots = useStripsStore((s) => s.lots);
  const expired = useStripsStore((s) => s.expired);
  const pace = useStripsStore((s) => s.pace);
  const frequency = useSettingsStore((s) => s.settings.frequency);
  const today = useReadingsStore((s) => s.today);
  const skips = useSkipsStore((s) => s.today);
  const todayKey = useTodayKey();

  // Ao voltar à tela, a média acompanha a virada do dia.
  useFocusEffect(
    useCallback(() => {
      void useStripsStore.getState().load().catch(logFailure('strips.load'));
    }, []),
  );

  return useMemo(() => {
    const todayContexts = [
      ...today.filter((r) => toDateKey(r.timestamp) === todayKey),
      ...skips.filter((s) => s.dateKey === todayKey),
    ].map((item) => item.context);
    const now = new Date();
    const projection = projectStrips({ lots, pace, frequency, now, todayContexts });
    const expiryNotices = getExpiryNotices({
      lots,
      expired,
      wasted: projection?.wasted ?? null,
      todayKey,
    });
    const forecast = projection?.runOut;
    if (!forecast) return { expiryNotices };
    const summary = {
      day: formatLongDate(`${forecast.dateKey}T12:00:00`),
      moment: READING_CONTEXTS[forecast.context].label,
      daysLeft: formatDaysLeft(forecast.daysLeft),
      basis:
        forecast.basis === 'pace' && pace
          ? `Média de ${formatPace(pace.perDay)} nos últimos ${pace.days} dias.`
          : 'Pela sua rotina programada. Com alguns dias de registro, passa a usar a sua média.',
    };
    return { forecast: summary, expiryNotices };
  }, [lots, expired, pace, frequency, today, skips, todayKey]);
}
