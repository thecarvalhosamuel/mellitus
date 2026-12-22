import { Text, View } from 'react-native';

import { FilterChips } from '@/components/ui/filterChips';
import { METRICS_PERIODS } from '@/shared/constants/metrics';
import type { MetricsPeriod } from '@/shared/types/metrics';

type MetricsHeaderProps = { period: MetricsPeriod; onChangePeriod: (period: MetricsPeriod) => void };

/** Introdução e escolha do período. */
export function MetricsHeader({ period, onChangePeriod }: MetricsHeaderProps) {
  return (
    <View className="gap-md">
      <Text className="font-regular text-body-md text-text-secondary">
        Um retrato do seu período, para você acompanhar e levar à consulta.
      </Text>
      <FilterChips
        accessibilityLabel="Período das métricas"
        options={METRICS_PERIODS}
        value={period}
        onChange={onChangePeriod}
      />
    </View>
  );
}
