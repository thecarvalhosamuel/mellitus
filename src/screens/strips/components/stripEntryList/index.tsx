import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { STRIP_KIND_LABELS } from '@/shared/constants/strips';
import { useTheme } from '@/shared/hooks/useTheme';
import { useTodayKey } from '@/shared/hooks/useTodayKey';
import type { StripEntry } from '@/shared/types/strips';
import { startOfDay } from '@/shared/utils/date';
import { formatDateKey, formatDayHeader } from '@/shared/utils/format';
import { formatStripCount } from '@/shared/utils/strips';

type StripEntryListProps = { entries: StripEntry[]; onEdit: (entry: StripEntry) => void };

const COLLAPSED_COUNT = 5;

/** Caixas e perdas registradas, da mais recente à mais antiga. Tocar abre a edição. */
export function StripEntryList({ entries, onEdit }: StripEntryListProps) {
  const { colors } = useTheme();
  const today = startOfDay(useTodayKey());
  const [expanded, setExpanded] = useState(false);
  if (entries.length === 0) return null;

  return (
    <View className="gap-sm">
      <Text className="font-bold text-label-sm uppercase text-text-muted">Registros</Text>
      {(expanded ? entries : entries.slice(0, COLLAPSED_COUNT)).map((entry) => {
        const day = [
          formatDayHeader(`${entry.dateKey}T12:00:00`, today),
          entry.time,
          entry.expiresOn && `Validade ${formatDateKey(entry.expiresOn)}`,
        ]
          .filter(Boolean)
          .join(' • ');
        const amount = `${entry.kind === 'pack' ? '+' : '−'}${entry.quantity}`;
        return (
          <Pressable
            key={entry.id}
            onPress={() => onEdit(entry)}
            accessibilityRole="button"
            accessibilityLabel={`${STRIP_KIND_LABELS[entry.kind]}, ${formatStripCount(entry.quantity)}, ${day}`}
            accessibilityHint="Abre a edição"
            className="min-h-control flex-row items-center gap-sm rounded border border-inset-border bg-inset p-3 active:bg-control">
            <View className="flex-1">
              <Text className="font-semibold text-label-lg text-text-strong">{STRIP_KIND_LABELS[entry.kind]}</Text>
              <Text className="font-regular text-body-sm text-text-secondary">{day}</Text>
            </View>
            <Text className="font-bold text-label-lg text-text-strong" style={{ fontVariant: ['tabular-nums'] }}>
              {amount}
            </Text>
            <Icon name="chevron-right" size={20} color={colors.textMuted} />
          </Pressable>
        );
      })}
      {entries.length > COLLAPSED_COUNT && (
        <Button
          label={expanded ? 'Mostrar menos' : `Ver todos (${entries.length})`}
          variant="ghost"
          onPress={() => setExpanded((e) => !e)}
          fullWidth
        />
      )}
    </View>
  );
}
