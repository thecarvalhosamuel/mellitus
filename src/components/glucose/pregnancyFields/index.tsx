import { Text } from 'react-native';

import { NumericField } from '@/components/ui/numericField';
import { TypedDateField } from '@/components/ui/typedDateField';
import type { ProfileDraft, ProfileErrors } from '@/shared/utils/profile';

type PregnancyFieldsProps = {
  draft: ProfileDraft;
  errors: ProfileErrors;
  /** Estimativa do dado que falta. */
  summary: string | null;
  onChange: (changes: Partial<ProfileDraft>) => void;
};

/** Semanas de gestação e DPP: um, os dois ou nenhum (cadastro inicial e Ajustes). */
export function PregnancyFields({ draft, errors, summary, onChange }: PregnancyFieldsProps) {
  return (
    <>
      <NumericField
        label="Semanas de gestação (opcional)"
        unit="semanas"
        maxLength={2}
        value={draft.weeks}
        onChange={(weeks) => onChange({ weeks })}
        error={errors.weeks}
      />
      <TypedDateField
        label="Data prevista do parto (opcional)"
        value={draft.dueDate}
        onChange={(dueDate) => onChange({ dueDate })}
        error={errors.dueDate}
        helper="A DPP costuma estar no cartão de pré-natal ou no ultrassom."
      />
      {summary && (
        <Text accessibilityLiveRegion="polite" className="font-semibold text-body-sm text-text-secondary">
          {summary}
        </Text>
      )}
    </>
  );
}
