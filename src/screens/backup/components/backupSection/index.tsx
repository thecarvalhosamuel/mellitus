import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ToggleRow } from '@/components/ui/toggleRow';

type BackupSectionProps = {
  /** "22/12/2026", ou `undefined` se nenhum backup foi gerado. */
  lastBackup?: string;
  monthlyReminder: boolean;
  onReminderChange: (enabled: boolean) => void;
  exporting: boolean;
  onExport: () => void;
  restoring: boolean;
  onRestore: () => void;
};

/** Cópia de segurança em arquivo: gerar, restaurar e lembrete mensal (DESIGN.md §13.6). */
export function BackupSection({
  lastBackup,
  monthlyReminder,
  onReminderChange,
  exporting,
  onExport,
  restoring,
  onRestore,
}: BackupSectionProps) {
  return (
    <Card>
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-bold text-headline-sm text-text-strong">
          Backup dos dados
        </Text>
        <Text className="font-regular text-body-sm text-text-secondary">
          Guarda tudo num arquivo: leituras, fitas, padrões, anexos e configurações. Salve em um lugar seguro, fora deste
          aparelho. O arquivo não tem senha e contém dados de saúde.
        </Text>
        <Text className="font-semibold text-body-sm text-text-muted" style={{ fontVariant: ['tabular-nums'] }}>
          {lastBackup ? `Último backup gerado em ${lastBackup}` : 'Nenhum backup gerado ainda'}
        </Text>
      </View>
      <ToggleRow
        icon="event-repeat"
        title="Lembrete mensal"
        description="Um aviso todo dia 1º às 09:00 para gerar um backup novo."
        value={monthlyReminder}
        onValueChange={onReminderChange}
      />
      <View className="gap-sm">
        <Button
          label="Fazer backup"
          icon="save-alt"
          variant="secondary"
          fullWidth
          onPress={onExport}
          loading={exporting}
          loadingLabel="Gerando…"
          disabled={restoring}
        />
        <Button
          label="Restaurar backup"
          icon="restore"
          variant="ghost"
          fullWidth
          onPress={onRestore}
          loading={restoring}
          loadingLabel="Abrindo…"
          disabled={exporting}
          accessibilityHint="Escolhe um arquivo e pede confirmação antes de substituir os dados"
        />
      </View>
    </Card>
  );
}
