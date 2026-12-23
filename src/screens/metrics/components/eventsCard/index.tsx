import { Text, View } from 'react-native';

import { SubBlock } from '@/components/ui/subBlock';
import { GLUCOSE_STATUS } from '@/shared/constants/glucose';
import { useTodayKey } from '@/shared/hooks/useTodayKey';
import type { GlucoseEvents } from '@/shared/types/metrics';
import type { GlucoseStatus } from '@/shared/types/reading';
import { startOfDay } from '@/shared/utils/date';
import { formatReadingMoment } from '@/shared/utils/format';
import { describeEpisode, formatEpisodeCount } from '@/shared/utils/hypoEpisode';
import { cn } from '@/shared/utils/cn';
import { formatLastEvent, formatMomentCounts, METRICS_NOTES } from '@/shared/utils/metrics/format';

import { MetricCard } from '../metricCard';

type EventsCardProps = { events: GlucoseEvents };

/** Quantas hipos e hipers, em que momentos e a última de cada. */
export function EventsCard({ events }: EventsCardProps) {
  const today = startOfDay(useTodayKey());
  const counts: { status: GlucoseStatus; count: number }[] = [
    { status: 'severe-hypo', count: events.severeHypo },
    { status: 'hypo', count: events.hypo },
    { status: 'severe-hyper', count: events.severeHyper },
  ];
  const details = [
    events.lastHypo && { title: 'Hipos', moments: events.hypoMoments, last: events.lastHypo },
    events.lastHyper && { title: 'Hipers', moments: events.hyperMoments, last: events.lastHyper },
  ].filter((d) => d !== null);

  const [lastUnmeasured] = events.unmeasuredHypos;

  if (details.length === 0 && !lastUnmeasured) {
    return (
      <MetricCard title="Hipos e hipers">
        <Text className="font-regular text-body-md text-text-secondary">
          Nenhuma hipo ou hiper registrada neste período.
        </Text>
      </MetricCard>
    );
  }

  return (
    <MetricCard title="Hipos e hipers" note={METRICS_NOTES.events}>
      <View className="flex-row gap-sm">
        {counts.map(({ status, count }) => (
          <SubBlock key={status} className="flex-1 items-center">
            <View accessible accessibilityLabel={`${GLUCOSE_STATUS[status].label}: ${count}`} className="items-center gap-xs">
              <Text
                className={cn(
                  'font-bold text-headline-lg tabular-nums',
                  count > 0 ? 'text-status-danger-value' : 'text-text-strong',
                )}>
                {count}
              </Text>
              <Text className="text-center font-semibold text-label-sm text-text-muted">
                {GLUCOSE_STATUS[status].label}
              </Text>
            </View>
          </SubBlock>
        ))}
      </View>
      {details.map(({ title, moments, last }) => (
        <View key={title} accessible className="gap-xs border-t border-inset-border pt-3">
          <Text className="font-bold text-label-lg text-text-strong">{title}</Text>
          <Text className="font-regular text-body-md text-text-secondary">{formatMomentCounts(moments)}</Text>
          <Text className="font-regular text-body-sm tabular-nums text-text-muted">Última: {formatLastEvent(last, today)}</Text>
        </View>
      ))}
      {lastUnmeasured && (
        <View accessible className="gap-xs border-t border-inset-border pt-3">
          <Text className="font-bold text-label-lg text-text-strong">Hipos sem medição</Text>
          <Text className="font-regular text-body-md tabular-nums text-text-secondary">
            {formatEpisodeCount(events.unmeasuredHypos)} · fora da média e do % no alvo
          </Text>
          <Text className="font-regular text-body-sm tabular-nums text-text-muted">
            Última: {formatReadingMoment(lastUnmeasured.timestamp, today)} · {describeEpisode(lastUnmeasured)}
          </Text>
        </View>
      )}
    </MetricCard>
  );
}
