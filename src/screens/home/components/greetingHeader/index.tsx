import { Text, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { formatLongDate } from '@/shared/utils/format';
import type { PregnancyStatus } from '@/shared/utils/pregnancy';

import { PregnancyLine } from './components/pregnancyLine';

type GreetingHeaderProps = {
  name?: string;
  /** "YYYY-MM-DD" */
  todayKey: string;
  /** Gestação em curso (diabetes gestacional com semanas ou DPP informadas). */
  pregnancy: PregnancyStatus | null;
  patternName?: string;
};

/** "Olá, Carlos" + data por extenso + gestação (se houver) + pill do padrão ativo (DESIGN.md §5.1). */
export function GreetingHeader({ name, todayKey, pregnancy, patternName }: GreetingHeaderProps) {
  const firstName = name?.trim().split(/\s+/)[0];

  return (
    <View className="gap-xs">
      <Text accessibilityRole="header" className="font-bold text-headline-lg text-text-strong">
        {firstName ? `Olá, ${firstName}` : 'Olá!'}
      </Text>
      <Text className="font-regular text-body-sm text-text-secondary">{formatLongDate(`${todayKey}T12:00:00`)}</Text>
      {pregnancy && <PregnancyLine {...pregnancy} />}
      {patternName && (
        <View className="mt-xs">
          <Badge label={patternName} tone="primary" icon="tune" />
        </View>
      )}
    </View>
  );
}
