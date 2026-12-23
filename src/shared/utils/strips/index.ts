import { LOW_STRIPS_THRESHOLD, STRIP_QUANTITY_MAX, STRIP_QUANTITY_MIN } from '@/shared/constants/strips';
import type { StripEntry, StripEntryInput, StripLevel, StripLot, StripStock } from '@/shared/types/strips';
import { toDateKey } from '@/shared/utils/date';
import { combineDateAndTime, dayBounds, toTimeString, validateNotFuture } from '@/shared/utils/readingTime';

/** Dia da primeira caixa cadastrada (perdas não podem ser anteriores a ele). */
export function getFirstPackDate(entries: StripEntry[]): string | undefined {
  return entries
    .filter((e) => e.kind === 'pack')
    .map((e) => e.dateKey)
    .sort()[0];
}

const MINUTE_MS = 60_000;

/**
 * Instante (ms) em que o registro passa a valer: a data e o horário informados.
 * Registros antigos não têm horário. Com a data do próprio dia do cadastro, vale a
 * hora do cadastro. Com data retroativa, a caixa vale desde o começo do dia e a
 * perda entra no fim dele (sempre depois da caixa).
 */
export function getEntryTime({ kind, dateKey, time: chosen, createdAt }: StripEntry): number {
  if (chosen !== undefined) return combineDateAndTime(dateKey, chosen).getTime();
  const isPack = kind === 'pack';
  if (toDateKey(createdAt) === dateKey) {
    const time = Date.parse(createdAt);
    // Medições com horário escolhido não têm segundos: a caixa vale desde o começo do minuto.
    return isPack ? Math.floor(time / MINUTE_MS) * MINUTE_MS : time;
  }
  const [start, end] = dayBounds(dateKey);
  return isPack ? start.getTime() : end.getTime() - 1;
}

/** "HH:mm" mostrado na edição; em registros antigos, a hora a partir da qual eles contam. */
export const getShownTime = (entry: StripEntry): string => toTimeString(new Date(getEntryTime(entry)));

/** Na edição, a data e a hora só são regravadas (e conferidas) se a pessoa mexeu nelas. */
export function isMomentChanged(draft: { dateKey: string; time: string }, original?: StripEntry): boolean {
  return !original || draft.dateKey !== original.dateKey || draft.time !== getShownTime(original);
}

/** Instante (ms) da primeira caixa: o controle começa nele. */
export function getStripStart(entries: StripEntry[]): number | undefined {
  const times = entries.filter((e) => e.kind === 'pack').map(getEntryTime);
  return times.length > 0 ? Math.min(...times) : undefined;
}

/**
 * Mensagem de erro da data e hora escolhidas, ou `undefined` se elas servem.
 * Uma perda antes da primeira caixa não teria efeito no saldo.
 */
export function validateStripMoment(
  { kind, dateKey, time }: Pick<StripEntryInput, 'kind' | 'dateKey'> & { time: string },
  entries: StripEntry[],
  now: Date = new Date(),
): string | undefined {
  const futureError = validateNotFuture(dateKey, time, now);
  if (futureError) return futureError;
  const start = kind === 'pack' ? undefined : getStripStart(entries);
  if (start === undefined || combineDateAndTime(dateKey, time).getTime() >= start) return undefined;
  return `Sua primeira caixa começa a contar às ${toTimeString(new Date(start))} deste dia. Escolha um horário a partir daí.`;
}

type StockEvent = { at: number; added?: StripLot; spent: number };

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
 * `measuredAt` são os instantes (ISO) das medições manuais. Anda em ordem de data e
 * hora: cada caixa só paga o que veio depois dela. Nunca fica negativo: se a
 * pessoa mediu mais do que tinha cadastrado, a diferença não é cobrada da próxima
 * caixa. Supõe que a caixa que vence antes é usada antes; o que vence sai do saldo.
 */
export function getStripStock(
  entries: StripEntry[],
  measuredAt: string[],
  todayKey: string = toDateKey(new Date()),
): StripStock | null {
  const start = getStripStart(entries);
  if (start === undefined) return null;

  const events: StockEvent[] = [
    ...entries.map((entry): StockEvent => {
      const at = getEntryTime(entry);
      const { kind, quantity, expiresOn } = entry;
      return kind === 'pack' ? { at, added: { quantity, expiresOn }, spent: 0 } : { at, spent: quantity };
    }),
    ...measuredAt.map((instant): StockEvent => ({ at: Date.parse(instant), spent: 1 })),
  ]
    .filter(({ at }) => at >= start)
    // No mesmo instante, a caixa entra antes dos gastos.
    .sort((a, b) => a.at - b.at || Number(b.added !== undefined) - Number(a.added !== undefined));

  let lots: StripLot[] = [];
  const expired: StripLot[] = [];
  const expireUntil = (dateKey: string) => {
    const split = splitExpired(lots, dateKey);
    expired.push(...split.expired);
    lots = split.valid;
  };
  for (const { at, added, spent } of events) {
    expireUntil(toDateKey(new Date(at)));
    if (added) lots = [...lots, added].sort(byExpiry);
    lots = consumeStrips(lots, spent);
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
