import { Text, View } from 'react-native';

import { SegmentedControl } from '@/components/ui/segmentedControl';
import { TypedDateField } from '@/components/ui/typedDateField';
import { SEX_OPTIONS } from '@/shared/constants/sex';
import type { ProfileDraft, ProfileErrors } from '@/shared/utils/profile';

type PersonalFieldsProps = {
  draft: ProfileDraft;
  errors: ProfileErrors;
  onChange: (changes: Partial<ProfileDraft>) => void;
};

/** Data de nascimento e sexo, opcionais (cadastro inicial e Ajustes). */
export function PersonalFields({ draft, errors, onChange }: PersonalFieldsProps) {
  return (
    <>
      <TypedDateField
        label="Data de nascimento (opcional)"
        value={draft.birthDate}
        onChange={(birthDate) => onChange({ birthDate })}
        error={errors.birthDate}
      />
      <View className="gap-xs">
        <Text className="font-semibold text-label-md text-text-secondary">Sexo (opcional)</Text>
        <SegmentedControl
          accessibilityLabel="Sexo, opcional"
          options={SEX_OPTIONS}
          value={draft.sex}
          onChange={(sex) => onChange({ sex: sex === draft.sex ? undefined : sex })}
        />
        {draft.sex && (
          <Text className="font-regular text-body-sm text-text-muted">Toque de novo na opção para desmarcar.</Text>
        )}
      </View>
    </>
  );
}
