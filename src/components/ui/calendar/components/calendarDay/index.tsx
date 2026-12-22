import { Pressable, Text, View } from 'react-native';

import { cn } from '@/shared/utils/cn';

type CalendarDayProps = {
  day: number;
  /** Data por extenso, para leitores de tela. */
  accessibilityLabel: string;
  selected: boolean;
  isToday: boolean;
  disabled: boolean;
  onPress: () => void;
};

/** Um dia do calendário: preenchido se escolhido, contornado se for hoje. */
export function CalendarDay({ day, accessibilityLabel, selected, isToday, disabled, onPress }: CalendarDayProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={isToday ? `Hoje, ${accessibilityLabel}` : accessibilityLabel}
      accessibilityState={{ selected, disabled }}
      className="h-touch flex-1 items-center justify-center">
      <View
        className={cn(
          'h-10 w-10 items-center justify-center rounded-full border',
          selected ? 'border-primary bg-primary-tint' : isToday ? 'border-control-border' : 'border-transparent',
          disabled && 'opacity-40',
        )}>
        <Text
          className={cn(
            'text-label-lg',
            selected ? 'font-bold text-on-primary-tint' : disabled ? 'font-regular text-text-muted' : 'font-semibold text-text-strong',
          )}
          style={{ fontVariant: ['tabular-nums'] }}>
          {day}
        </Text>
      </View>
    </Pressable>
  );
}
