import { PREGNANCY_MAX_WEEKS } from '@/shared/constants/pregnancy';
import type { Pregnancy, Profile, Sex } from '@/shared/types/settings';
import { formatDateInput, isPartialDate, parseDateInput } from '@/shared/utils/dateInput';
import { formatDateKey } from '@/shared/utils/format';
import { asksPregnancy, getInformedWeeks, isDueDatePossible } from '@/shared/utils/pregnancy';

// Dados pessoais do cadastro inicial e de Ajustes (DESIGN.md §5.6). Todos opcionais.

/** O que está nos campos; datas como DD/MM/AAAA. */
export type ProfileDraft = { birthDate: string; sex?: Sex; weeks?: number; dueDate: string };
export type ProfileErrors = { birthDate?: string; weeks?: string; dueDate?: string };

const MAX_AGE_YEARS = 120;
const PARTIAL_DATE = 'Complete com dia, mês e ano ou deixe em branco.';
const UNKNOWN_DATE = 'Essa data não existe. Confira o dia e o mês.';

export function toProfileDraft(profile: Profile | undefined, todayKey: string): ProfileDraft {
  const { birthDate, sex, pregnancy = {} } = profile ?? {};
  return {
    birthDate: birthDate ? formatDateKey(birthDate) : '',
    sex,
    weeks: getInformedWeeks(pregnancy, todayKey),
    dueDate: pregnancy.dueDate ? formatDateKey(pregnancy.dueDate) : '',
  };
}

function validateDate(text: string, check: (dateKey: string) => string | undefined): string | undefined {
  if (text === '') return undefined;
  if (isPartialDate(text)) return PARTIAL_DATE;
  const dateKey = parseDateInput(text);
  return dateKey === null ? UNKNOWN_DATE : check(dateKey);
}

/** `saved`: o que já estava gravado não é cobrado de novo (ex.: DPP que já passou). */
export function validateProfileDraft(draft: ProfileDraft, saved: ProfileDraft, todayKey: string): ProfileErrors {
  const oldest = `${Number(todayKey.slice(0, 4)) - MAX_AGE_YEARS}${todayKey.slice(4)}`;
  return {
    birthDate: validateDate(draft.birthDate, (date) =>
      date > todayKey || date < oldest ? 'Confira o ano de nascimento.' : undefined,
    ),
    weeks:
      draft.weeks !== undefined && draft.weeks > PREGNANCY_MAX_WEEKS
        ? `Informe de 0 a ${PREGNANCY_MAX_WEEKS} semanas.`
        : undefined,
    dueDate:
      draft.dueDate === saved.dueDate
        ? undefined
        : validateDate(draft.dueDate, (date) =>
            isDueDatePossible(date, todayKey) ? undefined : 'Essa data não combina com uma gestação em curso. Confira o ano.',
          ),
  };
}

/** Gestação do rascunho; semanas que não mudaram mantêm o dia em que foram informadas. */
export function toPregnancy(
  draft: ProfileDraft,
  previous: Pregnancy | undefined,
  todayKey: string,
): Pregnancy | undefined {
  const saved = toProfileDraft({ name: '', pregnancy: previous }, todayKey);
  const sameWeeks = draft.weeks === saved.weeks;
  if (sameWeeks && draft.dueDate === saved.dueDate) return previous;

  const dueDate = parseDateInput(draft.dueDate) ?? undefined;
  const informed = sameWeeks ? previous?.weeks : { count: draft.weeks ?? 0, informedOn: todayKey };
  const weeks = draft.weeks === undefined ? undefined : informed;
  return dueDate || weeks ? { ...(dueDate && { dueDate }), ...(weeks && { weeks }) } : undefined;
}

/** Junta os dados pessoais ao perfil. Sem as condições da gestação, ela não é guardada. */
export function applyProfileDraft(
  profile: Profile,
  draft: ProfileDraft,
  previous: Pregnancy | undefined,
  todayKey: string,
): Profile {
  const { name, diabetesType } = profile;
  const birthDate = parseDateInput(draft.birthDate);
  const pregnancy = asksPregnancy(draft.sex, diabetesType) ? toPregnancy(draft, previous, todayKey) : undefined;
  return {
    name,
    ...(diabetesType && { diabetesType }),
    ...(birthDate && { birthDate }),
    ...(draft.sex && { sex: draft.sex }),
    ...(pregnancy && { pregnancy }),
  };
}

/** Aplica o que foi digitado, com as barras das datas. */
export function changeProfileDraft(changes: Partial<ProfileDraft>): Partial<ProfileDraft> {
  return {
    ...changes,
    ...(changes.birthDate !== undefined && { birthDate: formatDateInput(changes.birthDate) }),
    ...(changes.dueDate !== undefined && { dueDate: formatDateInput(changes.dueDate) }),
  };
}
