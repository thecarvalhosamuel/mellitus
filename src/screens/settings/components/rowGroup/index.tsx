import { Children, type ReactNode } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { cn } from '@/shared/utils/cn';

type RowGroupProps = { children: ReactNode };

/** Linhas de um mesmo assunto num só card, separadas por divisórias. */
export function RowGroup({ children }: RowGroupProps) {
  return (
    <Card>
      {/* As linhas já têm respiro próprio: compensa parte do padding do card. */}
      <View className="-my-sm">
        {Children.toArray(children).map((row, index) => (
          <View key={index} className={cn('py-xs', index > 0 && 'border-t border-card-border')}>
            {row}
          </View>
        ))}
      </View>
    </Card>
  );
}
