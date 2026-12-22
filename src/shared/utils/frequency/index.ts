import { DEFAULT_MOMENT_TIMES, FREQUENCY_LABELS } from '@/shared/constants/frequency';
import type { MealContext } from '@/shared/types/reading';
import type { DayPlan, FrequencySchedule, MomentTimeMap, ScheduledMoment } from '@/shared/types/schedule';
import { addDays, daysBetween } from '@/shared/utils/date';

/** Em ciclos (alternado, dia sim/dia não, 72h), quantos dias tem cada volta. */
export function cyclePeriod(mode: FrequencySchedule['mode']): number | null {
  if (mode === 'alternating' || mode === 'every-other-day') return 2;
  if (mode === 'every-72h') return 3;
  return null;
}

/**
 * Em que posição do ciclo está hoje (0 = Dia A / dia de medir). Usado para
 * mostrar e escolher "Hoje é Dia A", "Próxima medição: amanhã"…
 */
export function cyclePosition(frequency: FrequencySchedule, todayKey: string): number {
  const period = cyclePeriod(frequency.mode) ?? 1;
  return ((daysBetween(frequency.cycleStart, todayKey) % period) + period) % period;
}

/** Início do ciclo para que hoje fique na posição escolhida. */
export function cycleStartFor(position: number, todayKey: string): string {
  return addDays(todayKey, -position);
}

/** Troca o horário de um momento do Dia A, do Dia B ou da Minha Rotina. */
export function setMomentTime(
  frequency: FrequencySchedule,
  day: 'dayA' | 'dayB' | 'myRoutine',
  index: number,
  time: string,
): FrequencySchedule {
  const plan: DayPlan | undefined = frequency[day];
  if (!plan) return frequency;
  return {
    ...frequency,
    [day]: { ...plan, moments: plan.moments.map((m, i) => (i === index ? { ...m, time } : m)) },
  };
}

/** Momentos com o horário escolhido ou, na falta dele, o padrão. */
export function withMomentTimes(contexts: MealContext[], times: MomentTimeMap = {}): ScheduledMoment[] {
  return contexts.map((context) => ({ context, time: times[context] ?? DEFAULT_MOMENT_TIMES[context] }));
}

const toTimeMap = (moments: ScheduledMoment[]): MomentTimeMap =>
  Object.fromEntries(moments.map((m) => [m.context, m.time]));

/** Troca os momentos da Minha Rotina, mantendo os horários dos que continuam. */
export function setMyRoutineMoments(frequency: FrequencySchedule, contexts: MealContext[]): FrequencySchedule {
  const times = toTimeMap(frequency.myRoutine?.moments ?? []);
  return {
    ...frequency,
    myRoutine: { label: FREQUENCY_LABELS['my-routine'], moments: withMomentTimes(contexts, times) },
  };
}

/**
 * Rotina escolhida no cadastro inicial: fica ativa como "Minha Rotina" e também
 * preenche o "Personalizado", que pode ser alterado sem perder a original.
 */
export function applyOnboardingRoutine(
  frequency: FrequencySchedule,
  contexts: MealContext[],
  times: MomentTimeMap,
): FrequencySchedule {
  const moments = withMomentTimes(contexts, times);
  return {
    ...frequency,
    mode: 'my-routine',
    myRoutine: { label: FREQUENCY_LABELS['my-routine'], moments },
    customCount: 'free',
    customMoments: contexts,
    customTimes: toTimeMap(moments),
  };
}
