import { Text, View } from 'react-native';

import { TimeInRangeBar } from '@/components/glucose/timeInRangeBar';
import { TIR_GOAL } from '@/shared/constants/glucose';
import { MIN_SAMPLE } from '@/shared/constants/metrics';
import { cn } from '@/shared/utils/cn';
import { formatPercent } from '@/shared/utils/format';
import { formatReadings, formatSample } from '@/shared/utils/metrics/format';
import type { PeriodStats } from '@/shared/utils/stats';

import { MetricCard } from '../metricCard';

type SummaryCardProps = { periodLabel: string; stats: PeriodStats };

/** % das leituras no alvo em destaque, com a distribuição abaixo / no alvo / acima. */
export function SummaryCard({ periodLabel, stats }: SummaryCardProps) {
  const enough = stats.tirCount >= MIN_SAMPLE;
  const withoutTarget = stats.count - stats.tirCount;
  const value = stats.tirCount === 0 ? 'Sem meta' : formatSample(stats.tir.inRange, stats.tirCount, formatPercent);
  const base = [formatReadings(stats.count), withoutTarget > 0 && `${withoutTarget} sem meta`].filter(Boolean).join(' · ');

  return (
    <MetricCard title="Leituras no alvo" description={periodLabel}>
      <View accessible className="gap-xs">
        <Text
          className={cn(
            'font-bold tabular-nums',
            enough ? 'text-display-numeric' : 'text-headline-sm',
            !enough
              ? 'text-text-secondary'
              : stats.tir.inRange > TIR_GOAL
                ? 'text-status-in-range-fg'
                : 'text-status-off-target-fg',
          )}>
          {value}
        </Text>
        <Text className="font-regular text-body-sm tabular-nums text-text-muted">
          Meta: &gt;{formatPercent(TIR_GOAL)} · {base}
        </Text>
      </View>
      {enough && <TimeInRangeBar tir={stats.tir} />}
    </MetricCard>
  );
}
