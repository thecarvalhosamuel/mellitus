import { Pressable, Text, View } from 'react-native';

import { ContextChip } from '@/components/glucose/contextChip';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import { useTheme } from '@/shared/hooks/useTheme';
import type { SkippedMoment } from '@/shared/types/schedule';
import { formatTime } from '@/shared/utils/format';

type SkippedRowProps = { skip: SkippedMoment; onPress: () => void };

/** Medição prevista que foi pulada: hora em que foi pulada, momento e a nota obrigatória. Toque para editar ou excluir. */
export function SkippedRow({ skip, onPress }: SkippedRowProps) {
  const { colors } = useTheme();
  const label = READING_CONTEXTS[skip.context].label;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Toque para editar a nota ou excluir"
      accessibilityLabel={`${label}: medição pulada às ${formatTime(skip.createdAt)}. Nota: ${skip.note}`}
      className="gap-sm rounded-card border border-dashed border-inset-border bg-inset p-md active:bg-control">
      <View className="flex-row items-center justify-between gap-sm">
        <View className="flex-1 flex-row items-center gap-sm">
          <Text className="font-semibold text-label-lg text-text-strong tabular-nums">{formatTime(skip.createdAt)}</Text>
          <ContextChip context={skip.context} />
        </View>
        <Badge label="Pulada" icon="skip-next" />
      </View>
      <View className="flex-row items-start gap-sm">
        <Icon name="notes" size={16} color={colors.textMuted} />
        <Text className="flex-1 font-regular text-body-sm text-text-secondary">{skip.note}</Text>
      </View>
    </Pressable>
  );
}
