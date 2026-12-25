import { logError } from '@/services/errorLog';
import { ensurePermission } from '@/services/notifications';
import { useBackupExport } from '@/shared/hooks/useBackupExport';
import { useBackupRestore } from '@/shared/hooks/useBackupRestore';
import { useToast } from '@/shared/hooks/useToast';
import { formatBackupDate } from '@/shared/utils/backup';
import { useSettingsStore } from '@/stores/settings';

/** Backup em Ajustes. O lembrete é gravado na hora; useReminderSync reagenda ao ver a mudança. */
export function useBackup() {
  const toast = useToast();
  const backup = useSettingsStore((s) => s.settings.backup);
  const { exporting, run } = useBackupExport();
  const { restoring, pick } = useBackupRestore();

  const setReminder = async (monthlyReminder: boolean) => {
    try {
      // Permissão antes de gravar: a gravação já dispara o agendamento.
      const allowed = !monthlyReminder || (await ensurePermission(true));
      await useSettingsStore.getState().update('backup', { ...backup, monthlyReminder });
      if (!allowed) toast.error('Para receber o lembrete, permita as notificações do Mellitus nos ajustes do aparelho.');
    } catch (error) {
      logError('backup.reminder', error);
      toast.error('Não foi possível salvar o lembrete. Tente de novo.');
    }
  };

  return {
    lastBackup: backup?.lastBackupAt && formatBackupDate(backup.lastBackupAt),
    monthlyReminder: backup?.monthlyReminder ?? false,
    onReminderChange: setReminder,
    exporting,
    onExport: run,
    restoring,
    onRestore: pick,
  };
}
