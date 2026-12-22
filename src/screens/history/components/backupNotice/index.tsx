import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/shared/hooks/useTheme';

type BackupNoticeProps = { message: string; exporting: boolean; onExport: () => void };

/** Lembra, com calma, de guardar uma cópia dos dados (DESIGN.md §13.6). */
export function BackupNotice({ message, exporting, onExport }: BackupNoticeProps) {
  const { colors } = useTheme();

  return (
    <View className="gap-sm rounded-card border border-status-off-target-border bg-status-off-target-bg p-md">
      <View className="flex-row gap-sm">
        <Icon name="save-alt" size={22} color={colors.status.offTarget.fg} />
        <View className="flex-1 gap-xs">
          <Text className="font-bold text-label-lg text-text-strong">Hora de um backup</Text>
          <Text className="font-regular text-body-sm text-text-secondary">{message}</Text>
        </View>
      </View>
      <Button
        label="Fazer backup"
        icon="save-alt"
        variant="secondary"
        fullWidth
        onPress={onExport}
        loading={exporting}
        loadingLabel="Gerando…"
      />
    </View>
  );
}
