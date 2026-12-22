import { Text, View } from 'react-native';

import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import type { Regularity } from '@/shared/types/metrics';
import { formatNumber, formatShortDate } from '@/shared/utils/format';

import { MetricCard } from '../metricCard';

type RegularityCardProps = { regularity: Regularity };

const RECENT_SKIPS = 3;

/** Dias com registro, medições por dia e o que foi pulado. */
export function RegularityCard({ regularity }: RegularityCardProps) {
  const { daysWithReadings, totalDays, perDay, skips } = regularity;
  const recent = skips.slice(0, RECENT_SKIPS);
  const row = (label: string, value: string) => (
    <View accessible className="flex-row items-center gap-sm border-t border-inset-border pt-3">
      <Text className="flex-1 font-semibold text-label-md text-text-secondary">{label}</Text>
      <Text className="font-bold text-label-lg tabular-nums text-text-strong">{value}</Text>
    </View>
  );

  return (
    <MetricCard title="Regularidade">
      {row('Dias com registro', `${daysWithReadings} de ${totalDays} ${totalDays === 1 ? 'dia' : 'dias'}`)}
      {row('Medições por dia', perDay === null ? '—' : formatNumber(perDay, 1))}
      {row('Medições puladas', String(skips.length))}
      {recent.length > 0 && (
        <View className="gap-sm">
          <Text className="font-regular text-body-sm text-text-muted">
            {skips.length > RECENT_SKIPS ? `As ${RECENT_SKIPS} puladas mais recentes` : 'Motivos anotados'}
          </Text>
          {recent.map((skip) => (
            <View key={skip.id} accessible className="gap-xs">
              <Text className="font-semibold text-label-md text-text-strong">
                {formatShortDate(skip.createdAt)} · {READING_CONTEXTS[skip.context].label}
              </Text>
              <Text className="font-regular text-body-md text-text-secondary">{skip.note}</Text>
            </View>
          ))}
        </View>
      )}
    </MetricCard>
  );
}
