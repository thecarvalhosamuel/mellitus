import { View } from 'react-native';

import { PersonalFields } from '@/components/glucose/personalFields';
import type { ProfileDetails } from '@/shared/hooks/useProfileDetails';

import { StepIntro } from '../stepIntro';

type AboutStepProps = Pick<ProfileDetails, 'draft' | 'errors'> & { onChange: ProfileDetails['change'] };

/** Data de nascimento e sexo; dá para seguir com tudo em branco. */
export function AboutStep({ draft, errors, onChange }: AboutStepProps) {
  return (
    <View className="gap-md">
      <StepIntro
        title="Sobre você"
        description="Preencha só o que quiser. Fica neste aparelho e você pode mudar depois em Ajustes."
      />
      <PersonalFields draft={draft} errors={errors} onChange={onChange} />
    </View>
  );
}
