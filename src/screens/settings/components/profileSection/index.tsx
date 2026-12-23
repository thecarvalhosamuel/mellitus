import { Text } from 'react-native';

import { PersonalFields } from '@/components/glucose/personalFields';
import { PregnancyFields } from '@/components/glucose/pregnancyFields';
import { Card } from '@/components/ui/card';
import { TextField } from '@/components/ui/textField';
import type { ProfileDetails } from '@/shared/hooks/useProfileDetails';

type ProfileSectionProps = { name: string; onNameChange: (name: string) => void; details: ProfileDetails };

/** Nome do avatar, da saudação e do laudo, dados pessoais e gestação (só neste aparelho). */
export function ProfileSection({ name, onNameChange, details }: ProfileSectionProps) {
  return (
    <Card>
      <Text accessibilityRole="header" className="font-bold text-headline-sm text-text-strong">
        Perfil
      </Text>
      <TextField
        label="Nome"
        value={name}
        onChangeText={onNameChange}
        placeholder="Seu nome (opcional)"
        maxLength={40}
        autoCapitalize="words"
        helper="Aparece na saudação, no avatar e no laudo em PDF."
      />
      <PersonalFields draft={details.draft} errors={details.errors} onChange={details.change} />
      {details.showPregnancy && (
        <PregnancyFields
          draft={details.draft}
          errors={details.errors}
          summary={details.pregnancySummary}
          onChange={details.change}
        />
      )}
    </Card>
  );
}
