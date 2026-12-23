import { View } from 'react-native';

import { PregnancyFields } from '@/components/glucose/pregnancyFields';
import type { ProfileDetails } from '@/shared/hooks/useProfileDetails';

import { StepIntro } from '../stepIntro';

type PregnancyStepProps = Pick<ProfileDetails, 'draft' | 'errors'> & {
  summary: string | null;
  onChange: ProfileDetails['change'];
};

/** Semanas e DPP, só para sexo feminino com diabetes gestacional. */
export function PregnancyStep({ draft, errors, summary, onChange }: PregnancyStepProps) {
  return (
    <View className="gap-md">
      <StepIntro
        title="Sua gestação"
        description="Informe as semanas, a data prevista do parto ou as duas. Se preferir, siga em branco."
      />
      <PregnancyFields draft={draft} errors={errors} summary={summary} onChange={onChange} />
    </View>
  );
}
