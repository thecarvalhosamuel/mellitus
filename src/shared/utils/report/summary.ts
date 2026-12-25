import { GLUCOSE_STATUS } from '@/shared/constants/glucose';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import type { ThemeColors } from '@/shared/theme/colors';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { getStatusFamily } from '@/shared/utils/glucose';
import { spansYears } from '@/shared/utils/history';
import { formatEpisodeMoment } from '@/shared/utils/hypoEpisode';
import { buildSummaryGrid, type SummaryCell } from '@/shared/utils/summaryGrid';

import { escapeHtml } from '.';

export type SummaryReportInput = {
  patientName?: string;
  readings: GlucoseReading[];
  skips?: SkippedMoment[];
  episodes?: HypoEpisode[];
  /** Cores do tema claro (papel branco). */
  colors: ThemeColors;
};

const ARROW = { up: '↑', down: '↓', none: '' } as const;

/** Valor com a seta de direção: a cor nunca é o único sinal. */
export const formatSummaryValue = (r: GlucoseReading) => `${r.value}${ARROW[GLUCOSE_STATUS[r.status].direction]}`;

/**
 * Versão resumida do laudo: título, nome do paciente e uma tabela com um dia
 * por linha ("dom 01/11") e um momento por coluna.
 */
export function buildSummaryReportHtml(input: SummaryReportInput): string {
  const { colors } = input;
  const withYear = spansYears(input.readings, input.skips, input.episodes);
  const grid = buildSummaryGrid(input.readings, input.skips, withYear);
  const color = (r: GlucoseReading) => {
    const family = getStatusFamily(r.status);
    return family === 'inRange' ? colors.text : colors.status[family].fg;
  };
  const cell = ({ readings, skipped }: SummaryCell) => {
    if (readings.length > 0) {
      return readings.map((r) => `<span style="color:${color(r)}">${formatSummaryValue(r)}</span>`).join(' / ');
    }
    return skipped ? '<span class="muted">Pulada</span>' : '';
  };

  const episodes = input.episodes?.length
    ? `<p><strong>Hipos sem medição:</strong> ${input.episodes.map((e) => formatEpisodeMoment(e, withYear)).join(' · ')}</p>`
    : '';

  const head = `<th>Dia</th>${grid.columns.map((c) => `<th>${READING_CONTEXTS[c].label}</th>`).join('')}`;
  const body = grid.rows
    .map((row) => `<tr><td class="day">${row.day}</td>${row.cells.map((c) => `<td>${cell(c)}</td>`).join('')}</tr>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
  @page { margin: 18mm 14mm; }
  body { font-family: -apple-system, 'Helvetica Neue', Roboto, Arial, sans-serif; color: ${colors.text}; font-size: 11px; }
  h1 { color: ${colors.primary}; font-size: 20px; margin: 0; }
  .muted { color: ${colors.textMuted}; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th { text-align: center; font-size: 10px; color: ${colors.textSecondary}; border-bottom: 1px solid ${colors.cardBorder}; padding: 4px; }
  td { text-align: center; padding: 5px 4px; border-bottom: 1px solid ${colors.divider}; font-variant-numeric: tabular-nums; font-weight: 600; }
  td.day { color: ${colors.textSecondary}; text-align: left; white-space: nowrap; }
  tr { page-break-inside: avoid; }
  p.legend { margin-top: 12px; font-size: 9px; }
</style></head>
<body>
  <h1>Mellitus · Relatório de Glicemia</h1>
  ${input.patientName ? `<p><strong>${escapeHtml(input.patientName)}</strong></p>` : ''}
  ${
    grid.rows.length
      ? `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
  <p class="legend muted">Valores em mg/dL · ↑ acima da meta · ↓ abaixo da meta</p>`
      : '<p class="muted">Sem medições no período.</p>'
  }
  ${episodes}
</body></html>`;
}
