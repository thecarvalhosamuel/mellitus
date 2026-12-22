import { FEW_READINGS, MEAL_PAIR_MINUTES, MIN_SAMPLE } from '@/shared/constants/metrics';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import type { MealGroup, MomentCount } from '@/shared/types/metrics';
import type { GlucoseReading } from '@/shared/types/reading';
import { formatDayMonth, formatGlucose, formatReadingMoment, formatTime } from '@/shared/utils/format';
import type { PeriodStats } from '@/shared/utils/stats';

// Textos das métricas, iguais na tela, no PDF e na planilha.

/** Valor formatado, "poucas medições" com amostra pequena ou "—" sem medições. */
export function formatSample(value: number | null, sample: number, format: (value: number) => string): string {
  if (value === null || sample === 0) return '—';
  return sample < MIN_SAMPLE ? FEW_READINGS : format(value);
}

/** Variação com sinal: 42 → "+42", -8 → "−8". */
export function formatChange(value: number): string {
  const rounded = Math.round(value);
  if (rounded === 0) return '0';
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)}`;
}

export const formatReadings = (count: number) => `${count} ${count === 1 ? 'medição' : 'medições'}`;

export const formatPairs = (count: number) => `${count} ${count === 1 ? 'par' : 'pares'}`;

export const formatMomentMean = ({ mean, count }: PeriodStats) => formatSample(mean, count, formatGlucose);

/** "80–140", ou um valor só quando mínima e máxima são iguais. */
export function formatSpread({ min, max }: PeriodStats): string {
  if (!min || !max) return '—';
  return min.value === max.value ? String(min.value) : `${min.value}–${max.value}`;
}

/** "Madrugada (2) · Jejum (1)" */
export const formatMomentCounts = (moments: MomentCount[]) =>
  moments.map(({ context, count }) => `${READING_CONTEXTS[context].label} (${count})`).join(' · ');

/** "Ontem às 07:30 · 65 mg/dL" */
export const formatLastEvent = (reading: GlucoseReading, now?: Date) =>
  `${formatReadingMoment(reading.timestamp, now)} · ${reading.value} mg/dL`;

/** "18 de Dezembro às 03:00 · 51 mg/dL": nos arquivos, "hoje" e "ontem" perderiam o sentido. */
export const formatEventForFile = ({ timestamp, value }: GlucoseReading) =>
  `${formatDayMonth(timestamp)} às ${formatTime(timestamp)} · ${value} mg/dL`;

export const MEAL_GROUP_LABELS: Record<MealGroup, string> = {
  'one-hour': '1h após a refeição',
  'two-hours': '2h após a refeição',
  dinner: 'Após o jantar',
};

/** Como os números foram calculados. */
export const METRICS_NOTES = {
  sample: `Médias e porcentagens aparecem a partir de ${MIN_SAMPLE} medições ou pares.`,
  events: 'Hipos e hipers contam medições, não episódios: medir de novo na mesma ocorrência conta outra vez.',
  meals: `Pares formados pelo horário das medições, de ${MEAL_PAIR_MINUTES.min} min a ${MEAL_PAIR_MINUTES.max / 60} h entre o pré e o pós.`,
} as const;
