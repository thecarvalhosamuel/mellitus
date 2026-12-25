import { GLUCOSE_STATUS } from '@/shared/constants/glucose';
import { HYPO_SYMPTOMS } from '@/shared/constants/hypoSymptoms';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { formatTime } from '@/shared/utils/format';
import { spansYears } from '@/shared/utils/history';
import { episodeLabel, formatEpisodeMoment } from '@/shared/utils/hypoEpisode';
import { buildSummaryGrid } from '@/shared/utils/summaryGrid';

export type SpreadsheetCell = string | number | null;

/** Colunas da planilha de leituras (cabeçalho em pt-BR, ordem fixa). */
export const READING_COLUMNS = [
  { header: 'Data', width: 12 },
  { header: 'Hora', width: 7 },
  { header: 'Momento', width: 18 },
  { header: 'Glicemia (mg/dL)', width: 16 },
  { header: 'Meta mín (mg/dL)', width: 16 },
  { header: 'Meta máx (mg/dL)', width: 16 },
  { header: 'Status', width: 15 },
  { header: 'Insulina (UI)', width: 13 },
  { header: 'Correção', width: 10 },
  { header: 'Dia do ciclo', width: 12 },
  { header: 'Nota', width: 40 },
  { header: 'Origem', width: 11 },
] as const;

const pad = (n: number) => String(n).padStart(2, '0');

/** "24/10/2024" no horário local do aparelho. */
export function formatSheetDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/**
 * Leituras em linhas (cabeçalho incluso), em ordem cronológica. Números ficam
 * como número (o Excel/Sheets calcula em cima); vazio é célula vazia.
 */
export function buildReadingRows(readings: GlucoseReading[]): SpreadsheetCell[][] {
  const sorted = [...readings].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const rows = sorted.map((r): SpreadsheetCell[] => [
    formatSheetDate(r.timestamp),
    formatTime(r.timestamp),
    READING_CONTEXTS[r.context].label,
    r.value,
    r.target?.min ?? null,
    r.target?.max ?? null,
    GLUCOSE_STATUS[r.status].label,
    r.insulinUnits ?? null,
    r.insulinUnits !== undefined ? (r.isCorrection ? 'Sim' : 'Não') : null,
    r.cycleDay ?? null,
    r.note?.trim() || null,
    r.source === 'import' ? 'Importada' : 'Manual',
  ]);
  return [READING_COLUMNS.map((c) => c.header), ...rows];
}

/** Colunas da aba de medições puladas (separada para a aba de leituras continuar reimportável). */
export const SKIPPED_COLUMNS = [
  { header: 'Data', width: 12 },
  { header: 'Pulada às', width: 10 },
  { header: 'Momento', width: 18 },
  { header: 'Nota', width: 50 },
] as const;

/** "YYYY-MM-DD" → "24/10/2024". */
const dateKeyToSheet = (dateKey: string) => dateKey.split('-').reverse().join('/');

/** Medições puladas em linhas (cabeçalho incluso), em ordem cronológica. */
export function buildSkippedRows(skips: SkippedMoment[]): SpreadsheetCell[][] {
  const sorted = [...skips].sort(
    (a, b) => a.dateKey.localeCompare(b.dateKey) || Date.parse(a.createdAt) - Date.parse(b.createdAt),
  );
  const rows = sorted.map((s): SpreadsheetCell[] => [
    dateKeyToSheet(s.dateKey),
    formatTime(s.createdAt),
    READING_CONTEXTS[s.context].label,
    s.note,
  ]);
  return [SKIPPED_COLUMNS.map((c) => c.header), ...rows];
}

/** Colunas da aba de hipos sem valor medido. */
export const EPISODE_COLUMNS = [
  { header: 'Data', width: 12 },
  { header: 'Hora', width: 7 },
  { header: 'Tipo', width: 14 },
  { header: 'Sintomas', width: 40 },
  { header: 'Precisou de ajuda', width: 18 },
  { header: 'Aparelho mostrou “Lo”', width: 22 },
  { header: 'Nota', width: 40 },
] as const;

/** Hipos sem medição em linhas (cabeçalho incluso), em ordem cronológica. */
export function buildEpisodeRows(episodes: HypoEpisode[]): SpreadsheetCell[][] {
  const sorted = [...episodes].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const rows = sorted.map((e): SpreadsheetCell[] => [
    formatSheetDate(e.timestamp),
    formatTime(e.timestamp),
    episodeLabel(e),
    e.symptoms.map((s) => HYPO_SYMPTOMS[s].label).join(', ') || null,
    e.neededHelp ? 'Sim' : 'Não',
    e.meterLow ? 'Sim' : 'Não',
    e.note ?? null,
  ]);
  return [EPISODE_COLUMNS.map((c) => c.header), ...rows];
}

/**
 * Versão resumida da planilha: título, nome do paciente e um dia por linha
 * ("dom 01/11") com um momento por coluna. Vários valores no mesmo momento ficam "120 / 135".
 */
export function buildSummaryRows(
  readings: GlucoseReading[],
  skips: SkippedMoment[],
  patientName?: string,
  episodes: HypoEpisode[] = [],
): SpreadsheetCell[][] {
  const withYear = spansYears(readings, skips, episodes);
  const grid = buildSummaryGrid(readings, skips, withYear);
  const rows = grid.rows.map(({ day, cells }): SpreadsheetCell[] => [
    day,
    ...cells.map(({ readings: list, skipped }): SpreadsheetCell => {
      if (list.length === 1) return list[0].value;
      if (list.length > 1) return list.map((r) => r.value).join(' / ');
      return skipped ? 'Pulada' : null;
    }),
  ]);
  return [
    ['Mellitus · Relatório de Glicemia'],
    ...(patientName ? [[patientName]] : []),
    [],
    ['Dia', ...grid.columns.map((c) => READING_CONTEXTS[c].label)],
    ...rows,
    ...(episodes.length > 0 ? [[], ['Hipos sem medição'], ...episodes.map((e) => [formatEpisodeMoment(e, withYear)])] : []),
  ];
}
