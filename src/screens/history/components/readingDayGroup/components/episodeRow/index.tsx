import { Pressable, Text, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import { formatTime } from '@/shared/utils/format';
import { describeEpisode, episodeLabel } from '@/shared/utils/hypoEpisode';

type EpisodeRowProps = { episode: HypoEpisode; onPress: () => void };

/** Hipo sem valor medido: hora, gravidade, sinais e nota. Toque para editar ou excluir. */
export function EpisodeRow({ episode, onPress }: EpisodeRowProps) {
  const time = formatTime(episode.timestamp);
  const label = episodeLabel(episode);
  const signs = describeEpisode(episode);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Toque para editar ou excluir"
      accessibilityLabel={`${label} sem medição às ${time}. ${signs}.${episode.note ? ` Nota: ${episode.note}` : ''}`}
      className="gap-sm rounded-card border border-dashed border-status-danger-border bg-inset p-md active:bg-control">
      <View className="flex-row items-center justify-between gap-sm">
        <View className="flex-1 flex-row items-center gap-sm">
          <Text className="font-semibold text-label-lg text-text-strong tabular-nums">{time}</Text>
          <Text className="shrink font-medium text-body-sm text-text-muted">Sem medição</Text>
        </View>
        <Badge label={label} tone="danger" icon="arrow-downward" />
      </View>
      <Text className="font-regular text-body-sm text-text-secondary">{signs}</Text>
      {episode.note && <Text className="font-regular text-body-sm text-text-muted">{episode.note}</Text>}
    </Pressable>
  );
}
