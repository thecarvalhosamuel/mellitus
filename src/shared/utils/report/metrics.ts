import { GLUCOSE_STATUS, TIR_GOAL } from '@/shared/constants/glucose';
import { FEW_READINGS, MIN_SAMPLE } from '@/shared/constants/metrics';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import type { ThemeColors } from '@/shared/theme/colors';
import type { Metrics } from '@/shared/types/metrics';
import { buildComparisonRows, formatDateRange } from '@/shared/utils/comparison';
import { formatGlucose, formatNumber, formatPercent, formatShortDate, formatVariability } from '@/shared/utils/format';
import {
  formatChange,
  formatEventForFile,
  formatMomentCounts,
  formatMomentMean,
  formatSample,
  formatSpread,
  MEAL_GROUP_LABELS,
  METRICS_NOTES,
} from '@/shared/utils/metrics/format';
import { formatEpisodeCount } from '@/shared/utils/hypoEpisode';
import type { Extreme } from '@/shared/utils/stats';

// Só números e rótulos fixos entram aqui: texto do usuário fica nas seções que o escapam.

const grid = (items: [label: string, value: string][]) =>
  `<div class="grid">${items
    .map(([label, value]) => `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`)
    .join('')}</div>`;

const table = (head: string[], rows: string[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows
    .map((cells) => `<tr>${cells.map((c) => `<td class="num">${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;

/** Resumo do período: números principais, distribuição e comparação com o período anterior. */
export function buildSummarySection(metrics: Metrics, colors: ThemeColors): string {
  const { stats, previousStats } = metrics;
  const withUnit = (text: string) => (text === FEW_READINGS || text === '—' ? text : `${text} mg/dL`);
  const extreme = (value: Extreme | null) =>
    value ? `${value.value} mg/dL · ${formatShortDate(value.timestamp)}` : '—';
  const inTarget = formatSample(stats.tir.inRange, stats.tirCount, formatPercent);

  const summary = grid([
    ['Medições', String(stats.count)],
    ['Leituras no alvo', stats.tirCount ? `${inTarget} (meta &gt; ${formatPercent(TIR_GOAL)})` : '—'],
    ['Média', withUnit(formatSample(stats.mean, stats.count, formatGlucose))],
    ['Variabilidade', withUnit(formatSample(stats.sd, stats.count, formatVariability))],
    ['Coeficiente de variação (CV)', formatSample(stats.cv, stats.count, formatPercent)],
    ['Mínima', extreme(stats.min)],
    ['Máxima', extreme(stats.max)],
  ]);
  if (stats.count === 0) return summary;

  const { below, inRange, above } = stats.tir;
  const distribution =
    stats.tirCount >= MIN_SAMPLE
      ? `<div class="tir">
        <div style="flex:${below};background:${colors.status.offTarget.base}"></div>
        <div style="flex:${inRange};background:${colors.status.inRange.base}"></div>
        <div style="flex:${above};background:${colors.status.offTarget.base}"></div>
      </div>
      <p class="muted">Abaixo da meta ${formatPercent(below)} · No alvo ${formatPercent(inRange)} · Acima da meta ${formatPercent(above)}</p>`
      : '';

  const comparison = table(
    ['', `Atual (${formatDateRange(metrics.range)})`, `Anterior (${formatDateRange(metrics.previousRange)})`, 'Diferença'],
    buildComparisonRows(stats, previousStats).map((r) => [r.label, `<strong>${r.current}</strong>`, r.previous, r.delta ?? '—']),
  );
  return `${summary}${distribution}<h3>Comparação com o período anterior</h3>${comparison}`;
}

/** Momentos do dia, hipos e hipers, refeições e regularidade. Vazia sem medições nem puladas. */
export function buildMetricsSection(metrics: Metrics, colors: ThemeColors): string {
  const { stats, moments, events, meals, regularity } = metrics;
  const { daysWithReadings, totalDays, perDay, skips } = regularity;
  if (stats.count === 0 && skips.length === 0) return '';

  const regularitySection = `<h3>Regularidade</h3>${grid([
    ['Dias com registro', `${daysWithReadings} de ${totalDays}`],
    ['Medições por dia', perDay === null ? '—' : formatNumber(perDay, 1)],
    ['Medições puladas', String(skips.length)],
  ])}`;
  if (stats.count === 0) return `<h2>Métricas</h2>${regularitySection}`;

  const momentRows = moments.map((m) => {
    const share = (value: number) => formatSample(value, m.stats.tirCount, formatPercent);
    const { below, inRange, above } = m.stats.tir;
    const target =
      m.stats.tirCount === 0
        ? ['Sem meta', '—', '—']
        : m.stats.tirCount < MIN_SAMPLE
          ? ['—', FEW_READINGS, '—']
          : [share(below), share(inRange), share(above)];
    return [
      READING_CONTEXTS[m.context].label,
      String(m.stats.count),
      formatMomentMean(m.stats),
      formatSpread(m.stats),
      ...target,
      m.previousOutsideShare === null ? '—' : formatPercent(m.previousOutsideShare),
    ];
  });

  const count = (value: number) =>
    value > 0 ? `<b style="color:${colors.status.danger.fg}">${value}</b>` : '0';
  const line = (title: string, last: Metrics['events']['lastHypo'], where: Metrics['events']['hypoMoments']) =>
    last ? `<p><strong>${title}:</strong> ${formatMomentCounts(where)}. Última: ${formatEventForFile(last)}</p>` : '';
  const unmeasured = events.unmeasuredHypos.length
    ? `<p><strong>Hipos sem medição:</strong> ${formatEpisodeCount(events.unmeasuredHypos)}</p>`
    : '';
  const hasEvents = events.lastHypo !== null || events.lastHyper !== null;
  const eventsSection = hasEvents
    ? `${grid([
        [GLUCOSE_STATUS['severe-hypo'].label, count(events.severeHypo)],
        [GLUCOSE_STATUS.hypo.label, count(events.hypo)],
        [GLUCOSE_STATUS['severe-hyper'].label, count(events.severeHyper)],
      ])}${line('Hipos', events.lastHypo, events.hypoMoments)}${line('Hipers', events.lastHyper, events.hyperMoments)}
      <p class="note">${METRICS_NOTES.events}</p>`
    : unmeasured
      ? ''
      : '<p class="muted">Nenhuma hipo ou hiper registrada neste período.</p>';

  const mealsSection = meals.length
    ? `${table(
        ['Quando', 'Pares', 'Variação média (mg/dL)', 'Menor', 'Maior'],
        meals.map((m) => [
          MEAL_GROUP_LABELS[m.group],
          String(m.pairs),
          formatSample(m.mean, m.pairs, formatChange),
          formatChange(m.min),
          formatChange(m.max),
        ]),
      )}<p class="note">${METRICS_NOTES.meals}</p>`
    : '<p class="muted">Sem medições antes e depois da mesma refeição neste período.</p>';

  return `<h2>Métricas</h2>
  <h3>Por momento do dia</h3>
  ${table(['Momento', 'Medições', 'Média', 'Mín–máx', 'Abaixo', 'No alvo', 'Acima', 'Fora da meta no período anterior'], momentRows)}
  <p class="note">Valores em mg/dL. ${METRICS_NOTES.sample}</p>
  <h3>Hipos e hipers</h3>
  ${eventsSection}${unmeasured}
  <h3>Efeito das refeições</h3>
  ${mealsSection}
  ${regularitySection}`;
}
