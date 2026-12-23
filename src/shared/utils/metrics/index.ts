import { MIN_SAMPLE } from '@/shared/constants/metrics';
import { MEAL_CONTEXTS } from '@/shared/constants/readingContexts';
import type {
  DateRange,
  GlucoseEvents,
  Metrics,
  MetricsInput,
  MomentCount,
  MomentMetric,
  Regularity,
} from '@/shared/types/metrics';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading, GlucoseStatus, MealContext } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { clampRange, getPreviousRange } from '@/shared/utils/comparison';
import { daysBetween, toDateKey } from '@/shared/utils/date';
import { computeMealEffects } from '@/shared/utils/mealEffect';
import { computeStats, type PeriodStats } from '@/shared/utils/stats';

const HYPO: GlucoseStatus[] = ['severe-hypo', 'hypo'];
const HYPER: GlucoseStatus[] = ['severe-hyper'];

const within = <T extends { timestamp: string }>(items: T[], { from, to }: DateRange): T[] =>
  items.filter((r) => {
    const time = Date.parse(r.timestamp);
    return time >= from.getTime() && time < to.getTime();
  });

const countOutside = (stats: PeriodStats) => stats.tirCount - stats.byStatus['in-range'];

/** Com amostra mínima primeiro, depois as pequenas e, por fim, os momentos sem meta. */
const sampleRank = ({ stats }: MomentMetric) => (stats.tirCount >= MIN_SAMPLE ? 0 : stats.tirCount > 0 ? 1 : 2);

/** Todos os momentos com leituras, do que mais sai da meta ao que menos sai. */
function buildMoments(current: GlucoseReading[], previous: GlucoseReading[]): MomentMetric[] {
  const statsOf = (readings: GlucoseReading[], context: MealContext) =>
    computeStats(readings.filter((r) => r.context === context));

  return MEAL_CONTEXTS.map((context): MomentMetric => {
    const stats = statsOf(current, context);
    const before = statsOf(previous, context);
    return {
      context,
      stats,
      outsideShare: stats.tirCount > 0 ? countOutside(stats) / stats.tirCount : null,
      previousOutsideShare: before.tirCount >= MIN_SAMPLE ? countOutside(before) / before.tirCount : null,
    };
  })
    .filter((m) => m.stats.count > 0)
    .sort(
      (a, b) =>
        sampleRank(a) - sampleRank(b) ||
        (b.outsideShare ?? 0) - (a.outsideShare ?? 0) ||
        countOutside(b.stats) - countOutside(a.stats),
    );
}

function countByMoment(readings: GlucoseReading[]): MomentCount[] {
  return MEAL_CONTEXTS.map((context) => ({ context, count: readings.filter((r) => r.context === context).length }))
    .filter((m) => m.count > 0)
    .sort((a, b) => b.count - a.count);
}

const latest = (readings: GlucoseReading[]) =>
  readings.reduce<GlucoseReading | null>(
    (last, r) => (last && Date.parse(last.timestamp) >= Date.parse(r.timestamp) ? last : r),
    null,
  );

function buildEvents(readings: GlucoseReading[], { byStatus }: PeriodStats, episodes: HypoEpisode[]): GlucoseEvents {
  const hypos = readings.filter((r) => HYPO.includes(r.status));
  const hypers = readings.filter((r) => HYPER.includes(r.status));
  return {
    severeHypo: byStatus['severe-hypo'],
    hypo: byStatus.hypo,
    severeHyper: byStatus['severe-hyper'],
    hypoMoments: countByMoment(hypos),
    hyperMoments: countByMoment(hypers),
    lastHypo: latest(hypos),
    lastHyper: latest(hypers),
    unmeasuredHypos: [...episodes].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)),
  };
}

/** Conta desde o primeiro registro no app, para não penalizar quem começou há pouco. */
function buildRegularity(
  readings: GlucoseReading[],
  skips: SkippedMoment[],
  { from, to }: DateRange,
  firstReadingAt: string | null,
): Regularity {
  const [fromKey, toKey] = [toDateKey(from), toDateKey(to)];
  const firstKey = firstReadingAt ? toDateKey(firstReadingAt) : fromKey;
  const totalDays = Math.max(0, daysBetween(firstKey > fromKey ? firstKey : fromKey, toKey));
  return {
    daysWithReadings: new Set(readings.map((r) => toDateKey(r.timestamp))).size,
    totalDays,
    perDay: totalDays > 0 ? readings.length / totalDays : null,
    skips: skips
      .filter((s) => s.dateKey >= fromKey && s.dateKey < toKey)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey) || Date.parse(b.createdAt) - Date.parse(a.createdAt)),
  };
}

/** Os 5 blocos da tab Métricas. Vale o status gravado em cada leitura, sem reclassificar. */
export function buildMetrics(input: MetricsInput): Metrics {
  const range = clampRange(input.range, input.now);
  const previousRange = getPreviousRange(input.range, input.now);
  const readings = within(input.readings, range);
  const previous = within(input.previousReadings, previousRange);
  const stats = computeStats(readings);
  return {
    range,
    previousRange,
    stats,
    previousStats: computeStats(previous),
    moments: buildMoments(readings, previous),
    events: buildEvents(readings, stats, within(input.episodes, range)),
    meals: computeMealEffects(readings),
    regularity: buildRegularity(readings, input.skips, range, input.firstReadingAt),
  };
}
