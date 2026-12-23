import { addDays, toDateKey } from '@/shared/utils/date';

/** Até quantos dias para trás o registro manual aceita (para mais, use a importação). */
export const MAX_BACKDATE_DAYS = 30;

const pad = (n: number) => String(n).padStart(2, '0');

/** "HH:mm" local de uma data. */
export function toTimeString(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Dia local ("YYYY-MM-DD") + "HH:mm" → instante local. */
export function combineDateAndTime(dateKey: string, time: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
}

/** Intervalo [início, fim) de um dia local, para consultar o que foi registrado nele. */
export function dayBounds(dateKey: string): [Date, Date] {
  const [y, m, d] = dateKey.split('-').map(Number);
  return [new Date(y, m - 1, d), new Date(y, m - 1, d + 1)];
}

/**
 * Dia mais antigo aceito: `MAX_BACKDATE_DAYS` atrás ou, na edição de uma leitura
 * mais antiga que isso, o dia original dela (`keepKey`).
 */
export function oldestDateKey(now: Date = new Date(), keepKey?: string): string {
  const limit = addDays(toDateKey(now), -MAX_BACKDATE_DAYS);
  return keepKey && keepKey < limit ? keepKey : limit;
}

/** Mensagem de erro se o momento ainda não chegou, ou `undefined` se ele serve. */
export function validateNotFuture(dateKey: string, time: string, now: Date = new Date()): string | undefined {
  // Tolerância de 1 min: o horário mostrado arredonda para baixo.
  const isFuture = combineDateAndTime(dateKey, time).getTime() > now.getTime() + 60_000;
  return isFuture ? 'Esse horário ainda não chegou. Escolha um momento que já passou.' : undefined;
}

/** Mensagem de erro do momento escolhido, ou `undefined` se ele serve. */
export function validateReadingMoment(
  dateKey: string,
  time: string,
  now: Date = new Date(),
  keepKey?: string,
): string | undefined {
  const futureError = validateNotFuture(dateKey, time, now);
  if (futureError) return futureError;
  if (dateKey < oldestDateKey(now, keepKey)) {
    return `Registros manuais vão até ${MAX_BACKDATE_DAYS} dias atrás. Para mais antigos, use a importação.`;
  }
  return undefined;
}
