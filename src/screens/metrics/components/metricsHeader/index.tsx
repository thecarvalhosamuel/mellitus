import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { FilterChips } from '@/components/ui/filterChips';
import { METRICS_PERIODS } from '@/shared/constants/metrics';
import type { MetricsPeriod } from '@/shared/types/metrics';

type MetricsHeaderProps = {
  period: MetricsPeriod;
  onChangePeriod: (period: MetricsPeriod) => void;
  /** Ausente quando não há o que exportar no período. */
  onExport?: () => void;
  exporting: boolean;
};

/** Introdução, escolha do período e exportação. */
export function MetricsHeader({ period, onChangePeriod, onExport, exporting }: MetricsHeaderProps) {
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
      {onExport && (
        <Button
          label="Exportar"
          variant="secondary"
          icon="file-download"
          fullWidth
          loading={exporting}
          loadingLabel="Gerando…"
          onPress={onExport}
          accessibilityHint="Gera o PDF ou a planilha deste período"
        />
      )}
    </View>
  );
}
