import { Text, View } from 'react-native';

import { MomentPicker } from '@/components/glucose/momentPicker';
import { SegmentedControl } from '@/components/ui/segmentedControl';
import type { MealContext } from '@/shared/types/reading';
import type { FrequencySchedule } from '@/shared/types/schedule';

type CustomFrequencyBuilderProps = {
  count: FrequencySchedule['customCount'];
  moments: MealContext[];
  onCountChange: (count: NonNullable<FrequencySchedule['customCount']>) => void;
  onMomentsChange: (moments: MealContext[]) => void;
};

const COUNTS = [
  { value: '2', label: '2x' },
  { value: '4', label: '4x' },
  { value: '6', label: '6x' },
  { value: 'free', label: 'Livre' },
];

/** Meta de medições/dia + momentos em multisseleção (DESIGN.md §5.5). */
export function CustomFrequencyBuilder({ count, moments, onCountChange, onMomentsChange }: CustomFrequencyBuilderProps) {
  const limit = count === 'free' || count === undefined ? Infinity : count;

  return (
    <View className="gap-sm">
      <Text className="font-semibold text-label-md text-text-secondary">Medições por dia</Text>
      <SegmentedControl
        accessibilityLabel="Medições por dia"
        options={COUNTS}
        value={String(count ?? 'free')}
        onChange={(v) => {
          const next = v === 'free' ? 'free' : (Number(v) as 2 | 4 | 6);
          onCountChange(next);
          if (next !== 'free' && moments.length > next) onMomentsChange(moments.slice(0, next));
        }}
      />
      <Text className="font-semibold text-label-md text-text-secondary">
        Momentos ({moments.length}
        {limit !== Infinity ? ` de ${limit}` : ''})
      </Text>
      <MomentPicker moments={moments} onChange={onMomentsChange} limit={limit} />
      <Text className="font-regular text-body-sm text-text-muted">Os lembretes usam horários padrão para cada momento.</Text>
    </View>
  );
}
