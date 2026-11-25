import { CONTEXT_FILTERS, type ContextFilter } from '@/shared/constants/readingContexts';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { toDateKey } from '@/shared/utils/date';

export type SortOrder = 'desc' | 'asc';

export function matchesFilter(reading: Pick<GlucoseReading, 'context'>, filter: ContextFilter): boolean {
  const contexts = CONTEXT_FILTERS.find((f) => f.value === filter)?.contexts ?? 'all';
  return contexts === 'all' || contexts.includes(reading.context);
}

/** Quantas leituras cada filtro mostraria (rótulos "Todos (42)", "Jejum (12)"…). */
export function countByFilter(readings: Pick<GlucoseReading, 'context'>[]): Record<ContextFilter, number> {
  return Object.fromEntries(
    CONTEXT_FILTERS.map((f) => [f.value, readings.filter((r) => matchesFilter(r, f.value)).length]),
  ) as Record<ContextFilter, number>;
}

/** Linha do histórico: uma leitura ou uma medição pulada (com nota). */
export type HistoryEntry =
  | { kind: 'reading'; id: string; time: string; reading: GlucoseReading }
  | { kind: 'skip'; id: string; time: string; skip: SkippedMoment };

export type DayGroup = {
  /** "YYYY-MM-DD" local. */
  dateKey: string;
  readings: GlucoseReading[];
  skips: SkippedMoment[];
  /** Leituras e medições puladas do dia, juntas pelo horário (pulada = quando foi pulada). */
  entries: HistoryEntry[];
};

/**
 * Agrupa por dia local, com dias e linhas na mesma ordem escolhida.
 * Medições puladas entram no dia delas, no horário em que foram puladas.
 */
export function groupByDay(
  readings: GlucoseReading[],
  order: SortOrder = 'desc',
  skips: SkippedMoment[] = [],
): DayGroup[] {
  const sign = order === 'desc' ? -1 : 1;
  const entries: (HistoryEntry & { dateKey: string })[] = [
    ...readings.map((reading) => ({
      kind: 'reading' as const,
      id: reading.id,
      time: reading.timestamp,
      reading,
      dateKey: toDateKey(reading.timestamp),
    })),
    ...skips.map((skip) => ({ kind: 'skip' as const, id: skip.id, time: skip.createdAt, skip, dateKey: skip.dateKey })),
  ];
  // Pelo dia primeiro (a pulada pertence ao dia do momento), depois pelo horário.
  entries.sort((a, b) => sign * (a.dateKey.localeCompare(b.dateKey) || Date.parse(a.time) - Date.parse(b.time)));

  const groups: DayGroup[] = [];
  for (const { dateKey, ...entry } of entries) {
    let last = groups[groups.length - 1];
    if (last?.dateKey !== dateKey) {
      last = { dateKey, readings: [], skips: [], entries: [] };
      groups.push(last);
    }
    last.entries.push(entry);
    if (entry.kind === 'reading') last.readings.push(entry.reading);
    else last.skips.push(entry.skip);
  }
  return groups;
}

export type MonthKey = { year: number; month: number };

export const monthKeyOf = (date: Date): MonthKey => ({ year: date.getFullYear(), month: date.getMonth() + 1 });

export const monthKeyToString = ({ year, month }: MonthKey) => `${year}-${String(month).padStart(2, '0')}`;

export function parseMonthKey(key: string): MonthKey {
  const [year, month] = key.split('-').map(Number);
  return { year, month };
}

/**
 * Opções do seletor de mês: o mês atual sempre aparece (mesmo vazio), seguido
 * dos meses com leituras, do mais recente ao mais antigo.
 */
export function buildMonthOptions(
  counts: { month: string; total: number }[],
  now: Date = new Date(),
): { key: string; total: number; isCurrent: boolean }[] {
  const current = monthKeyToString(monthKeyOf(now));
  const byKey = new Map(counts.map((c) => [c.month, c.total]));
  if (!byKey.has(current)) byKey.set(current, 0);
  return [...byKey.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, total]) => ({ key, total, isCurrent: key === current }));
}
