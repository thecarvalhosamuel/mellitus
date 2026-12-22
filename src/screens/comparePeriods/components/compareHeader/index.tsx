import { Text, View } from 'react-native';

import { BackButton } from '@/components/ui/backButton';
import { SegmentedControl } from '@/components/ui/segmentedControl';
import { COMPARISON_PERIODS, type ComparisonPeriod } from '@/shared/utils/comparison';

type CompareHeaderProps = {
  period: ComparisonPeriod;
  onChangePeriod: (period: ComparisonPeriod) => void;
  onBack: () => void;
};

/** Voltar, título e escolha do período. */
export function CompareHeader({ period, onChangePeriod, onBack }: CompareHeaderProps) {
  return (
    <View className="gap-md">
      <BackButton label="Voltar para Início" onPress={onBack} />
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-bold text-headline-lg text-text-strong">
          Comparar períodos
        </Text>
        <Text className="font-regular text-body-md text-text-secondary">
          Veja o que mudou em relação ao período anterior.
        </Text>
      </View>
      <SegmentedControl
        accessibilityLabel="Período para comparar"
        options={COMPARISON_PERIODS}
        value={period}
        onChange={onChangePeriod}
      />
    </View>
  );
}
