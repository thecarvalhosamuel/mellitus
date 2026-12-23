import { GLUCOSE_STATUS } from '@/shared/constants/glucose';
import { FEW_READINGS, MIN_SAMPLE } from '@/shared/constants/metrics';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import type { DateRange, Metrics } from '@/shared/types/metrics';
import type { GlucoseReading } from '@/shared/types/reading';
import { buildComparisonRows, type ComparisonRow } from '@/shared/utils/comparison';
import { formatTime } from '@/shared/utils/format';
import { formatEpisodeCount } from '@/shared/utils/hypoEpisode';
import { formatMomentCounts, MEAL_GROUP_LABELS, METRICS_NOTES } from '@/shared/utils/metrics/format';

import { formatSheetDate, type SpreadsheetCell } from '.';

/** Larguras das colunas da aba "Métricas". */
export const METRICS_WIDTHS = [30, 16, 16, 16, 16, 12, 12, 12, 24];

// Os números vão sem unidade na célula: a unidade fica no rótulo.
const SUMMARY_LABELS: Record<ComparisonRow['key'], string> = {
  tir: 'Leituras no alvo (%)',
  mean: 'Média (mg/dL)',
  sd: 'Variabilidade (± mg/dL)',
  cv: 'Coeficiente de variação (%)',
  min: 'Mínima (mg/dL)',
  max: 'Máxima (mg/dL)',
  hypos: 'Hipos',
  count: 'Medições',
};

const percent = (share: number) => Math.round(share * 100);
const valueOrText = (value: number | null, text: string): SpreadsheetCell => value ?? (text === FEW_READINGS ? text : null);
const sampled = (value: number | null, sample: number): SpreadsheetCell =>
  value === null || sample === 0 ? null : sample < MIN_SAMPLE ? FEW_READINGS : Math.round(value);

function rangeText({ from, to }: DateRange): string {
  const last = new Date(to.getFullYear(), to.getMonth(), to.getDate() - 1);
  return `${formatSheetDate(from)} a ${formatSheetDate(last)}`;
}

const lastEvent = (label: string, reading: GlucoseReading | null): SpreadsheetCell[][] =>
  reading ? [[label, `${formatSheetDate(reading.timestamp)} ${formatTime(reading.timestamp)}`, reading.value]] : [];

/** Aba "Métricas": os mesmos números da tab, um bloco abaixo do outro. */
export function buildMetricsRows(metrics: Metrics): SpreadsheetCell[][] {
  const { stats, previousStats, moments, events, meals, regularity } = metrics;
  const { daysWithReadings, totalDays, perDay, skips } = regularity;

  return [
    ['Mellitus · Métricas'],
    ['Período', rangeText(metrics.range)],
    ['Período anterior', rangeText(metrics.previousRange)],
    [],
    ['Resumo', 'Atual', 'Anterior'],
    ...buildComparisonRows(stats, previousStats).map((row): SpreadsheetCell[] => [
      SUMMARY_LABELS[row.key],
      valueOrText(row.currentValue, row.current),
      valueOrText(row.previousValue, row.previous),
    ]),
    [],
    [
      'Por momento do dia',
      'Medições',
      'Média (mg/dL)',
      'Mínima (mg/dL)',
      'Máxima (mg/dL)',
      'Abaixo (%)',
      'No alvo (%)',
      'Acima (%)',
      'Fora no período anterior (%)',
    ],
    ...moments.map(({ context, stats: s, previousOutsideShare }): SpreadsheetCell[] => {
      const share = (value: number) => sampled(percent(value), s.tirCount);
      return [
        READING_CONTEXTS[context].label,
        s.count,
        sampled(s.mean, s.count),
        s.min?.value ?? null,
        s.max?.value ?? null,
        share(s.tir.below),
        s.tirCount === 0 ? 'Sem meta' : share(s.tir.inRange),
        share(s.tir.above),
        previousOutsideShare === null ? null : percent(previousOutsideShare),
      ];
    }),
    [],
    ['Hipos e hipers', 'Medições'],
    [GLUCOSE_STATUS['severe-hypo'].label, events.severeHypo],
    [GLUCOSE_STATUS.hypo.label, events.hypo],
    [GLUCOSE_STATUS['severe-hyper'].label, events.severeHyper],
    ...(events.unmeasuredHypos.length > 0 ? [['Hipos sem medição', formatEpisodeCount(events.unmeasuredHypos)]] : []),
    ...(events.lastHypo ? [['Momentos com hipo', formatMomentCounts(events.hypoMoments)]] : []),
    ...lastEvent('Última hipo (data, mg/dL)', events.lastHypo),
    ...(events.lastHyper ? [['Momentos com hiper', formatMomentCounts(events.hyperMoments)]] : []),
    ...lastEvent('Última hiper (data, mg/dL)', events.lastHyper),
    [],
    ['Efeito das refeições', 'Pares', 'Média (mg/dL)', 'Menor (mg/dL)', 'Maior (mg/dL)'],
    ...(meals.length > 0
      ? meals.map((m): SpreadsheetCell[] => [MEAL_GROUP_LABELS[m.group], m.pairs, sampled(m.mean, m.pairs), m.min, m.max])
      : [['Sem pares neste período']]),
    [],
    ['Regularidade'],
    ['Dias com registro', daysWithReadings],
    ['Dias considerados', totalDays],
    ['Medições por dia', perDay === null ? null : Math.round(perDay * 10) / 10],
    ['Medições puladas', skips.length],
    [],
    ['Como os números foram calculados'],
    ...Object.values(METRICS_NOTES).map((note) => [note]),
  ];
}
