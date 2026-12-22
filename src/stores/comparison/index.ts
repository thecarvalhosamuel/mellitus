import { create } from 'zustand';

import { readingsRepository } from '@/database/repositories/readings';
import type { GlucoseReading } from '@/shared/types/reading';
import { getComparisonRanges, type ComparisonPeriod, type DateRange } from '@/shared/utils/comparison';

type ComparisonSide = { range: DateRange; readings: GlucoseReading[] };

type ComparisonState = {
  period: ComparisonPeriod;
  /** Dados do período selecionado; null enquanto carrega ou se a consulta falhou. */
  data: { current: ComparisonSide; previous: ComparisonSide } | null;
  failed: boolean;
  setPeriod(period: ComparisonPeriod): Promise<void>;
  reload(): Promise<void>;
  clear(): void;
};

export const useComparisonStore = create<ComparisonState>()((set, get) => ({
  period: 'last-30',
  data: null,
  failed: false,

  async setPeriod(period) {
    if (period === get().period) return;
    set({ period, data: null });
    await get().reload();
  },

  async reload() {
    const period = get().period;
    const { current, previous } = getComparisonRanges(period);
    const load = async (range: DateRange): Promise<ComparisonSide> => ({
      range,
      readings: await readingsRepository.listRange(range.from.toISOString(), range.to.toISOString()),
    });
    set({ failed: false });
    try {
      const [currentSide, previousSide] = await Promise.all([load(current), load(previous)]);
      if (get().period !== period) return; // trocou de período enquanto carregava
      set({ data: { current: currentSide, previous: previousSide } });
    } catch (error) {
      if (get().period !== period) return;
      set({ data: null, failed: true });
      throw error;
    }
  },

  clear: () => set({ data: null, failed: false }),
}));
