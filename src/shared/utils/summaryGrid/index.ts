import { MEAL_CONTEXTS } from '@/shared/constants/readingContexts';
import type { GlucoseReading, MealContext } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { groupByDay } from '@/shared/utils/history';

/** Célula da versão resumida: leituras do momento no dia e se ele foi pulado. */
export type SummaryCell = { readings: GlucoseReading[]; skipped: boolean };

export type SummaryGrid = {
  /** Momentos que aparecem no período, na ordem do dia (jejum → madrugada → outro). */
  columns: MealContext[];
  /** Uma linha por dia, em ordem cronológica; uma célula por coluna. */
  rows: SummaryRow[];
};

/** Linha do resumo: o dia ("dom 01/11") e as células dos momentos. */
export type SummaryRow = { day: string; cells: SummaryCell[] };

const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** "2026-11-01" → "dom 01/11" ou "dom 01/11/2026" (dia da semana pelo calendário local). */
export function formatSummaryDay(dateKey: string, withYear = false): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const weekday = WEEKDAYS_SHORT[new Date(year, month - 1, day).getDay()];
  return `${weekday} ${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)}${withYear ? `/${year}` : ''}`;
}

/**
 * Versão resumida do relatório: cada dia vira uma linha e cada momento uma
 * coluna. Só entram os momentos usados no período, para a tabela caber na folha.
 */
export function buildSummaryGrid(readings: GlucoseReading[], skips: SkippedMoment[] = [], withYear = false): SummaryGrid {
  const used = new Set<MealContext>([...readings.map((r) => r.context), ...skips.map((s) => s.context)]);
  const columns = MEAL_CONTEXTS.filter((c) => used.has(c));

  const rows = groupByDay(readings, 'asc', skips).map(
    (day): SummaryRow => ({
      day: formatSummaryDay(day.dateKey, withYear),
      cells: columns.map(
        (context): SummaryCell => ({
          readings: day.readings.filter((r) => r.context === context),
          skipped: day.skips.some((s) => s.context === context),
        }),
      ),
    }),
  );
  return { columns, rows };
}
