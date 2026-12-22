import { Pressable, Text } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/shared/hooks/useTheme';

type DateFieldProps = {
  /** Lido pelo leitor de tela antes da data (ex.: "Data da leitura"). */
  label: string;
  /** "Hoje, 25 de Novembro". */
  dayLabel: string;
  /** Abre o calendário. */
  onPress: () => void;
};

/** Campo que mostra o dia escolhido e abre o calendário ao toque. */
export function DateField({ label, dayLabel, onPress }: DateFieldProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${dayLabel}`}
      accessibilityHint="Abre o calendário"
      className="min-h-control flex-row items-center gap-sm rounded-input border-2 border-input-border bg-input px-3">
      <Icon name="calendar-today" size={20} color={colors.textMuted} />
      <Text className="flex-1 font-semibold text-label-lg text-text-strong" numberOfLines={1} adjustsFontSizeToFit>
        {dayLabel}
      </Text>
    </Pressable>
  );
}
