import { Text, View } from 'react-native';

import { TimeInRangeBar } from '@/components/glucose/timeInRangeBar';
import { Icon } from '@/components/ui/icon';
import { MIN_SAMPLE } from '@/shared/constants/metrics';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import { useTheme } from '@/shared/hooks/useTheme';
import type { MomentMetric } from '@/shared/types/metrics';
import { formatPercent } from '@/shared/utils/format';
import { formatMomentMean, formatReadings, formatSpread } from '@/shared/utils/metrics/format';

type MomentMetricRowProps = { moment: MomentMetric };

/** Momento, nº de medições, média, mín–máx, distribuição e o período anterior. */
export function MomentMetricRow({ moment }: MomentMetricRowProps) {
  const { colors } = useTheme();
  const { label, icon } = READING_CONTEXTS[moment.context];
  const { stats, outsideShare, previousOutsideShare } = moment;
  const showBar = stats.tirCount >= MIN_SAMPLE;

  const values = `Média: ${formatMomentMean(stats)} · Mín–máx: ${formatSpread(stats)}`;
  const target =
    outsideShare === null
      ? 'Sem meta neste momento'
      : showBar
        ? [
            `${formatPercent(outsideShare)} fora da meta`,
            previousOutsideShare !== null && `período anterior: ${formatPercent(previousOutsideShare)}`,
          ]
            .filter(Boolean)
            .join(' · ')
        : null;
  const distribution = showBar
    ? `${formatPercent(stats.tir.below)} abaixo, ${formatPercent(stats.tir.inRange)} no alvo, ${formatPercent(stats.tir.above)} acima`
    : null;

  return (
    <View
      accessible
      accessibilityLabel={[label, formatReadings(stats.count), values, distribution, target].filter(Boolean).join('. ')}
      className="gap-sm border-t border-inset-border pt-3">
      <View className="flex-row items-center gap-sm">
        <Icon name={icon} size={20} color={colors.textMuted} />
        <Text className="flex-1 font-bold text-label-lg text-text-strong">{label}</Text>
        <Text className="font-regular text-body-sm tabular-nums text-text-muted">{formatReadings(stats.count)}</Text>
      </View>
      <Text className="font-regular text-body-md tabular-nums text-text-secondary">{values}</Text>
      {showBar && <TimeInRangeBar tir={stats.tir} />}
      {target && <Text className="font-regular text-body-sm tabular-nums text-text-muted">{target}</Text>}
    </View>
  );
}
