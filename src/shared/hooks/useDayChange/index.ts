import { useEffect, useRef } from 'react';

import { logFailure } from '@/services/errorLog';
import { useTodayKey } from '@/shared/hooks/useTodayKey';
import { useDashboardStore } from '@/stores/dashboard';
import { useHistoryStore } from '@/stores/history';
import { useMetricsStore } from '@/stores/metrics';
import { useReadingsStore } from '@/stores/readings';
import { useSkipsStore } from '@/stores/skips';
import { useStripsStore } from '@/stores/strips';

/** Relê o que depende do dia. Os lembretes se reagendam sozinhos quando as leituras de hoje mudam. */
export async function refreshDay(): Promise<void> {
  const dashboard = useDashboardStore.getState();
  const history = useHistoryStore.getState();
  const metrics = useMetricsStore.getState();
  await Promise.all([
    useReadingsStore.getState().load(),
    useSkipsStore.getState().load(),
    // Validade e ritmo das fitas.
    useStripsStore.getState().load(),
    // As outras telas carregam ao receber o foco; aqui, só as que já foram abertas.
    dashboard.loaded && dashboard.reload(),
    history.loaded && history.reload(),
    metrics.data && metrics.reload(),
  ]);
}

/** Virou o dia com o app na memória: troca os dados de ontem pelos de hoje. */
export function useDayChange(): void {
  const todayKey = useTodayKey();
  const loadedFor = useRef(todayKey);

  useEffect(() => {
    if (loadedFor.current === todayKey) return;
    loadedFor.current = todayKey;
    void refreshDay().catch(logFailure('day.refresh'));
  }, [todayKey]);
}
