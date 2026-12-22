import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { logError } from '@/services/errorLog';
import { useToast } from '@/shared/hooks/useToast';
import type { MetricsPeriod } from '@/shared/types/metrics';
import { buildComparisonRows, formatDateRange } from '@/shared/utils/comparison';
import { buildMetrics } from '@/shared/utils/metrics';
import { useMetricsStore } from '@/stores/metrics';

/** Métricas do período escolhido, recarregadas ao receber o foco (DESIGN.md §5.7). */
export function useMetrics() {
  const toast = useToast();
  const { period, data, failed } = useMetricsStore();

  const onError = (error: unknown) => {
    logError('metrics.load', error);
    toast.error('Não foi possível carregar as métricas.');
  };
  const reload = () => useMetricsStore.getState().reload().catch(onError);

  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const view = useMemo(() => {
    if (!data) return null;
    const metrics = buildMetrics(data);
    return {
      metrics,
      currentLabel: formatDateRange(metrics.range),
      previousLabel: formatDateRange(metrics.previousRange),
      rows: buildComparisonRows(metrics.stats, metrics.previousStats),
    };
  }, [data]);

  return {
    period,
    setPeriod: (value: MetricsPeriod) => useMetricsStore.getState().setPeriod(value).catch(onError),
    view,
    failed,
    reload,
  };
}
