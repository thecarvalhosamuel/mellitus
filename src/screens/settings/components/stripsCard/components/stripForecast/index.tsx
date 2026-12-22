import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { SubBlock } from '@/components/ui/subBlock';
import { useTheme } from '@/shared/hooks/useTheme';

export type StripForecastProps = {
  /** "Sexta-feira, 25 de Dezembro" */
  day: string;
  /** Rótulo do momento: "Jejum". */
  moment: string;
  /** "hoje" / "amanhã" / "em 3 dias" */
  daysLeft: string;
  /** De onde saiu a previsão. */
  basis: string;
};

/** Dia e momento em que as fitas devem acabar, para planejar a compra. */
export function StripForecast({ day, moment, daysLeft, basis }: StripForecastProps) {
  const { colors } = useTheme();

  return (
    <SubBlock>
      <View accessible className="flex-row gap-sm">
        <Icon name="event" size={20} color={colors.primary} />
        <View className="flex-1 gap-xs">
          <Text className="font-regular text-body-sm text-text-secondary">Suas fitas devem acabar {daysLeft}</Text>
          <Text className="font-bold text-label-lg text-text-strong">
            {day} • {moment}
          </Text>
          <Text className="font-regular text-body-sm text-text-muted">{basis}</Text>
        </View>
      </View>
    </SubBlock>
  );
}
