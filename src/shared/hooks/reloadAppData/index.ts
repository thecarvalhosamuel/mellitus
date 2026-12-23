import { monthKeyOf } from '@/shared/utils/history';
import { computeStats } from '@/shared/utils/stats';
import { useDashboardStore } from '@/stores/dashboard';
import { useHistoryStore } from '@/stores/history';
import { useHypoEpisodesStore } from '@/stores/hypoEpisodes';
import { useImportStore } from '@/stores/import';
import { useMetricsStore } from '@/stores/metrics';
import { usePatternsStore } from '@/stores/patterns';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';
import { useSkipsStore } from '@/stores/skips';
import { useStripsStore } from '@/stores/strips';

/** Descarta o que está em memória e relê o banco, depois de apagar ou restaurar todos os dados. */
export async function reloadAppData(now: Date = new Date()): Promise<void> {
  useImportStore.getState().clear();
  useMetricsStore.getState().clear();
  // Início e Histórico recarregam ao receber o foco.
  useHistoryStore.setState({ month: monthKeyOf(now), readings: [], skips: [], episodes: [], months: [], loaded: false });
  useDashboardStore.setState({ periodReadings: [], periodStats: computeStats([]), monthStats: computeStats([]), loaded: false });
  await Promise.all([useSettingsStore.getState().load(), usePatternsStore.getState().load()]);
  await Promise.all([
    useReadingsStore.getState().load(),
    useSkipsStore.getState().load(),
    useHypoEpisodesStore.getState().load(),
    useStripsStore.getState().load(),
  ]);
}
