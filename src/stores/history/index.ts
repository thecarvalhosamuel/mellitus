import { create } from 'zustand';

import { hypoEpisodesRepository } from '@/database/repositories/hypoEpisodes';
import { readingsRepository } from '@/database/repositories/readings';
import { skippedMomentsRepository } from '@/database/repositories/skippedMoments';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { monthKeyOf, type MonthKey } from '@/shared/utils/history';

type HistoryState = {
  month: MonthKey;
  /** Só as leituras do mês selecionado (DESIGN.md §13.2: nunca tudo em memória). */
  readings: GlucoseReading[];
  /** Medições puladas (com nota) do mês selecionado. */
  skips: SkippedMoment[];
  /** Hipos sem medição do mês selecionado. */
  episodes: HypoEpisode[];
  /** Meses com leituras ou hipos sem medição, para o seletor. */
  months: { month: string; total: number }[];
  loaded: boolean;
  selectMonth(month: MonthKey): Promise<void>;
  /** Recarrega o mês atual e a lista de meses (após registrar, editar ou excluir). */
  reload(): Promise<void>;
};

export const useHistoryStore = create<HistoryState>()((set, get) => ({
  month: monthKeyOf(new Date()),
  readings: [],
  skips: [],
  episodes: [],
  months: [],
  loaded: false,

  async selectMonth(month) {
    set({ month });
    await get().reload();
  },

  async reload() {
    const { year, month } = get().month;
    const from = new Date(year, month - 1, 1).toISOString();
    const to = new Date(year, month, 1).toISOString();
    const [readings, skips, episodes, counts, episodeMonths] = await Promise.all([
      readingsRepository.listByMonth(year, month, { order: 'desc' }),
      skippedMomentsRepository.listByMonth(year, month),
      hypoEpisodesRepository.listRange(from, to),
      readingsRepository.countByMonth(),
      hypoEpisodesRepository.listMonths(),
    ]);
    const known = new Set(counts.map((c) => c.month));
    const months = [...counts, ...episodeMonths.filter((m) => !known.has(m)).map((m) => ({ month: m, total: 0 }))];
    // Ignora a resposta se o usuário trocou de mês enquanto carregava.
    if (get().month.year === year && get().month.month === month) {
      set({ readings, skips, episodes, months, loaded: true });
    }
  },
}));
