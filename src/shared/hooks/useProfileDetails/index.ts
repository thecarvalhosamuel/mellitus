import { useState } from 'react';

import { useTodayKey } from '@/shared/hooks/useTodayKey';
import type { DiabetesType, Profile } from '@/shared/types/settings';
import { asksPregnancy, describePregnancy } from '@/shared/utils/pregnancy';
import {
  applyProfileDraft,
  changeProfileDraft,
  type ProfileDraft,
  toPregnancy,
  toProfileDraft,
  validateProfileDraft,
} from '@/shared/utils/profile';

/** Rascunho de nascimento, sexo e gestação, usado no cadastro inicial e em Ajustes. */
export function useProfileDetails(profile: Profile | undefined, diabetesType: DiabetesType | undefined) {
  // Só o que foi mexido: o resto segue o perfil gravado, com as semanas de hoje.
  const [edits, setEdits] = useState<Partial<ProfileDraft>>({});
  const todayKey = useTodayKey();
  const saved = toProfileDraft(profile, todayKey);
  const draft: ProfileDraft = { ...saved, ...edits };
  const errors = validateProfileDraft(draft, saved, todayKey);
  const showPregnancy = asksPregnancy(draft.sex, diabetesType);
  const pregnancyValid = !errors.weeks && !errors.dueDate;
  const pregnancy = pregnancyValid ? toPregnancy(draft, profile?.pregnancy, todayKey) : undefined;

  return {
    draft,
    errors,
    change: (changes: Partial<ProfileDraft>) => setEdits((e) => ({ ...e, ...changeProfileDraft(changes) })),
    showPregnancy,
    pregnancySummary: pregnancy ? describePregnancy(pregnancy, todayKey) : null,
    birthDateValid: !errors.birthDate,
    pregnancyValid,
    valid: !errors.birthDate && (!showPregnancy || pregnancyValid),
    dirty: (Object.keys(edits) as (keyof ProfileDraft)[]).some((key) => edits[key] !== saved[key]),
    /** Perfil completo para gravar. */
    applyTo: (base: Profile) => applyProfileDraft(base, draft, profile?.pregnancy, todayKey),
    /** Depois de gravar: volta a seguir o perfil. */
    reset: () => setEdits({}),
  };
}

export type ProfileDetails = ReturnType<typeof useProfileDetails>;
