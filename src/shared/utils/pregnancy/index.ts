import { PREGNANCY_DAYS, PREGNANCY_MAX_WEEKS } from '@/shared/constants/pregnancy';
import type { DiabetesType, Pregnancy, Profile, Sex } from '@/shared/types/settings';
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

/** Gestação em curso, pronta para mostrar. */
export type PregnancyStatus = {
  /** "24 semanas e 4 dias" pela DPP; só semanas completas quando a DPP é estimada. */
  age: string;
  /** DD/MM/AAAA */
  dueDate: string;
  /** DPP calculada pelas semanas, não informada. */
  estimated: boolean;
};

/** `null` sem dados ou com a gestação encerrada. */
export function getPregnancyStatus(pregnancy: Pregnancy, todayKey: string): PregnancyStatus | null {
  const dueDate = getDueDate(pregnancy);
  if (!dueDate || !isDueDatePossible(dueDate, todayKey)) return null;

  const estimated = !pregnancy.dueDate;
  const days = PREGNANCY_DAYS - daysBetween(todayKey, dueDate);
  const rest = estimated ? 0 : days % 7;
  const age = plural(Math.floor(days / 7), 'semana', 'semanas') + (rest ? ` e ${plural(rest, 'dia', 'dias')}` : '');
  return { age, dueDate: formatDateKey(dueDate), estimated };
}

/** Gestação do perfil para o Início e o laudo; só com sexo feminino e diabetes gestacional. */
export function getProfilePregnancy(profile: Profile | undefined, todayKey: string): PregnancyStatus | null {
  if (!profile?.pregnancy || !asksPregnancy(profile.sex, profile.diabetesType)) return null;
  return getPregnancyStatus(profile.pregnancy, todayKey);
}

/** Nos campos: o dado que a pessoa não informou, como estimativa. */
export function describePregnancy(pregnancy: Pregnancy, todayKey: string): string | null {
  const status = getPregnancyStatus(pregnancy, todayKey);
  if (!status) return null;
  return status.estimated
    ? `DPP estimada pelas semanas: ${status.dueDate}.`
    : `Pela DPP, a gestação está com ${status.age}.`;
}
