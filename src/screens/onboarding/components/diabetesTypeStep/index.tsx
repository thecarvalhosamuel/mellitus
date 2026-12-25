import { Text, View } from 'react-native';

import { InfoBanner } from '@/components/ui/infoBanner';
import { SelectableCard } from '@/components/ui/selectableCard';
import { DIABETES_TYPE_OPTIONS, DIABETES_TYPES } from '@/shared/constants/diabetesTypes';
import type { DiabetesType } from '@/shared/types/settings';

import { StepIntro } from '../stepIntro';

type DiabetesTypeStepProps = { selected?: DiabetesType; onSelect: (type: DiabetesType) => void };

/** Tipo de diabetes: define o padrão de metas e os momentos sugeridos. */
export function DiabetesTypeStep({ selected, onSelect }: DiabetesTypeStepProps) {
  return (
    <View className="gap-md">
      <StepIntro
        title="Qual tipo de diabetes você acompanha?"
        description="Com a resposta, já deixamos metas e momentos de medição sugeridos. Dá para mudar tudo depois."
      />
      <View accessibilityRole="radiogroup" accessibilityLabel="Tipo de diabetes" className="gap-sm">
        {DIABETES_TYPE_OPTIONS.map((type) => {
          const { label, description } = DIABETES_TYPES[type];
          return (
            <SelectableCard
              key={type}
              selected={type === selected}
              onPress={() => onSelect(type)}
              accessibilityLabel={`${label}: ${description}`}>
              <View className="gap-xs">
                <Text className="font-bold text-label-lg text-text-strong">{label}</Text>
                <Text className="font-regular text-body-sm text-text-secondary">{description}</Text>
              </View>
            </SelectableCard>
          );
        })}
      </View>
      <InfoBanner
        icon="medical-services"
        title="Combine com seu médico"
        description="As metas são exemplos e não substituem a orientação da sua equipe de saúde. Você pode trocar em Ajustes > Metas e padrão."
      />
    </View>
  );
}
