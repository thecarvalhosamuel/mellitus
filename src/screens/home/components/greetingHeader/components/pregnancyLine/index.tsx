import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/shared/hooks/useTheme';
import type { PregnancyStatus } from '@/shared/utils/pregnancy';

/** "24 semanas e 4 dias • DPP 10/04/2027": contexto do dia, sem competir com a glicemia. */
export function PregnancyLine({ age, dueDate, estimated }: PregnancyStatus) {
  const { colors } = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={`Gestação de ${age}. Data prevista do parto${estimated ? ' estimada' : ''}: ${dueDate}.`}
      className="flex-row items-center gap-xs">
      <Icon name="pregnant-woman" size={16} color={colors.primary} />
      <Text className="flex-1 font-regular text-body-sm text-text-secondary" style={{ fontVariant: ['tabular-nums'] }}>
        <Text className="font-semibold text-text-strong">{age}</Text>
        {` • DPP ${estimated ? 'estimada ' : ''}${dueDate}`}
      </Text>
    </View>
  );
}
