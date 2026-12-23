import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading, MealContext } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import type { PeriodStats } from '@/shared/utils/stats';

export type MetricsPeriod = 'last-7' | 'last-14' | 'last-30' | 'last-90' | 'current-month';

/** Intervalo local [from, to). */
export type DateRange = { from: Date; to: Date };

/**
 * O tipo define o período anterior: no dia 14, "14 dias" e "Este mês" têm as
 * mesmas datas, mas são comparados com períodos diferentes.
 */
export type MetricsRange = DateRange & { kind: 'rolling' | 'month' };

/** Período de um laudo ou planilha: rótulo para o arquivo e trecho do nome. */
export type ExportPeriod = { range: MetricsRange; label: string; fileKey: string };

export type MealGroup = 'one-hour' | 'two-hours' | 'dinner';

/** Variação (pós − pré, em mg/dL) dos pares de um grupo. */
export type MealEffect = { group: MealGroup; pairs: number; mean: number; min: number; max: number };

export type MomentMetric = {
  context: MealContext;
  stats: PeriodStats;
  /** Fração das leituras com meta que saíram dela; null se nenhuma tem meta. */
  outsideShare: number | null;
  /** Mesma fração no período anterior; null sem a amostra mínima. */
  previousOutsideShare: number | null;
};

export type MomentCount = { context: MealContext; count: number };

/** Hipos e hipers contam leituras, não episódios. */
export type GlucoseEvents = {
  severeHypo: number;
  hypo: number;
  severeHyper: number;
  /** Do momento com mais ocorrências ao com menos. */
  hypoMoments: MomentCount[];
  hyperMoments: MomentCount[];
  lastHypo: GlucoseReading | null;
  lastHyper: GlucoseReading | null;
  /** Hipos sem valor medido, da mais recente para a mais antiga. Fora das contagens acima. */
  unmeasuredHypos: HypoEpisode[];
};

export type Regularity = {
  daysWithReadings: number;
  /** Dias do período desde o primeiro registro no app. */
  totalDays: number;
  /** Medições por dia; null quando não há dias a contar. */
  perDay: number | null;
  /** Da mais recente para a mais antiga. */
  skips: SkippedMoment[];
};

export type MetricsInput = {
  range: MetricsRange;
  readings: GlucoseReading[];
  previousReadings: GlucoseReading[];
  skips: SkippedMoment[];
  episodes: HypoEpisode[];
  /** Leitura mais antiga do app (ISO); null sem leituras. */
  firstReadingAt: string | null;
  now: Date;
};

/** Métricas de um período em números, sem texto: base da tela, do PDF e da planilha. */
export type Metrics = {
  range: MetricsRange;
  previousRange: MetricsRange;
  stats: PeriodStats;
  previousStats: PeriodStats;
  moments: MomentMetric[];
  events: GlucoseEvents;
  meals: MealEffect[];
  regularity: Regularity;
};
