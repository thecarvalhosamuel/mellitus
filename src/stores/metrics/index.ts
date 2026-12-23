import { create } from 'zustand';

import { hypoEpisodesRepository } from '@/database/repositories/hypoEpisodes';
import { readingsRepository } from '@/database/repositories/readings';
import { skippedMomentsRepository } from '@/database/repositories/skippedMoments';
import type { DateRange, MetricsInput, MetricsPeriod, MetricsRange } from '@/shared/types/metrics';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { clampRange, getMetricsRange, getPreviousRange } from '@/shared/utils/comparison';
import { toDateKey } from '@/shared/utils/date';

type LoadedRange = { readings: GlucoseReading[]; skips: SkippedMoment[]; episodes: HypoEpisode[] };

type MetricsState = {
  period: MetricsPeriod;
  /** Dados do período selecionado; null enquanto carrega ou se a consulta falhou. */
  data: MetricsInput | null;
  failed: boolean;
  setPeriod(period: MetricsPeriod): Promise<void>;
  reload(): Promise<void>;
  clear(): void;
  /** Dados de qualquer intervalo, sem mexer no estado (laudo e planilha). */
  fetchRange(range: MetricsRange, loaded?: LoadedRange): Promise<MetricsInput>;
};

const listReadings = ({ from, to }: DateRange) => readingsRepository.listRange(from.toISOString(), to.toISOString());

async function loadInput(range: MetricsRange, now: Date, loaded?: LoadedRange): Promise<MetricsInput> {
  const current = clampRange(range, now);
  const [readings, previousReadings, skips, episodes, firstReadingAt] = await Promise.all([
    loaded?.readings ?? listReadings(current),
    listReadings(getPreviousRange(range, now)),
    loaded?.skips ?? skippedMomentsRepository.listRange(toDateKey(current.from), toDateKey(current.to)),
    loaded?.episodes ?? hypoEpisodesRepository.listRange(current.from.toISOString(), current.to.toISOString()),
    readingsRepository.getFirstTimestamp(),
  ]);
  return { range, readings, previousReadings, skips, episodes, firstReadingAt, now };
}

/** Só a carga mais recente pode gravar no estado: as anteriores chegam atrasadas e são descartadas. */
let latestLoad = 0;

export const useMetricsStore = create<MetricsState>()((set, get) => ({
  period: 'last-30',
  data: null,
  failed: false,

  async setPeriod(period) {
    if (period === get().period) return;
    set({ period, data: null });
    await get().reload();
  },

  async reload() {
    const load = ++latestLoad;
    const now = new Date();
    set({ failed: false });
    try {
      const data = await loadInput(getMetricsRange(get().period, now), now);
      if (load === latestLoad) set({ data });
    } catch (error) {
      if (load !== latestLoad) return;
      set({ data: null, failed: true });
      throw error;
    }
  },

  clear() {
    latestLoad += 1;
    set({ data: null, failed: false });
  },

  fetchRange: (range, loaded) => loadInput(range, new Date(), loaded),
}));
