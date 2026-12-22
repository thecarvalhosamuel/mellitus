import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';

type MetricCardProps = {
  title: string;
  description?: string;
  children: ReactNode;
  /** Como os números foram calculados. */
  note?: string;
};

/** Moldura dos cards da tab: título, descrição, conteúdo e nota de método. */
export function MetricCard({ title, description, children, note }: MetricCardProps) {
  return (
    <Card>
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-bold text-headline-sm text-text-strong">
          {title}
        </Text>
        {description && <Text className="font-regular text-body-sm text-text-muted">{description}</Text>}
      </View>
      {children}
      {note && <Text className="font-regular text-body-sm text-text-muted">{note}</Text>}
    </Card>
  );
}
