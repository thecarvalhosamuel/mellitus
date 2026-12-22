import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';

import { stripsRepository } from '@/database/repositories/strips';
import type { StripEntry, StripEntryInput, StripUsage } from '@/shared/types/strips';
import { getFirstPackDate, getStripBalance, validateStripQuantity } from '@/shared/utils/strips';

type StripsState = {
  /** Caixas e perdas, da mais recente à mais antiga. */
  entries: StripEntry[];
  /** Medições por dia desde a primeira caixa. */
  usage: StripUsage[];
  /** Fitas restantes; `null` sem nenhuma caixa cadastrada. */
  balance: number | null;
  load(): Promise<void>;
  add(input: StripEntryInput): Promise<StripEntry>;
  update(id: string, input: StripEntryInput): Promise<void>;
  remove(id: string): Promise<void>;
};

const byNewest = (a: StripEntry, b: StripEntry) =>
  b.dateKey.localeCompare(a.dateKey) || b.createdAt.localeCompare(a.createdAt);

function assertQuantity(input: StripEntryInput) {
  const error = validateStripQuantity(input.quantity);
  if (error) throw new Error(error);
}

export const useStripsStore = create<StripsState>()((set, get) => {
  /** Mostra na hora, grava e reverte se falhar. Depois relê as medições: a data inicial pode ter mudado. */
  const commit = async (entries: StripEntry[], write: () => Promise<void>) => {
    const { entries: previous, usage } = get();
    const next = [...entries].sort(byNewest);
    set({ entries: next, balance: getStripBalance(next, usage) });
    try {
      await write();
    } catch (error) {
      set({ entries: previous, balance: getStripBalance(previous, get().usage) });
      throw error;
    }
    // Já gravou: uma falha na releitura não pode parecer falha ao salvar.
    await get().load().catch(() => undefined);
  };

  return {
    entries: [],
    usage: [],
    balance: null,

    async load() {
      const entries = await stripsRepository.list();
      const start = getFirstPackDate(entries);
      const usage = start ? await stripsRepository.listUsage(start) : [];
      set({ entries, usage, balance: getStripBalance(entries, usage) });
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
