import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { cn } from '@/shared/utils/cn';
import type { ComparisonRow } from '@/shared/utils/comparison';

type ComparisonCardProps = {
  currentLabel: string;
  previousLabel: string;
  rows: ComparisonRow[];
  hasPrevious: boolean;
};

const deltaColor: Record<ComparisonRow['tone'], string> = {
  better: 'text-status-in-range-fg',
  worse: 'text-status-off-target-fg',
  neutral: 'text-text-muted',
};

const describe = (row: ComparisonRow) =>
  `${row.label}: atual ${row.current}, anterior ${row.previous}${row.delta ? `, diferença ${row.delta}` : ''}`;

/** Tabela "atual × anterior" com a diferença de cada métrica. */
export function ComparisonCard({ currentLabel, previousLabel, rows, hasPrevious }: ComparisonCardProps) {
  const period = (title: string, label: string) => (
    <View className="flex-1 items-end">
      <Text className="font-bold text-label-md text-text-strong">{title}</Text>
      <Text className="text-right font-regular text-label-sm text-text-muted">{label}</Text>
    </View>
  );

  return (
    <Card>
      <View className="flex-row gap-sm">
        <View className="flex-1" />
        {period('Atual', currentLabel)}
        {period('Anterior', previousLabel)}
      </View>
      {rows.map((row) => (
        <View
          key={row.key}
          accessible
          accessibilityLabel={describe(row)}
          className="flex-row items-center gap-sm border-t border-inset-border pt-3">
          <Text className="flex-1 font-semibold text-label-md text-text-secondary">{row.label}</Text>
          <View className="flex-1 items-end">
            <Text className="font-bold text-headline-sm tabular-nums text-text-strong">{row.current}</Text>
            {row.delta && (
              <Text className={cn('font-semibold text-label-sm tabular-nums', deltaColor[row.tone])}>{row.delta}</Text>
            )}
          </View>
          <Text className="flex-1 text-right font-medium text-body-md tabular-nums text-text-secondary">
            {row.previous}
          </Text>
        </View>
      ))}
      {!hasPrevious && (
        <Text className="font-regular text-body-sm text-text-secondary">
          Ainda não há medições no período anterior para comparar.
        </Text>
      )}
    </Card>
  );
}
