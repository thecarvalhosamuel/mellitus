import { FEW_READINGS, MIN_SAMPLE } from '@/shared/constants/metrics';
import { MEAL_CONTEXTS } from '@/shared/constants/readingContexts';
import type { DateRange, MetricsPeriod, MetricsRange } from '@/shared/types/metrics';
import type { GlucoseReading, MealContext } from '@/shared/types/reading';
import { daysBetween, toDateKey } from '@/shared/utils/date';
import { formatGlucose, formatPercent, formatShortDate, formatVariability } from '@/shared/utils/format';
import { getPeriodRange } from '@/shared/utils/period';
import { computeStats, type PeriodStats } from '@/shared/utils/stats';

export type ComparisonPeriod = 'last-7' | 'last-30' | 'current-month';

export const COMPARISON_PERIODS: { value: ComparisonPeriod; label: string }[] = [
  { value: 'last-7', label: '7 dias' },
  { value: 'last-30', label: '30 dias' },
  { value: 'current-month', label: 'Este mês' },
];

export type { DateRange };

const ROLLING_DAYS: Record<Exclude<MetricsPeriod, 'current-month'>, number> = {
  'last-7': 7,
  'last-14': 14,
  'last-30': 30,
  'last-90': 90,
};

const startOfDay = (date: Date, offset = 0) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);

/** Intervalo do período, terminando no fim de hoje. */
export function getMetricsRange(period: MetricsPeriod, now: Date = new Date()): MetricsRange {
  const to = startOfDay(now, 1);
  if (period === 'current-month') return { kind: 'month', from: new Date(now.getFullYear(), now.getMonth(), 1), to };
  return { kind: 'rolling', from: startOfDay(now, 1 - ROLLING_DAYS[period]), to };
}

/** Corta o que passa do fim de hoje (exportação do mês em andamento). */
export function clampRange(range: MetricsRange, now: Date = new Date()): MetricsRange {
  const tomorrow = startOfDay(now, 1);
  return range.to > tomorrow ? { ...range, to: tomorrow } : range;
}

/**
 * Período de comparação. Dias corridos: a mesma quantidade de dias, imediatamente
 * antes. Mês em andamento: os mesmos dias do mês passado (ou ele todo, se for mais
 * curto). Mês encerrado: o mês anterior inteiro.
 */
export function getPreviousRange(range: MetricsRange, now: Date = new Date()): MetricsRange {
  const { kind, from, to } = clampRange(range, now);
  const days = daysBetween(toDateKey(from), toDateKey(to));
  if (kind === 'rolling') return { kind, from: startOfDay(from, -days), to: from };

  const y = from.getFullYear();
  const m = from.getMonth();
  const closed = new Date(y, m + 1, 1) <= startOfDay(now);
  const lastDay = new Date(y, m, 0).getDate();
  return { kind, from: new Date(y, m - 1, 1), to: closed ? from : new Date(y, m - 1, Math.min(days, lastDay) + 1) };
}

/**
 * Período atual (até hoje) e o anterior, com a mesma duração. O mês é comparado
 * com os mesmos dias do mês passado (1 a 22 contra 1 a 22), para não pôr um mês
 * incompleto contra um inteiro; se o mês passado for mais curto, vale ele todo.
 */
export function getComparisonRanges(
  period: ComparisonPeriod,
  now: Date = new Date(),
): { current: DateRange; previous: DateRange } {
  const { from } = getPeriodRange(period, now);
  const y = now.getFullYear();
  const m = now.getMonth();
  const day = now.getDate();
  const current = { from, to: new Date(y, m, day + 1) };
  if (period === 'current-month') {
    const lastDay = new Date(y, m, 0).getDate();
    return { current, previous: { from: new Date(y, m - 1, 1), to: new Date(y, m - 1, Math.min(day, lastDay) + 1) } };
  }
  const days = period === 'last-7' ? 7 : 30;
  return { current, previous: { from: new Date(y, m, day + 1 - 2 * days), to: from } };
}

/** "16 Dez a 22 Dez" (o fim do intervalo é exclusivo). */
export function formatDateRange({ from, to }: DateRange): string {
  const last = new Date(to.getFullYear(), to.getMonth(), to.getDate() - 1);
  const start = formatShortDate(from);
  const end = formatShortDate(last);
  return start === end ? start : `${start} a ${end}`;
}

/** Com menos medições que isso, a porcentagem do momento diz pouco: ele vai para o fim da lista. */
export const MIN_MOMENT_READINGS = 3;

export type MomentRank = {
  context: MealContext;
  /** Leituras com meta: base da porcentagem. */
  total: number;
  outside: number;
  above: number;
  below: number;
  /** Fração fora da meta (0 a 1). */
  share: number;
  /** Mesma fração no período anterior; null se não houve leituras com meta. */
  previousShare: number | null;
  fewReadings: boolean;
};

const byContext = (readings: GlucoseReading[], context: MealContext) =>
  computeStats(readings.filter((r) => r.context === context));

/** Leituras com meta fora dela (abaixo ou acima, incluindo hipo e hiper). */
const countOutside = (stats: PeriodStats) => stats.tirCount - stats.byStatus['in-range'];

/**
 * Momentos do dia com leituras fora da meta, do que mais sai ao que menos sai.
 * Usa o status gravado em cada leitura; as sem meta não contam. Em empate na
 * porcentagem, vem antes o que tem mais leituras fora.
 */
export function rankMoments(current: GlucoseReading[], previous: GlucoseReading[]): MomentRank[] {
  return MEAL_CONTEXTS.map((context): MomentRank => {
    const stats = byContext(current, context);
    const before = byContext(previous, context);
    const outside = countOutside(stats);
    const above = stats.byStatus['above-target'] + stats.byStatus['severe-hyper'];
    return {
      context,
      total: stats.tirCount,
      outside,
      above,
      below: outside - above,
      share: outside / Math.max(1, stats.tirCount),
      previousShare: before.tirCount > 0 ? countOutside(before) / before.tirCount : null,
      fewReadings: stats.tirCount < MIN_MOMENT_READINGS,
    };
  })
    .filter((m) => m.outside > 0)
    .sort((a, b) => Number(a.fewReadings) - Number(b.fewReadings) || b.share - a.share || b.outside - a.outside);
}

export type ComparisonRow = {
  key: 'tir' | 'mean' | 'sd' | 'cv' | 'min' | 'max' | 'hypos' | 'count';
  label: string;
  /** Valor formatado, "poucas medições" ou "—" (sem medições). */
  current: string;
  previous: string;
  /** "+7 p.p.", "−9", "igual"; null quando não dá para comparar os dois lados. */
  delta: string | null;
  /** Só a % no alvo tem lado melhor; nas demais, subir ou descer não é bom nem ruim por si. */
  tone: 'better' | 'worse' | 'neutral';
};

/** Diferença entre os valores já arredondados, para bater com o que aparece na tela. */
function formatDelta(diff: number | null, unit = ''): string | null {
  if (diff === null) return null;
  if (diff === 0) return 'igual';
  return `${diff > 0 ? '+' : '−'}${Math.abs(diff)}${unit}`;
}

type RowSpec = Pick<ComparisonRow, 'key' | 'label'> & {
  pick: (stats: PeriodStats) => number | null;
  format: (value: number) => string;
  /** Medições em que o valor se baseia; sem isso, a linha não exige amostra mínima. */
  sample?: (stats: PeriodStats) => number;
  /** Fração exibida em porcentagem: a diferença sai em pontos percentuais. */
  percent?: boolean;
};

const count = (stats: PeriodStats) => stats.count;

const ROWS: RowSpec[] = [
  { key: 'tir', label: 'No alvo', pick: (s) => s.tir.inRange, format: formatPercent, sample: (s) => s.tirCount, percent: true },
  { key: 'mean', label: 'Média (mg/dL)', pick: (s) => s.mean, format: formatGlucose, sample: count },
  { key: 'sd', label: 'Variabilidade', pick: (s) => s.sd, format: formatVariability, sample: count },
  { key: 'cv', label: 'CV', pick: (s) => s.cv, format: formatPercent, sample: count, percent: true },
  { key: 'min', label: 'Mínima', pick: (s) => s.min?.value ?? null, format: formatGlucose },
  { key: 'max', label: 'Máxima', pick: (s) => s.max?.value ?? null, format: formatGlucose },
  { key: 'hypos', label: 'Hipos', pick: (s) => s.byStatus.hypo + s.byStatus['severe-hypo'], format: String },
  { key: 'count', label: 'Medições', pick: count, format: String },
];

/** Linhas da tabela "atual × anterior". */
export function buildComparisonRows(current: PeriodStats, previous: PeriodStats): ComparisonRow[] {
  return ROWS.map(({ key, label, pick, format, sample, percent }): ComparisonRow => {
    const side = (stats: PeriodStats): { text: string; value: number | null } => {
      const value = pick(stats);
      const total = sample ? sample(stats) : stats.count;
      // Sem nenhuma medição, contagens também ficam vazias: "0 hipos" pareceria um resultado.
      if (value === null || total === 0) return { text: '—', value: null };
      if (sample && total < MIN_SAMPLE) return { text: FEW_READINGS, value: null };
      return { text: format(value), value: Math.round(value * (percent ? 100 : 1)) };
    };
    const now = side(current);
    const before = side(previous);
    const diff = now.value === null || before.value === null ? null : now.value - before.value;
    return {
      key,
      label,
      current: now.text,
      previous: before.text,
      delta: formatDelta(diff, percent ? ' p.p.' : ''),
      tone: key !== 'tir' || !diff ? 'neutral' : diff > 0 ? 'better' : 'worse',
    };
  });
}
