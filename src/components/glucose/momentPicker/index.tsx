import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { MEAL_CONTEXTS, READING_CONTEXTS } from '@/shared/constants/readingContexts';
import { useTheme } from '@/shared/hooks/useTheme';
import type { MealContext } from '@/shared/types/reading';
import { cn } from '@/shared/utils/cn';

type MomentPickerProps = {
  moments: MealContext[];
  /** Recebe os momentos sempre na ordem do dia. */
  onChange: (moments: MealContext[]) => void;
  limit?: number;
  /** Com esse total marcado, não dá para desmarcar mais. */
  minSelected?: number;
};

const OPTIONS = MEAL_CONTEXTS.filter((c) => c !== 'other');

/** Momentos do dia em multisseleção (Jejum, 2h pós-refeição, Ao deitar…). */
export function MomentPicker({ moments, onChange, limit = Infinity, minSelected = 0 }: MomentPickerProps) {
  const { colors } = useTheme();

  const toggle = (context: MealContext) =>
    onChange(OPTIONS.filter((c) => (c === context ? !moments.includes(c) : moments.includes(c))));

  return (
    <View className="flex-row flex-wrap gap-sm">
      {OPTIONS.map((context) => {
        const selected = moments.includes(context);
        const blocked = selected ? moments.length <= minSelected : moments.length >= limit;
        return (
          <Pressable
            key={context}
            onPress={() => toggle(context)}
            disabled={blocked}
            accessibilityRole="checkbox"
            accessibilityLabel={READING_CONTEXTS[context].label}
            accessibilityState={{ checked: selected, disabled: blocked }}
            className={cn(
              'min-h-touch grow basis-[45%] flex-row items-center gap-xs rounded-cta border px-3',
              selected ? 'border-primary-tint-border bg-primary-tint' : 'border-control-border bg-control',
              blocked && !selected && 'opacity-50',
            )}>
            <Icon
              name={selected ? 'check' : READING_CONTEXTS[context].icon}
              size={16}
              color={selected ? colors.onPrimaryTint : colors.textMuted}
            />
            <Text
              className={cn(
                'shrink text-label-md',
                selected ? 'font-bold text-on-primary-tint' : 'font-semibold text-text-secondary',
              )}>
              {READING_CONTEXTS[context].label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
