import { MEAL_CONTEXTS } from '@/shared/constants/readingContexts';
import type { GlucoseReading, MealContext } from '@/shared/types/reading';
import { formatGlucose, formatPercent, formatShortDate, formatVariability } from '@/shared/utils/format';
import { getPeriodRange } from '@/shared/utils/period';
import { computeStats, type PeriodStats } from '@/shared/utils/stats';

export type ComparisonPeriod = 'last-7' | 'last-30' | 'current-month';

export const COMPARISON_PERIODS: { value: ComparisonPeriod; label: string }[] = [
  { value: 'last-7', label: '7 dias' },
  { value: 'last-30', label: '30 dias' },
  { value: 'current-month', label: 'Este mês' },
];

/** Intervalo local [from, to). */
export type DateRange = { from: Date; to: Date };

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
  key: 'tir' | 'mean' | 'sd' | 'hypos' | 'count';
  label: string;
  current: string;
  previous: string;
  /** "+7 p.p.", "−9", "igual"; null quando falta um dos lados. */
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

/** Linhas da tabela "atual × anterior". */
export function buildComparisonRows(current: PeriodStats, previous: PeriodStats): ComparisonRow[] {
  const row = (
    key: ComparisonRow['key'],
    label: string,
    pick: (stats: PeriodStats) => number | null,
    format: (value: number) => string,
    unit?: string,
  ): ComparisonRow => {
    const [now, before] = [pick(current), pick(previous)];
    const scale = key === 'tir' ? 100 : 1;
    const diff = now === null || before === null ? null : Math.round(now * scale) - Math.round(before * scale);
    return {
      key,
      label,
      current: now === null ? '—' : format(now),
      previous: before === null ? '—' : format(before),
      delta: formatDelta(diff, unit),
      tone: key !== 'tir' || !diff ? 'neutral' : diff > 0 ? 'better' : 'worse',
    };
  };
  // Sem nenhuma leitura no período, contagens também ficam vazias: "0 hipos" pareceria um resultado.
  const whenAny = (value: (stats: PeriodStats) => number) => (s: PeriodStats) => (s.count > 0 ? value(s) : null);

  return [
    row('tir', 'No alvo', (s) => (s.tirCount > 0 ? s.tir.inRange : null), formatPercent, ' p.p.'),
    row('mean', 'Média (mg/dL)', (s) => s.mean, formatGlucose),
    row('sd', 'Variabilidade', (s) => s.sd, formatVariability),
    row('hypos', 'Hipos', whenAny((s) => s.byStatus.hypo + s.byStatus['severe-hypo']), String),
    row('count', 'Medições', whenAny((s) => s.count), String),
  ];
}
