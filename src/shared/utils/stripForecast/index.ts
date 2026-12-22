import { DEFAULT_MOMENT_TIMES } from '@/shared/constants/frequency';
import { FORECAST_MAX_DAYS, PACE_MIN_DAYS, PACE_WINDOW_DAYS } from '@/shared/constants/strips';
import type { GlucoseReading, MealContext } from '@/shared/types/reading';
import type { FrequencySchedule } from '@/shared/types/schedule';
import type { StripForecast, StripLot, StripPace } from '@/shared/types/strips';
import { getDayMoments } from '@/shared/utils/cycle';
import { addDays, daysBetween, minutesOfDay, timeToMinutes, toDateKey } from '@/shared/utils/date';
import { formatNumber } from '@/shared/utils/format';
import { consumeStrips, splitExpired } from '@/shared/utils/strips';

/** Hoje, um momento ainda conta até este atraso; depois, supõe que não será medido. */
const LATE_TOLERANCE_MIN = 120;
/** Momento sem horário fica no fim do dia. */
const DAY_END_MIN = 24 * 60;
/** Folga para somas de médias quebradas (0,1 + 0,2…). */
const EPSILON = 1e-6;

type PaceReading = Pick<GlucoseReading, 'timestamp' | 'context' | 'source'>;
/** Uso esperado num momento do dia: 1 = sempre mede, 0,5 = dia sim, dia não. */
type ExpectedUse = { context: MealContext; uses: number; minutes?: number };

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/**
 * Média de medições manuais por momento nos últimos dias completos. Dias sem
 * medição contam; hoje, ainda incompleto, não. `null` com poucos dias de registro.
 */
export function getStripPace(readings: PaceReading[], firstDateKey: string | null, todayKey: string): StripPace | null {
  if (firstDateKey === null) return null;
  const days = Math.min(PACE_WINDOW_DAYS, daysBetween(firstDateKey, todayKey));
  if (days < PACE_MIN_DAYS) return null;

  const start = addDays(todayKey, -days);
  const byContext = new Map<MealContext, number[]>();
  for (const { source, timestamp, context } of readings) {
    const dateKey = toDateKey(timestamp);
    if (source !== 'manual' || dateKey < start || dateKey >= todayKey) continue;
    byContext.set(context, [...(byContext.get(context) ?? []), minutesOfDay(new Date(timestamp))]);
  }
  if (byContext.size === 0) return null;

  const moments = [...byContext]
    .map(([context, minutes]) => ({ context, perDay: minutes.length / days, minutes: median(minutes) }))
    .sort((a, b) => a.minutes - b.minutes);
  return { days, perDay: moments.reduce((sum, m) => sum + m.perDay, 0), moments };
}

type ForecastInput = {
  /** O que resta de cada caixa, na ordem de uso. */
  lots: StripLot[];
  pace: StripPace | null;
  /** Usada enquanto não há registros suficientes para uma média. */
  frequency?: FrequencySchedule;
  now: Date;
  /** Momentos já medidos ou pulados hoje. */
  todayContexts: MealContext[];
};

/** Desconta o que já foi medido ou pulado hoje e os momentos que já passaram. */
function getRemainingToday(uses: ExpectedUse[], todayContexts: MealContext[], now: Date): ExpectedUse[] {
  const resolved = [...todayContexts];
  return uses
    .map((use) => {
      let left = use.uses;
      while (left > 0) {
        const index = resolved.indexOf(use.context);
        if (index < 0) break;
        resolved.splice(index, 1);
        left -= 1;
      }
      return { ...use, uses: Math.max(0, left) };
    })
    .filter((use) => use.minutes === undefined || use.minutes >= minutesOfDay(now) - LATE_TOLERANCE_MIN);
}

export type StripProjection = {
  /** Quando a última fita deve ser usada; `null` se passa do prazo máximo. */
  runOut: StripForecast | null;
  /** Fitas que devem vencer antes do uso (inteiras, por validade). */
  wasted: StripLot[];
};

const totalOf = (lots: StripLot[]) => lots.reduce((sum, lot) => sum + lot.quantity, 0);

/**
 * Anda pelos próximos dias gastando o uso esperado de cada momento, primeiro das
 * caixas que vencem antes, até o estoque acabar (por uso ou por vencimento).
 */
export function projectStrips({ lots, pace, frequency, now, todayContexts }: ForecastInput): StripProjection | null {
  if (totalOf(lots) <= 0 || (!pace && !frequency)) return null;

  const usesFor = (dateKey: string): ExpectedUse[] => {
    if (pace) return pace.moments.map(({ context, perDay, minutes }) => ({ context, uses: perDay, minutes }));
    return getDayMoments(frequency!, dateKey)
      .map(({ context, time = DEFAULT_MOMENT_TIMES[context] }) => ({
        context,
        uses: 1,
        minutes: time === undefined ? undefined : timeToMinutes(time),
      }))
      .sort((a, b) => (a.minutes ?? DAY_END_MIN) - (b.minutes ?? DAY_END_MIN));
  };

  const todayKey = toDateKey(now);
  let stock = lots;
  let lastUse: StripForecast | null = null;
  const wasted: StripLot[] = [];
  for (let daysLeft = 0; daysLeft <= FORECAST_MAX_DAYS; daysLeft++) {
    const dateKey = addDays(todayKey, daysLeft);
    const { valid, expired } = splitExpired(stock, dateKey);
    for (const lot of expired) {
      const quantity = Math.floor(lot.quantity + EPSILON);
      if (quantity > 0) wasted.push({ ...lot, quantity });
    }
    stock = valid;
    if (totalOf(stock) <= EPSILON) return { runOut: lastUse, wasted };

    const uses = daysLeft === 0 ? getRemainingToday(usesFor(dateKey), todayContexts, now) : usesFor(dateKey);
    for (const { context, uses: amount } of uses) {
      if (amount <= 0) continue;
      stock = consumeStrips(stock, amount);
      lastUse = { dateKey, context, daysLeft, basis: pace ? 'pace' : 'routine' };
      if (totalOf(stock) <= EPSILON) return { runOut: lastUse, wasted };
    }
  }
  return { runOut: null, wasted };
}

/** "hoje" / "amanhã" / "em 5 dias". */
export function formatDaysLeft(days: number): string {
  if (days <= 0) return 'hoje';
  return days === 1 ? 'amanhã' : `em ${days} dias`;
}

/** "3 medições por dia" / "2,4 medições por dia". */
export function formatPace(perDay: number): string {
  const value = formatNumber(perDay, 1);
  if (value === '0') return 'menos de 1 medição por dia';
  return `${value} ${perDay < 1.95 ? 'medição' : 'medições'} por dia`;
}
