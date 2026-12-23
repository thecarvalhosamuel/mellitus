import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';

import { readingsRepository } from '@/database/repositories/readings';
import { stripsRepository } from '@/database/repositories/strips';
import { PACE_WINDOW_DAYS } from '@/shared/constants/strips';
import type { StripEntry, StripEntryInput, StripLot, StripPace } from '@/shared/types/strips';
import { addDays, toDateKey } from '@/shared/utils/date';
import { dayBounds } from '@/shared/utils/readingTime';
import { getStripPace } from '@/shared/utils/stripForecast';
import { getEntryTime, getStripStart, getStripStock, validateStripQuantity } from '@/shared/utils/strips';

type StripsState = {
  /** Caixas e perdas, da mais recente à mais antiga. */
  entries: StripEntry[];
  /** Instantes (ISO) das medições manuais desde a primeira caixa. */
  usage: string[];
  /** Fitas restantes; `null` sem nenhuma caixa cadastrada. */
  balance: number | null;
  /** O que resta de cada caixa, na ordem de uso. */
  lots: StripLot[];
  /** Fitas que venceram sem uso (já fora do saldo). */
  expired: StripLot[];
  /** Média recente de medições; `null` sem caixa cadastrada ou com poucos registros. */
  pace: StripPace | null;
  load(): Promise<void>;
  add(input: StripEntryInput): Promise<StripEntry>;
  update(id: string, input: StripEntryInput): Promise<void>;
  remove(id: string): Promise<void>;
};

const byNewest = (a: StripEntry, b: StripEntry) =>
  getEntryTime(b) - getEntryTime(a) || b.createdAt.localeCompare(a.createdAt);

const stockOf = (entries: StripEntry[], usage: string[]) =>
  getStripStock(entries, usage) ?? { balance: null, lots: [], expired: [] };

async function loadPace(): Promise<StripPace | null> {
  const todayKey = toDateKey(new Date());
  const [from] = dayBounds(addDays(todayKey, -PACE_WINDOW_DAYS));
  const [to] = dayBounds(todayKey);
  const [first, readings] = await Promise.all([
    stripsRepository.getFirstMeasuredAt(),
    readingsRepository.listRange(from.toISOString(), to.toISOString()),
  ]);
  return getStripPace(readings, first && toDateKey(first), todayKey);
}

function assertQuantity(input: StripEntryInput) {
  const error = validateStripQuantity(input.quantity);
  if (error) throw new Error(error);
}

export const useStripsStore = create<StripsState>()((set, get) => {
  /** Mostra na hora, grava e reverte se falhar. Depois relê as medições: a data inicial pode ter mudado. */
  const commit = async (entries: StripEntry[], write: () => Promise<void>) => {
    const { entries: previous, usage } = get();
    const next = [...entries].sort(byNewest);
    set({ entries: next, ...stockOf(next, usage) });
    try {
      await write();
    } catch (error) {
      set({ entries: previous, ...stockOf(previous, get().usage) });
      throw error;
    }
    // Já gravou: uma falha na releitura não pode parecer falha ao salvar.
    await get().load().catch(() => undefined);
  };

  return {
    entries: [],
    usage: [],
    balance: null,
    lots: [],
    expired: [],
    pace: null,

    async load() {
      const entries = (await stripsRepository.list()).sort(byNewest);
      const start = getStripStart(entries);
      const [usage, pace] =
        start === undefined
          ? [[], null]
          : await Promise.all([stripsRepository.listUsage(new Date(start).toISOString()), loadPace()]);
      set({ entries, usage, pace, ...stockOf(entries, usage) });
    },

    async add(input) {
      assertQuantity(input);
      const entry: StripEntry = { ...input, id: randomUUID(), createdAt: new Date().toISOString() };
      await commit([entry, ...get().entries], () => stripsRepository.create(entry));
      return entry;
    },

    async update(id, input) {
      assertQuantity(input);
      const current = get().entries.find((e) => e.id === id);
      if (!current) throw new Error('Registro de fitas não encontrado.');
      const updated = { ...current, ...input };
      await commit(
        get().entries.map((e) => (e.id === id ? updated : e)),
        () => stripsRepository.update(updated),
      );
    },

    async remove(id) {
      await commit(
        get().entries.filter((e) => e.id !== id),
        () => stripsRepository.remove(id),
      );
    },
  };
});
