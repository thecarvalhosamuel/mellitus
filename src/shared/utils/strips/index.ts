import { LOW_STRIPS_THRESHOLD, STRIP_QUANTITY_MAX, STRIP_QUANTITY_MIN } from '@/shared/constants/strips';
import type { StripEntry, StripLevel, StripLot, StripStock, StripUsage } from '@/shared/types/strips';
import { toDateKey } from '@/shared/utils/date';

/** Dia da primeira caixa cadastrada: o controle começa nele. */
export function getFirstPackDate(entries: StripEntry[]): string | undefined {
  return entries
    .filter((e) => e.kind === 'pack')
    .map((e) => e.dateKey)
    .sort()[0];
}

/** Ordem de uso: o que vence antes; caixas sem validade por último. */
const byExpiry = (a: StripLot, b: StripLot) => (a.expiresOn ?? '9999').localeCompare(b.expiresOn ?? '9999');

/** Separa as caixas que já não valem em `dateKey`. */
export function splitExpired(lots: StripLot[], dateKey: string): { valid: StripLot[]; expired: StripLot[] } {
  const isExpired = ({ expiresOn }: StripLot) => expiresOn !== undefined && expiresOn < dateKey;
  return { valid: lots.filter((lot) => !isExpired(lot)), expired: lots.filter(isExpired) };
}

/** Gasta `amount` fitas na ordem das caixas; o que passar do estoque é ignorado. */
export function consumeStrips(lots: StripLot[], amount: number): StripLot[] {
  let left = amount;
  return lots.flatMap((lot) => {
    const used = Math.min(left, lot.quantity);
    left -= used;
    return used < lot.quantity ? [{ ...lot, quantity: lot.quantity - used }] : [];
  });
}

/**
 * Estoque em `todayKey`, ou `null` se nenhuma caixa foi cadastrada.
 *
 * Anda dia a dia (vencimentos, entradas, depois gastos) e nunca fica negativo: se a
 * pessoa mediu mais do que tinha cadastrado, a diferença não é cobrada da próxima
 * caixa. Supõe que a caixa que vence antes é usada antes; o que vence sai do saldo.
 */
export function getStripStock(
  entries: StripEntry[],
  usage: StripUsage[],
  todayKey: string = toDateKey(new Date()),
): StripStock | null {
  const start = getFirstPackDate(entries);
  if (start === undefined) return null;

  const days = new Map<string, { added: StripLot[]; spent: number }>();
  const dayOf = (dateKey: string) => {
    const day = days.get(dateKey) ?? { added: [], spent: 0 };
    days.set(dateKey, day);
    return day;
  };
  for (const { kind, dateKey, quantity, expiresOn } of entries) {
    if (kind === 'pack') dayOf(dateKey).added.push({ quantity, expiresOn });
    else dayOf(dateKey).spent += quantity;
  }
  for (const { dateKey, total } of usage) dayOf(dateKey).spent += total;

  let lots: StripLot[] = [];
  const expired: StripLot[] = [];
  const expireUntil = (dateKey: string) => {
    const split = splitExpired(lots, dateKey);
    expired.push(...split.expired);
    lots = split.valid;
  };
  for (const dateKey of [...days.keys()].filter((key) => key >= start).sort()) {
    expireUntil(dateKey);
    const { added, spent } = dayOf(dateKey);
    lots = consumeStrips([...lots, ...added].sort(byExpiry), spent);
  }
  expireUntil(todayKey);
  return { balance: lots.reduce((sum, lot) => sum + lot.quantity, 0), lots, expired };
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
