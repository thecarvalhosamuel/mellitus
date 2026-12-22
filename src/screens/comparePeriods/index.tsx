import { router } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { ScreenContainer } from '@/components/layout/screenContainer';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/emptyState';
import { useTheme } from '@/shared/hooks/useTheme';

import { CompareHeader } from './components/compareHeader';
import { ComparisonCard } from './components/comparisonCard';
import { MomentRankingCard } from './components/momentRankingCard';
import { useComparePeriods } from './useComparePeriods';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Compara o período atual com o anterior e lista os momentos que mais saem da meta (DESIGN.md §5.7). */
export function ComparePeriodsScreen() {
  const { period, setPeriod, comparison, failed, reload } = useComparePeriods();
  const { colors } = useTheme();

  return (
    <ScreenContainer variant="plain">
      <CompareHeader period={period} onChangePeriod={setPeriod} onBack={goBack} />
      {failed ? (
        <EmptyState
          icon="refresh"
          title="Não foi possível carregar"
          description="Seus registros continuam guardados neste aparelho."
          action={<Button label="Tentar de novo" variant="secondary" fullWidth onPress={reload} />}
        />
      ) : !comparison ? (
        <ActivityIndicator color={colors.primary} className="py-xl" />
      ) : !comparison.hasCurrent ? (
        <EmptyState
          icon="compare-arrows"
          title="Nenhuma medição neste período"
          description="Escolha outro período ou registre uma glicemia para começar a comparar."
        />
      ) : (
        <>
          <ComparisonCard
            currentLabel={comparison.currentLabel}
            previousLabel={comparison.previousLabel}
            rows={comparison.rows}
            hasPrevious={comparison.hasPrevious}
          />
          <MomentRankingCard
            periodLabel={comparison.currentLabel}
            moments={comparison.moments}
            hasTargets={comparison.hasTargets}
          />
        </>
      )}
    </ScreenContainer>
  );
}
