import { FEW_READINGS, MIN_SAMPLE } from '@/shared/constants/metrics';
import type { DateRange, ExportPeriod, MetricsPeriod, MetricsRange } from '@/shared/types/metrics';
import { daysBetween, toDateKey } from '@/shared/utils/date';
import { formatGlucose, formatPercent, formatShortDate, formatVariability } from '@/shared/utils/format';
import type { PeriodStats } from '@/shared/utils/stats';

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

/** "16 Dez a 22 Dez" (o fim do intervalo é exclusivo). */
export function formatDateRange({ from, to }: DateRange): string {
  const last = new Date(to.getFullYear(), to.getMonth(), to.getDate() - 1);
  const start = formatShortDate(from);
  const end = formatShortDate(last);
  return start === end ? start : `${start} a ${end}`;
}

/**
 * Rótulo e nome de arquivo de um intervalo qualquer: "9 Dez a 22 Dez 2026" e
 * "2026-12-09_2026-12-22" (o último dia está incluído nos dois).
 */
export function getRangeExportPeriod(range: MetricsRange): ExportPeriod {
  const { from } = range;
  const last = startOfDay(range.to, -1);
  const [fromYear, lastYear] = [from.getFullYear(), last.getFullYear()];
  const label =
    fromYear === lastYear
      ? `${formatDateRange(range)} ${lastYear}`
      : `${formatShortDate(from)} ${fromYear} a ${formatShortDate(last)} ${lastYear}`;
  return { range, label, fileKey: `${toDateKey(from)}_${toDateKey(last)}` };
}

export type ComparisonRow = {
  key: 'tir' | 'mean' | 'sd' | 'cv' | 'min' | 'max' | 'hypos' | 'count';
  label: string;
  /** Valor formatado, "poucas medições" ou "—" (sem medições). */
  current: string;
  previous: string;
  /** Valores arredondados como na tela (porcentagem inteira); null quando não há número a mostrar. */
  currentValue: number | null;
  previousValue: number | null;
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
      currentValue: now.value,
      previousValue: before.value,
      delta: formatDelta(diff, percent ? ' p.p.' : ''),
      tone: key !== 'tir' || !diff ? 'neutral' : diff > 0 ? 'better' : 'worse',
    };
  });
}
