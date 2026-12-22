import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { useToast } from '@/shared/hooks/useToast';
import { buildComparisonRows, formatDateRange, rankMoments, type ComparisonPeriod } from '@/shared/utils/comparison';
import { computeStats } from '@/shared/utils/stats';
import { useComparisonStore } from '@/stores/comparison';

/** Período atual × anterior e ranking de momentos fora da meta (DESIGN.md §5.7). */
export function useComparePeriods() {
  const toast = useToast();
  const { period, data, failed } = useComparisonStore();

  const onError = () => toast.error('Não foi possível comparar os períodos.');
  const reload = () => useComparisonStore.getState().reload().catch(onError);

  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const comparison = useMemo(() => {
    if (!data) return null;
    const { current, previous } = data;
    return {
      currentLabel: formatDateRange(current.range),
      previousLabel: formatDateRange(previous.range),
      hasCurrent: current.readings.length > 0,
      hasPrevious: previous.readings.length > 0,
      rows: buildComparisonRows(computeStats(current.readings), computeStats(previous.readings)),
      moments: rankMoments(current.readings, previous.readings),
      hasTargets: current.readings.some((r) => r.status !== 'no-target'),
    };
  }, [data]);

  return {
    period,
    setPeriod: (value: ComparisonPeriod) => useComparisonStore.getState().setPeriod(value).catch(onError),
    comparison,
    failed,
    reload,
  };
}
