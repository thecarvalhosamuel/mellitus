import { Text, View } from 'react-native';

import { FEW_READINGS, MIN_SAMPLE } from '@/shared/constants/metrics';
import type { MealEffect } from '@/shared/types/metrics';
import { cn } from '@/shared/utils/cn';
import { formatChange, formatPairs, MEAL_GROUP_LABELS, METRICS_NOTES } from '@/shared/utils/metrics/format';

import { MetricCard } from '../metricCard';

type MealEffectCardProps = { meals: MealEffect[] };

/** Quanto a glicemia variou entre antes e depois de comer. */
export function MealEffectCard({ meals }: MealEffectCardProps) {
  return (
    <MetricCard
      title="Efeito das refeições"
      description="Variação média entre antes e depois de comer."
      note={meals.length > 0 ? METRICS_NOTES.meals : undefined}>
      {meals.length === 0 ? (
        <Text className="font-regular text-body-md text-text-secondary">
          Para ver esta métrica, registre a glicemia antes e depois da mesma refeição.
        </Text>
      ) : (
        meals.map(({ group, pairs, mean, min, max }) => {
          const enough = pairs >= MIN_SAMPLE;
          return (
            <View key={group} accessible className="flex-row items-center gap-sm border-t border-inset-border pt-3">
              <View className="flex-1 gap-xs">
                <Text className="font-bold text-label-lg text-text-strong">{MEAL_GROUP_LABELS[group]}</Text>
                <Text className="font-regular text-body-sm tabular-nums text-text-muted">
                  {formatPairs(pairs)} · {min === max ? formatChange(min) : `de ${formatChange(min)} a ${formatChange(max)}`}
                </Text>
              </View>
              <Text
                className={cn(
                  'tabular-nums',
                  enough ? 'font-bold text-headline-sm text-text-strong' : 'font-semibold text-label-md text-text-secondary',
                )}>
                {enough ? `${formatChange(mean)} mg/dL` : FEW_READINGS}
              </Text>
            </View>
          );
        })
      )}
    </MetricCard>
  );
}
