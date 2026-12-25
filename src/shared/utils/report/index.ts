import { GLUCOSE_STATUS } from '@/shared/constants/glucose';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import type { ThemeColors } from '@/shared/theme/colors';
import type { Metrics } from '@/shared/types/metrics';
import type { ClinicalPattern } from '@/shared/types/pattern';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import type { Profile } from '@/shared/types/settings';
import { toDateKey } from '@/shared/utils/date';
import {
  formatDateKey,
  formatDayMonth,
  formatInsulin,
  formatLongDate,
  formatTargetRange,
  formatTime,
} from '@/shared/utils/format';
import { getStatusFamily, getTargetForContext } from '@/shared/utils/glucose';
import { describeEpisode, episodeLabel } from '@/shared/utils/hypoEpisode';
import { groupByDay, spansYears } from '@/shared/utils/history';
import { describeBedtimeTarget, getPostprandialTargets } from '@/shared/utils/pattern';
import { getProfilePregnancy } from '@/shared/utils/pregnancy';

import { buildChartSvg } from './chartSvg';
import { buildMetricsSection, buildSummarySection } from './metrics';

export type ReportInput = {
  /** Nome e, com diabetes gestacional, a gestação. */
  profile?: Profile;
  periodLabel: string;
  range: { from: Date; to: Date };
  generatedAt: Date;
  pattern: ClinicalPattern;
  readings: GlucoseReading[];
  /** Mesmas métricas da tab, calculadas para este período. */
  metrics: Metrics;
  /** Medições previstas que o paciente pulou, com a nota do motivo. */
  skips?: SkippedMoment[];
  /** Cores do tema claro (papel branco). */
  colors: ThemeColors;
};

/** Texto do usuário (notas, nomes) nunca entra cru no HTML. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Gestação no último dia do laudo (ou no dia em que foi gerado, se o período ainda não
 * terminou), para a idade gestacional corresponder às leituras de meses anteriores.
 */
function buildPregnancyLine({ profile, range, generatedAt }: ReportInput): string {
  const dateKey = toDateKey(new Date(Math.min(range.to.getTime() - 1, generatedAt.getTime())));
  const status = getProfilePregnancy(profile, dateKey);
  if (!status) return '';
  return `<p><strong>Gestação:</strong> ${status.age} em ${formatDateKey(dateKey)} · DPP ${status.estimated ? 'estimada ' : ''}${status.dueDate}</p>`;
}

const dash = (value: string) => (value === '' ? '—' : value);

/**
 * Laudo para levar à consulta (DESIGN.md §13.7): resumo do período, padrão e
 * médico, métricas, curva glicêmica e tabela de leituras. Sem hash, assinatura ou protocolo.
 */
export function buildReportHtml(input: ReportInput): string {
  const { colors, pattern } = input;
  const { stats } = input.metrics;
  const skips = input.skips ?? [];
  const withYear = spansYears(input.readings, skips, input.metrics.events.unmeasuredHypos);
  const formatDay = (iso: string) => (withYear ? formatDateKey(toDateKey(iso)) : formatDayMonth(iso));
  const days = groupByDay(input.readings, 'asc');
  const statusColor = (r: GlucoseReading) => {
    const family = getStatusFamily(r.status);
    return family === 'inRange' ? colors.text : colors.status[family].fg;
  };

  const doctor = pattern.medicalTeam
    ? `<p><strong>Médico(a):</strong> ${escapeHtml(pattern.medicalTeam.name)}${pattern.medicalTeam.crm ? ` · ${escapeHtml(pattern.medicalTeam.crm)}` : ''}${pattern.medicalTeam.specialty ? ` · ${escapeHtml(pattern.medicalTeam.specialty)}` : ''}</p>`
    : '';

  const rows = days
    .map((day) =>
      day.readings
        .map(
          (r, i) => `<tr>
            <td>${i === 0 ? formatDay(r.timestamp) : ''}</td>
            <td>${formatTime(r.timestamp)}</td>
            <td>${READING_CONTEXTS[r.context].label}</td>
            <td class="num" style="color:${statusColor(r)}"><strong>${r.value}</strong></td>
            <td>${dash(formatTargetRange(r.target))}</td>
            <td style="color:${statusColor(r)}">${GLUCOSE_STATUS[r.status].label}</td>
            <td>${r.insulinUnits !== undefined ? formatInsulin(r.insulinUnits, r.isCorrection) : '—'}</td>
            <td>${r.note ? escapeHtml(r.note) : ''}</td>
          </tr>`,
        )
        .join(''),
    )
    .join('');

  const skippedRows = groupByDay([], 'asc', skips)
    .map((day) =>
      day.skips
        .map(
          (s, i) => `<tr>
            <td>${i === 0 ? formatDay(s.createdAt) : ''}</td>
            <td>${formatTime(s.createdAt)}</td>
            <td>${READING_CONTEXTS[s.context].label}</td>
            <td>${escapeHtml(s.note)}</td>
          </tr>`,
        )
        .join(''),
    )
    .join('');

  const skippedSection = skips.length
    ? `<h2>Medições puladas</h2>
  <p class="muted">Medições previstas na rotina que não foram feitas, com o motivo anotado pelo paciente.</p>
  <table><thead><tr><th>Dia</th><th>Pulada às</th><th>Momento</th><th>Nota</th></tr></thead><tbody>${skippedRows}</tbody></table>`
    : '';

  // Da mais antiga para a mais recente, como as outras tabelas.
  const episodeRows = [...input.metrics.events.unmeasuredHypos]
    .reverse()
    .map(
      (e) => `<tr>
        <td>${formatDay(e.timestamp)}</td>
        <td>${formatTime(e.timestamp)}</td>
        <td style="color:${colors.status.danger.fg}">${episodeLabel(e)}</td>
        <td>${describeEpisode(e)}</td>
        <td>${e.note ? escapeHtml(e.note) : ''}</td>
      </tr>`,
    )
    .join('');

  const episodeSection = episodeRows
    ? `<h2>Hipos sem medição</h2>
  <p class="muted">Hipos percebidas pelo paciente sem um valor medido. Não entram na média nem no % no alvo.</p>
  <table><thead><tr><th>Dia</th><th>Hora</th><th>Tipo</th><th>Sinais</th><th>Nota</th></tr></thead><tbody>${episodeRows}</tbody></table>`
    : '';

  const chart = stats.count
    ? buildChartSvg(input.readings, getTargetForContext(pattern, 'fasting'), input.range, colors)
    : '<p class="muted">Sem medições no período.</p>';

  const postprandial = getPostprandialTargets(pattern)
    .map((p) => `${p.windowHours}h pós-refeição ${dash(formatTargetRange(p.target))}`)
    .join(' · ');

  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
  @page { margin: 18mm 14mm; }
  body { font-family: -apple-system, 'Helvetica Neue', Roboto, Arial, sans-serif; color: ${colors.text}; font-size: 11px; }
  h1 { color: ${colors.primary}; font-size: 20px; margin: 0; }
  h2 { font-size: 13px; margin: 18px 0 8px; border-bottom: 1px solid ${colors.cardBorder}; padding-bottom: 4px; }
  .muted { color: ${colors.textMuted}; }
  .grid { display: flex; flex-wrap: wrap; gap: 8px; }
  .metric { flex: 1 1 30%; background: ${colors.inset}; border-radius: 6px; padding: 8px; }
  .metric span { display: block; color: ${colors.textSecondary}; font-size: 10px; }
  .metric strong { font-size: 13px; }
  h3 { font-size: 11px; margin: 14px 0 6px; page-break-after: avoid; }
  p.note { color: ${colors.textMuted}; font-size: 9px; }
  .tir { display: flex; height: 8px; border-radius: 4px; overflow: hidden; margin-top: 10px; background: ${colors.track}; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 10px; color: ${colors.textSecondary}; border-bottom: 1px solid ${colors.cardBorder}; padding: 4px; }
  td { padding: 4px; border-bottom: 1px solid ${colors.divider}; vertical-align: top; }
  tr { page-break-inside: avoid; }
  .num { font-variant-numeric: tabular-nums; }
  footer { margin-top: 18px; color: ${colors.textMuted}; font-size: 9px; }
</style></head>
<body>
  <h1>Mellitus · Relatório de Glicemia</h1>
  <p>${input.profile?.name ? `<strong>${escapeHtml(input.profile.name)}</strong> · ` : ''}${escapeHtml(input.periodLabel)}</p>
  ${buildPregnancyLine(input)}

  <h2>Resumo do período</h2>
  ${buildSummarySection(input.metrics, colors)}

  <h2>Padrão de acompanhamento</h2>
  <p><strong>${escapeHtml(pattern.name)}</strong></p>
  <p>Jejum/pré-refeição ${dash(formatTargetRange(pattern.fasting))} · ${postprandial} · Ao deitar ${describeBedtimeTarget(pattern)} · Alertas: hipo &lt; ${pattern.alerts.hypo}, hiper &gt; ${pattern.alerts.hyper} (mg/dL)</p>
  ${doctor}

  ${buildMetricsSection(input.metrics, colors)}

  <h2>Curva glicêmica</h2>
  ${chart}

  <h2>Leituras</h2>
  ${
    stats.count
      ? `<table><thead><tr><th>Dia</th><th>Hora</th><th>Momento</th><th>mg/dL</th><th>Meta</th><th>Status</th><th>Insulina</th><th>Nota</th></tr></thead><tbody>${rows}</tbody></table>`
      : '<p class="muted">Sem medições no período.</p>'
  }
  ${episodeSection}
  ${skippedSection}

  <footer>
    Gerado no aparelho pelo Mellitus em ${formatLongDate(input.generatedAt)}, às ${formatTime(input.generatedAt)}.
    Registros feitos pelo próprio paciente; cada leitura mostra a meta vigente quando foi registrada.
    Este relatório apoia a consulta e não substitui avaliação médica.
  </footer>
</body></html>`;
}
