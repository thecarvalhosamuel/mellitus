import { PREGNANCY_DAYS, PREGNANCY_MAX_WEEKS } from '@/shared/constants/pregnancy';
import type { DiabetesType, Pregnancy, Sex } from '@/shared/types/settings';
import { addDays, daysBetween } from '@/shared/utils/date';
import { formatDateKey } from '@/shared/utils/format';

// Idade gestacional e DPP (DESIGN.md §5.6). Só informativo: não muda metas nem classificação.

/** A gestação só é perguntada (e guardada) com sexo feminino e diabetes gestacional. */
export const asksPregnancy = (sex?: Sex, diabetesType?: DiabetesType): boolean =>
  sex === 'female' && diabetesType === 'gestational';

/** DPP informada ou, sem ela, estimada pelas semanas. */
export function getDueDate({ dueDate, weeks }: Pregnancy): string | undefined {
  return dueDate ?? (weeks && addDays(weeks.informedOn, PREGNANCY_DAYS - weeks.count * 7));
}

/** Semanas informadas, já avançadas até hoje; `undefined` sem semanas ou depois do limite. */
export function getInformedWeeks({ weeks }: Pregnancy, todayKey: string): number | undefined {
  if (!weeks) return undefined;
  const current = weeks.count + Math.max(0, Math.floor(daysBetween(weeks.informedOn, todayKey) / 7));
  return current <= PREGNANCY_MAX_WEEKS ? current : undefined;
}

/** A DPP cabe numa gestação em curso: de 0 a 42 semanas hoje. */
export function isDueDatePossible(dueDate: string, todayKey: string): boolean {
  const days = PREGNANCY_DAYS - daysBetween(todayKey, dueDate);
  return days >= 0 && days <= PREGNANCY_MAX_WEEKS * 7;
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** O dado que a pessoa não informou, como estimativa. `null` sem dados ou com a gestação encerrada. */
export function describePregnancy(pregnancy: Pregnancy, todayKey: string): string | null {
  const dueDate = getDueDate(pregnancy);
  if (!dueDate || !isDueDatePossible(dueDate, todayKey)) return null;
  if (!pregnancy.dueDate) return `DPP estimada pelas semanas: ${formatDateKey(dueDate)}.`;

  const days = PREGNANCY_DAYS - daysBetween(todayKey, dueDate);
  const rest = days % 7;
  const age = plural(Math.floor(days / 7), 'semana', 'semanas') + (rest ? ` e ${plural(rest, 'dia', 'dias')}` : '');
  return `Pela DPP, a gestação está com ${age}.`;
}
