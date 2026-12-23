import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { HYPO_SYMPTOM_KEYS, HYPO_SYMPTOMS } from '@/shared/constants/hypoSymptoms';
import { useTheme } from '@/shared/hooks/useTheme';
import type { HypoSymptom } from '@/shared/types/hypoEpisode';
import { cn } from '@/shared/utils/cn';

type SymptomPickerProps = { value: HypoSymptom[]; onChange: (symptoms: HypoSymptom[]) => void };

/** Sintomas da hipo em multisseleção, sempre na mesma ordem. */
export function SymptomPicker({ value, onChange }: SymptomPickerProps) {
  const { colors } = useTheme();
  const toggle = (symptom: HypoSymptom) =>
    onChange(HYPO_SYMPTOM_KEYS.filter((s) => (s === symptom ? !value.includes(s) : value.includes(s))));

  return (
    <View className="flex-row flex-wrap gap-sm">
      {HYPO_SYMPTOM_KEYS.map((symptom) => {
        const selected = value.includes(symptom);
        return (
          <Pressable
            key={symptom}
            onPress={() => toggle(symptom)}
            accessibilityRole="checkbox"
            accessibilityLabel={HYPO_SYMPTOMS[symptom].label}
            accessibilityState={{ checked: selected }}
            className={cn(
              'min-h-touch flex-row items-center gap-xs rounded-cta border px-3',
              selected ? 'border-primary-tint-border bg-primary-tint' : 'border-control-border bg-control',
            )}>
            {selected && <Icon name="check" size={16} color={colors.onPrimaryTint} />}
            <Text className={cn('text-label-md', selected ? 'font-bold text-on-primary-tint' : 'font-semibold text-text-secondary')}>
              {HYPO_SYMPTOMS[symptom].label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
