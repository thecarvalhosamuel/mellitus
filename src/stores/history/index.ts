import { create } from 'zustand';

import { readingsRepository } from '@/database/repositories/readings';
import { skippedMomentsRepository } from '@/database/repositories/skippedMoments';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { monthKeyOf, type MonthKey } from '@/shared/utils/history';

type HistoryState = {
  month: MonthKey;
  /** Só as leituras do mês selecionado (DESIGN.md §13.2: nunca tudo em memória). */
  readings: GlucoseReading[];
  /** Medições puladas (com nota) do mês selecionado. */
  skips: SkippedMoment[];
  /** Meses com leituras, para o seletor. */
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
  months: [],
  loaded: false,

  async selectMonth(month) {
    set({ month });
    await get().reload();
  },

  async reload() {
    const { year, month } = get().month;
    const [readings, skips, months] = await Promise.all([
      readingsRepository.listByMonth(year, month, { order: 'desc' }),
      skippedMomentsRepository.listByMonth(year, month),
      readingsRepository.countByMonth(),
    ]);
    // Ignora a resposta se o usuário trocou de mês enquanto carregava.
    if (get().month.year === year && get().month.month === month) set({ readings, skips, months, loaded: true });
  },
}));
