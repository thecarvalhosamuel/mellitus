import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import type { MomentRank } from '@/shared/utils/comparison';

import { MomentRankRow } from './components/momentRankRow';

type MomentRankingCardProps = {
  periodLabel: string;
  moments: MomentRank[];
  /** Há leituras com meta no período (sem elas não dá para dizer o que saiu). */
  hasTargets: boolean;
};

/** Momentos do dia que mais saem da meta, do maior para o menor. */
export function MomentRankingCard({ periodLabel, moments, hasTargets }: MomentRankingCardProps) {
  return (
    <Card>
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-bold text-headline-sm text-text-strong">
          Momentos que mais saem da meta
        </Text>
        <Text className="font-regular text-body-sm text-text-muted">{periodLabel}</Text>
      </View>
      {moments.length === 0 ? (
        <Text className="font-regular text-body-md text-text-secondary">
          {hasTargets
            ? 'Todas as medições com meta ficaram no alvo neste período.'
            : 'As medições deste período são de momentos sem meta definida.'}
        </Text>
      ) : (
        moments.map((moment, index) => <MomentRankRow key={moment.context} position={index + 1} moment={moment} />)
      )}
    </Card>
  );
}
