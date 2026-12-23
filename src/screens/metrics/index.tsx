import { ActivityIndicator } from 'react-native';

import { ScreenContainer } from '@/components/layout/screenContainer';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/emptyState';
import { useTheme } from '@/shared/hooks/useTheme';

import { ComparisonCard } from './components/comparisonCard';
import { EventsCard } from './components/eventsCard';
import { MealEffectCard } from './components/mealEffectCard';
import { MetricsExportSheet } from './components/metricsExportSheet';
import { MetricsHeader } from './components/metricsHeader';
import { MomentsCard } from './components/momentsCard';
import { RegularityCard } from './components/regularityCard';
import { SummaryCard } from './components/summaryCard';
import { useMetrics } from './useMetrics';
import { useMetricsExport } from './useMetricsExport';

/** Métricas do período para a pessoa e para levar à consulta (DESIGN.md §5.7). */
export function MetricsScreen() {
  const { period, setPeriod, view, failed, reload } = useMetrics();
  const report = useMetricsExport();
  const { colors } = useTheme();
  const metrics = view?.metrics;
  const canExport = !!metrics && (metrics.stats.count > 0 || metrics.regularity.skips.length > 0 || metrics.events.unmeasuredHypos.length > 0);

  return (
    <ScreenContainer>
      <MetricsHeader
        period={period}
        onChangePeriod={setPeriod}
        onExport={canExport ? report.openMenu : undefined}
        exporting={report.exporting}
      />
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
          {metrics.events.unmeasuredHypos.length > 0 && <EventsCard events={metrics.events} />}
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
      <MetricsExportSheet
        visible={report.menuOpen}
        periodLabel={view?.currentLabel ?? ''}
        onClose={report.closeMenu}
        onExportPdf={report.exportPdf}
        onExportXlsx={report.exportXlsx}
      />
    </ScreenContainer>
  );
}
