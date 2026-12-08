import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';

import { skippedMomentsRepository } from '@/database/repositories/skippedMoments';
import type { MealContext } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { toDateKey } from '@/shared/utils/date';
import { normalizeSkipNote, validateSkipNote } from '@/shared/utils/skip';
import { useHistoryStore } from '@/stores/history';

/** Mantém o histórico em sincronia (só se já estiver carregado). */
function refreshHistory() {
  const history = useHistoryStore.getState();
  if (history.loaded) void history.reload().catch(() => undefined);
}

type SkipsState = {
  /** Medições de hoje que a pessoa pulou (com nota). */
  today: SkippedMoment[];
  load(): Promise<void>;
  /** Pula a medição do momento hoje. A nota é obrigatória; sem ela, nada é gravado. */
  skip(context: MealContext, note: string): Promise<SkippedMoment>;
  /** Troca a nota de uma medição pulada (de qualquer dia). A nota continua obrigatória. */
  updateNote(id: string, note: string): Promise<void>;
  /** Desfaz o "pular" (ou exclui do histórico): o momento volta a ficar pendente. */
  undo(id: string): Promise<void>;
  /** Medições puladas dos dias de [from, to), sob demanda (laudo e planilha). */
  listRange(from: Date, to: Date): Promise<SkippedMoment[]>;
};

export const useSkipsStore = create<SkipsState>()((set, get) => ({
  today: [],

  async load() {
    set({ today: await skippedMomentsRepository.listForDay(toDateKey(new Date())) });
  },

  async skip(context, note) {
    const error = validateSkipNote(note);
    if (error) throw new Error(error);
    const now = new Date();
    const skip: SkippedMoment = {
      id: randomUUID(),
      dateKey: toDateKey(now),
      context,
      note: normalizeSkipNote(note),
      createdAt: now.toISOString(),
    };
    const previous = get().today;
    set({ today: [...previous, skip] });
    try {
      await skippedMomentsRepository.create(skip);
      refreshHistory();
      return skip;
    } catch (failure) {
      set({ today: previous });
      throw failure;
    }
  },

  async updateNote(id, note) {
    const error = validateSkipNote(note);
    if (error) throw new Error(error);
    const text = normalizeSkipNote(note);
    const previous = get().today;
    set({ today: previous.map((s) => (s.id === id ? { ...s, note: text } : s)) });
    try {
      await skippedMomentsRepository.updateNote(id, text);
      refreshHistory();
    } catch (failure) {
      set({ today: previous });
      throw failure;
    }
  },

  async undo(id) {
    const previous = get().today;
    set({ today: previous.filter((s) => s.id !== id) });
    try {
      await skippedMomentsRepository.remove(id);
      refreshHistory();
    } catch (failure) {
      set({ today: previous });
      throw failure;
    }
  },

  listRange(from, to) {
    return skippedMomentsRepository.listRange(toDateKey(from), toDateKey(to));
  },
}));
