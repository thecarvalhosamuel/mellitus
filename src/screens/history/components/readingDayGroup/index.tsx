import { Text, View } from 'react-native';

import { useTodayKey } from '@/shared/hooks/useTodayKey';
import { cn } from '@/shared/utils/cn';
import { startOfDay } from '@/shared/utils/date';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { SkippedMoment } from '@/shared/types/schedule';
import { formatDayHeader, formatReadingCount } from '@/shared/utils/format';
import type { HistoryEntry } from '@/shared/utils/history';

import { EpisodeRow } from './components/episodeRow';
import { ReadingRow } from './components/readingRow';
import { SkippedRow } from './components/skippedRow';

type ReadingDayGroupProps = {
  dateKey: string;
  /** Leituras, medições puladas e hipos sem medição do dia, já na ordem escolhida. */
  entries: HistoryEntry[];
  readingCount: number;
  skippedCount: number;
  episodeCount: number;
  onPressReading: (id: string) => void;
  onPressSkip: (skip: SkippedMoment) => void;
  onPressEpisode: (episode: HypoEpisode) => void;
};

/** Cabeçalho do dia (dot primary para hoje) + linhas de registro e medições puladas (DESIGN.md §5.2). */
export function ReadingDayGroup({
  dateKey,
  entries,
  readingCount,
  skippedCount,
  episodeCount,
  onPressReading,
  onPressSkip,
  onPressEpisode,
}: ReadingDayGroupProps) {
  const todayKey = useTodayKey();
  const isToday = dateKey === todayKey;

  return (
    <View className="gap-sm">
      <View className="flex-row items-center gap-sm" accessibilityRole="header">
        <View className={cn('h-2 w-2 rounded-full', isToday ? 'bg-primary' : 'bg-status-context-border')} />
        <Text className="flex-1 font-bold text-label-lg text-text-strong">
          {formatDayHeader(startOfDay(dateKey), startOfDay(todayKey))}
        </Text>
        <Text className="font-medium text-body-sm text-text-muted">{formatReadingCount(readingCount, skippedCount, episodeCount)}</Text>
      </View>
      {entries.map((entry) =>
        entry.kind === 'reading' ? (
          <ReadingRow key={entry.id} reading={entry.reading} onPress={() => onPressReading(entry.id)} />
        ) : entry.kind === 'episode' ? (
          <EpisodeRow key={entry.id} episode={entry.episode} onPress={() => onPressEpisode(entry.episode)} />
        ) : (
          <SkippedRow key={entry.id} skip={entry.skip} onPress={() => onPressSkip(entry.skip)} />
        ),
      )}
    </View>
  );
}
