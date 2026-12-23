import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { logError } from '@/services/errorLog';
import { FREQUENCY_LABELS } from '@/shared/constants/frequency';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import type { MealContext } from '@/shared/types/reading';
import { useToast } from '@/shared/hooks/useToast';
import { useTodayKey } from '@/shared/hooks/useTodayKey';
import { getDayMoments, getDayProgress, getScheduleCycleDay } from '@/shared/utils/cycle';
import { addDays, startOfDay, toDateKey } from '@/shared/utils/date';
import { getTargetForContext } from '@/shared/utils/glucose';
import { CHART_PERIODS, getPeriodLabel, getPeriodRange, type ChartPeriod } from '@/shared/utils/period';
import { getProfilePregnancy } from '@/shared/utils/pregnancy';
import { useDashboardStore } from '@/stores/dashboard';
import { usePatternsStore } from '@/stores/patterns';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';
import { useSkipsStore } from '@/stores/skips';
import { useStripsStore } from '@/stores/strips';

/** Quantos registros o Início lista abaixo da última leitura. */
const RECENT_ON_HOME = 3;

export function useHomeData() {
  const toast = useToast();
  const recent = useReadingsStore((s) => s.recent);
  const today = useReadingsStore((s) => s.today);
  const skips = useSkipsStore((s) => s.today);
  const stripBalance = useStripsStore((s) => s.balance);
  const profile = useSettingsStore((s) => s.settings.profile);
  const todayKey = useTodayKey();
  const frequency = useSettingsStore((s) => s.settings.frequency);
  const patterns = usePatternsStore((s) => s.patterns);
  const active = usePatternsStore((s) => s.active);
  const { period, periodReadings, periodStats, monthStats } = useDashboardStore();

  useFocusEffect(
    useCallback(() => {
      useDashboardStore
        .getState()
        .reload()
        .catch((error: unknown) => {
          logError('dashboard.load', error);
          toast.error('Não foi possível atualizar o painel.');
        });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  // Estável entre renders para o gráfico não recalcular as escalas à toa.
  const range = useMemo(() => getPeriodRange(period, startOfDay(todayKey)), [period, todayKey]);

  const lastReading = recent[0] ?? null;
  // Alertas do padrão em que a última leitura foi feita (ou o ativo).
  const lastPattern = (lastReading && patterns.find((p) => p.id === lastReading.patternId)) || active;

  const cycle = useMemo(() => {
    if (!frequency) return null;
    const tomorrowKey = addDays(todayKey, 1);
    // Na virada do dia, os stores ainda têm os dados de ontem por um instante.
    const todaySkips = skips.filter((s) => s.dateKey === todayKey);
    const progress = getDayProgress(
      getDayMoments(frequency, todayKey),
      today.filter((r) => toDateKey(r.timestamp) === todayKey).map((r) => r.context),
      todaySkips.map((s) => s.context),
    );
    // Cada momento pulado mostra a nota do seu registro (na ordem em que foram pulados).
    const unusedSkips = [...todaySkips];
    const skipFor = (context: MealContext) => {
      const index = unusedSkips.findIndex((s) => s.context === context);
      return index >= 0 ? unusedSkips.splice(index, 1)[0] : undefined;
    };
    const day = getScheduleCycleDay(frequency, todayKey);
    const plan = day === 'A' ? frequency.dayA : day === 'B' ? frequency.dayB : undefined;
    const tomorrowDay = getScheduleCycleDay(frequency, tomorrowKey);
    const tomorrowMoments = getDayMoments(frequency, tomorrowKey);
    return {
      title: FREQUENCY_LABELS[frequency.mode],
      todayTag: day ? `Hoje: ${plan?.label ?? `Dia ${day}`} - ${progress.total}x` : undefined,
      moments: progress.moments.map((m) => {
        const skip = m.skipped ? skipFor(m.context) : undefined;
        return {
          context: m.context,
          label: READING_CONTEXTS[m.context].label,
          time: m.time,
          status: m.done ? ('done' as const) : skip ? ('skipped' as const) : ('pending' as const),
          skip: skip && { id: skip.id, note: skip.note },
        };
      }),
      done: progress.done,
      total: progress.total,
      tomorrow:
        tomorrowMoments.length === 0
          ? 'Amanhã: dia de descanso'
          : `Amanhã: ${tomorrowDay ? `Dia ${tomorrowDay} · ` : ''}${tomorrowMoments.map((m) => READING_CONTEXTS[m.context].label).join(', ')}`,
    };
  }, [frequency, today, skips, todayKey]);

  return {
    profileName: profile?.name,
    todayKey,
    pregnancy: getProfilePregnancy(profile, todayKey),
    patternName: active?.name,
    lastReading,
    lastAlerts: lastPattern?.alerts,
    monthStats,
    recentReadings: recent.slice(0, RECENT_ON_HOME),
    cycle,
    stripBalance,
    curve: {
      period,
      periodOptions: CHART_PERIODS.map((p) => ({ value: p, label: getPeriodLabel(p, startOfDay(todayKey)) })),
      setPeriod: (p: ChartPeriod) =>
        useDashboardStore
          .getState()
          .setPeriod(p)
          .catch((error: unknown) => {
            logError('dashboard.period', error);
            toast.error('Não foi possível carregar esse período.');
          }),
      range,
      readings: periodReadings,
      stats: periodStats,
      target: active ? getTargetForContext(active, 'fasting') : {},
    },
  };
}
