import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import { useTheme } from '@/shared/hooks/useTheme';
import type { MomentRank } from '@/shared/utils/comparison';
import { formatPercent } from '@/shared/utils/format';

type MomentRankRowProps = { position: number; moment: MomentRank };

/** Posição, momento, % fora da meta, direção (acima/abaixo) e o período anterior. */
export function MomentRankRow({ position, moment }: MomentRankRowProps) {
  const { colors } = useTheme();
  const { label, icon } = READING_CONTEXTS[moment.context];
  const share = `${formatPercent(moment.share)} fora`;
  const detail = [
    `${moment.outside} de ${moment.total} ${moment.total === 1 ? 'medição' : 'medições'}`,
    moment.above > 0 && `${moment.above} acima`,
    moment.below > 0 && `${moment.below} abaixo`,
  ]
    .filter(Boolean)
    .join(' · ');
  const before =
    moment.previousShare === null
      ? 'Sem medições com meta no período anterior'
      : `Período anterior: ${formatPercent(moment.previousShare)} fora`;
  const few = moment.fewReadings ? 'Poucas medições para tirar conclusões' : null;

  return (
    <View
      accessible
      accessibilityLabel={[`${position}º: ${label}`, `${share} da meta`, detail, before, few].filter(Boolean).join('. ')}
      className="gap-xs border-t border-inset-border pt-3">
      <View className="flex-row items-center gap-sm">
        <Text className="font-bold text-label-md tabular-nums text-text-muted">{position}.</Text>
        <Icon name={icon} size={20} color={colors.textMuted} />
        <Text className="flex-1 font-bold text-label-lg text-text-strong">{label}</Text>
        <Text className="font-bold text-label-lg tabular-nums text-status-off-target-fg">{share}</Text>
      </View>
      <View className="h-2 flex-row overflow-hidden rounded-full bg-track">
        <View className="h-full bg-status-off-target-base" style={{ flex: moment.share }} />
        <View style={{ flex: 1 - moment.share }} />
      </View>
      <Text className="font-regular text-body-sm tabular-nums text-text-secondary">{detail}</Text>
      <Text className="font-regular text-body-sm tabular-nums text-text-muted">{before}</Text>
      {few && <Text className="font-regular text-body-sm text-text-muted">{few}</Text>}
    </View>
  );
}
