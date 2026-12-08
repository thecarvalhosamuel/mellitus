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

/** Intervalo [início, fim) de um dia local em ISO, para consultar as leituras do dia. */
export function dayBoundsIso(dateKey: string): [string, string] {
  const [y, m, d] = dateKey.split('-').map(Number);
  return [new Date(y, m - 1, d).toISOString(), new Date(y, m - 1, d + 1).toISOString()];
}

/**
 * Dia mais antigo aceito: `MAX_BACKDATE_DAYS` atrás ou, na edição de uma leitura
 * mais antiga que isso, o dia original dela (`keepKey`).
 */
export function oldestDateKey(now: Date = new Date(), keepKey?: string): string {
  const limit = addDays(toDateKey(now), -MAX_BACKDATE_DAYS);
  return keepKey && keepKey < limit ? keepKey : limit;
}

/** Limites do seletor de dia: do dia mais antigo aceito até hoje. */
export function getDateStepLimits(dateKey: string, now: Date = new Date(), keepKey?: string) {
  return {
    canGoBack: dateKey > oldestDateKey(now, keepKey),
    canGoForward: dateKey < toDateKey(now),
  };
}

/** Dia anterior/seguinte, sem passar de hoje nem do dia mais antigo aceito. */
export function stepDateKey(dateKey: string, delta: 1 | -1, now: Date = new Date(), keepKey?: string): string {
  const today = toDateKey(now);
  const oldest = oldestDateKey(now, keepKey);
  const next = addDays(dateKey, delta);
  if (next > today) return today;
  if (next < oldest) return oldest;
  return next;
}

/** Mensagem de erro do momento escolhido, ou `undefined` se ele serve. */
export function validateReadingMoment(
  dateKey: string,
  time: string,
  now: Date = new Date(),
  keepKey?: string,
): string | undefined {
  const when = combineDateAndTime(dateKey, time);
  // Tolerância de 1 min: o horário mostrado arredonda para baixo.
  if (when.getTime() > now.getTime() + 60_000) return 'Esse horário ainda não chegou. Escolha um momento que já passou.';
  if (dateKey < oldestDateKey(now, keepKey)) {
    return `Registros manuais vão até ${MAX_BACKDATE_DAYS} dias atrás. Para mais antigos, use a importação.`;
  }
  return undefined;
}
