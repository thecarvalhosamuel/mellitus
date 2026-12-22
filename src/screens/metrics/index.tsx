import { ActivityIndicator } from 'react-native';

import { ScreenContainer } from '@/components/layout/screenContainer';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/emptyState';
import { useTheme } from '@/shared/hooks/useTheme';

import { ComparisonCard } from './components/comparisonCard';
import { EventsCard } from './components/eventsCard';
import { MealEffectCard } from './components/mealEffectCard';
import { MetricsHeader } from './components/metricsHeader';
import { MomentsCard } from './components/momentsCard';
import { RegularityCard } from './components/regularityCard';
import { SummaryCard } from './components/summaryCard';
import { useMetrics } from './useMetrics';

/** Métricas do período para a pessoa e para levar à consulta (DESIGN.md §5.7). */
export function MetricsScreen() {
  const { period, setPeriod, view, failed, reload } = useMetrics();
  const { colors } = useTheme();
  const metrics = view?.metrics;

  return (
    <ScreenContainer>
      <MetricsHeader period={period} onChangePeriod={setPeriod} />
      {failed ? (
        <EmptyState
          icon="refresh"
          title="Não foi possível carregar"
          description="Seus registros continuam guardados neste aparelho."
          action={<Button label="Tentar de novo" variant="secondary" fullWidth onPress={reload} />}
        />
      ) : !view || !metrics ? (
        <ActivityIndicator color={colors.primary} className="py-xl" />
      ) : metrics.stats.count === 0 ? (
        <>
          <EmptyState
            icon="insights"
            title="Nenhuma medição neste período"
            description="Escolha outro período ou registre uma glicemia para ver suas métricas."
          />
          {metrics.regularity.skips.length > 0 && <RegularityCard regularity={metrics.regularity} />}
        </>
      ) : (
        <>
          <SummaryCard periodLabel={view.currentLabel} stats={metrics.stats} />
          <ComparisonCard
            currentLabel={view.currentLabel}
            previousLabel={view.previousLabel}
            rows={view.rows}
            hasPrevious={metrics.previousStats.count > 0}
          />
          <MomentsCard moments={metrics.moments} />
          <EventsCard events={metrics.events} />
          <MealEffectCard meals={metrics.meals} />
          <RegularityCard regularity={metrics.regularity} />
        </>
      )}
    </ScreenContainer>
  );
}
