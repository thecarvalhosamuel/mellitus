import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/shared/hooks/useTheme';
import type { ClinicalPattern } from '@/shared/types/pattern';
import { formatTargetRange } from '@/shared/utils/format';
import { getPostprandialTargets } from '@/shared/utils/pattern';

type GoalsCardProps = { pattern: ClinicalPattern | null; onPress: () => void };

/** Padrão ativo com as metas principais; abre a tela Metas (DESIGN.md §5.5). */
export function GoalsCard({ pattern, onPress }: GoalsCardProps) {
  const { colors } = useTheme();
  const targets = pattern && [
    `Jejum ${formatTargetRange(pattern.fasting)}`,
    ...getPostprandialTargets(pattern).map((p) => `${p.windowHours}h pós ${formatTargetRange(p.target)}`),
  ].join(' · ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={['Metas e padrão', pattern?.name, targets].filter(Boolean).join('. ')}
      accessibilityHint="Abre a escolha do padrão de acompanhamento"
      className="active:opacity-80">
      <Card className="flex-row items-center gap-sm">
        <View className="h-10 w-10 items-center justify-center rounded-cta bg-primary-tint">
          <Icon name="track-changes" size={22} color={colors.onPrimaryTint} />
        </View>
        <View className="flex-1">
          <Text className="font-bold text-headline-sm text-text-strong">Metas e padrão</Text>
          <Text className="font-semibold text-body-md text-text-secondary">{pattern?.name ?? 'Escolha seu padrão'}</Text>
          {targets && <Text className="font-regular text-body-sm tabular-nums text-text-muted">{targets}</Text>}
        </View>
        <Icon name="chevron-right" size={22} color={colors.textMuted} />
      </Card>
    </Pressable>
  );
}
