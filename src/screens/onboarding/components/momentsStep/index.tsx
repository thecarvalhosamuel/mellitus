import { Text, View } from 'react-native';

import { MomentPicker } from '@/components/glucose/momentPicker';
import type { MealContext } from '@/shared/types/reading';

import { StepIntro } from '../stepIntro';

type MomentsStepProps = { moments: MealContext[]; onChange: (moments: MealContext[]) => void };

/** Momentos do dia a monitorar, com os sugeridos já marcados. */
export function MomentsStep({ moments, onChange }: MomentsStepProps) {
  return (
    <View className="gap-md">
      <StepIntro
        title="Quando você quer medir?"
        description="Já marcamos uma sugestão para começar. Ajuste conforme o combinado com seu médico."
      />
      <MomentPicker moments={moments} onChange={onChange} />
      <Text accessibilityLiveRegion="polite" className="font-regular text-body-sm text-text-muted">
        {moments.length === 0
          ? 'Escolha pelo menos um momento para continuar.'
          : `${moments.length} ${moments.length === 1 ? 'medição' : 'medições'} por dia`}
      </Text>
    </View>
  );
}
