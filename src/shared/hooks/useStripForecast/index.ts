import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import { formatLongDate } from '@/shared/utils/format';
import { forecastStrips, formatDaysLeft, formatPace } from '@/shared/utils/stripForecast';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';
import { useSkipsStore } from '@/stores/skips';
import { useStripsStore } from '@/stores/strips';

/** Previsão de quando as fitas acabam, pronta para o StripsCard. */
export function useStripForecast() {
  const balance = useStripsStore((s) => s.balance);
  const pace = useStripsStore((s) => s.pace);
  const frequency = useSettingsStore((s) => s.settings.frequency);
  const today = useReadingsStore((s) => s.today);
  const skips = useSkipsStore((s) => s.today);

  // Ao voltar à tela, a média acompanha a virada do dia.
  useFocusEffect(
    useCallback(() => {
      void useStripsStore.getState().load().catch(() => undefined);
    }, []),
  );

  return useMemo(() => {
    const todayContexts = [...today, ...skips].map((item) => item.context);
    const forecast = forecastStrips({ balance, pace, frequency, now: new Date(), todayContexts });
    if (!forecast) return undefined;
    return {
      day: formatLongDate(`${forecast.dateKey}T12:00:00`),
      moment: READING_CONTEXTS[forecast.context].label,
      daysLeft: formatDaysLeft(forecast.daysLeft),
      basis:
        forecast.basis === 'pace' && pace
          ? `Média de ${formatPace(pace.perDay)} nos últimos ${pace.days} dias.`
          : 'Pela sua rotina programada. Com alguns dias de registro, passa a usar a sua média.',
    };
  }, [balance, pace, frequency, today, skips]);
}
