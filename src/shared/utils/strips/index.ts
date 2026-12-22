import { LOW_STRIPS_THRESHOLD, STRIP_QUANTITY_MAX, STRIP_QUANTITY_MIN } from '@/shared/constants/strips';
import type { StripEntry, StripLevel, StripUsage } from '@/shared/types/strips';

/** Dia da primeira caixa cadastrada: o controle começa nele. */
export function getFirstPackDate(entries: StripEntry[]): string | undefined {
  return entries
    .filter((e) => e.kind === 'pack')
    .map((e) => e.dateKey)
    .sort()[0];
}

/**
 * Fitas restantes, ou `null` se nenhuma caixa foi cadastrada.
 *
 * Anda dia a dia (entradas, depois gastos) e nunca fica negativo: se a pessoa mediu
 * mais do que tinha cadastrado, a diferença não é cobrada da próxima caixa.
 */
export function getStripBalance(entries: StripEntry[], usage: StripUsage[]): number | null {
  const start = getFirstPackDate(entries);
  if (start === undefined) return null;

  const days = new Map<string, { added: number; spent: number }>();
  const dayOf = (dateKey: string) => {
    const day = days.get(dateKey) ?? { added: 0, spent: 0 };
    days.set(dateKey, day);
    return day;
  };
  for (const entry of entries) dayOf(entry.dateKey)[entry.kind === 'pack' ? 'added' : 'spent'] += entry.quantity;
  for (const { dateKey, total } of usage) dayOf(dateKey).spent += total;

  return [...days.keys()]
    .filter((dateKey) => dateKey >= start)
    .sort()
    .reduce((balance, dateKey) => {
      const { added, spent } = dayOf(dateKey);
      return Math.max(0, balance + added - spent);
    }, 0);
}

export function getStripLevel(balance: number): StripLevel {
  if (balance <= 0) return 'empty';
  return balance <= LOW_STRIPS_THRESHOLD ? 'low' : 'ok';
}

/** "1 fita" / "30 fitas". */
export const formatStripCount = (count: number): string => `${count} ${count === 1 ? 'fita' : 'fitas'}`;

/** Mensagem de erro da quantidade, ou `undefined` se ela serve. */
export function validateStripQuantity(quantity: number | undefined): string | undefined {
  const valid =
    quantity !== undefined &&
    Number.isInteger(quantity) &&
    quantity >= STRIP_QUANTITY_MIN &&
    quantity <= STRIP_QUANTITY_MAX;
  return valid ? undefined : `Use uma quantidade entre ${STRIP_QUANTITY_MIN} e ${STRIP_QUANTITY_MAX}.`;
}
