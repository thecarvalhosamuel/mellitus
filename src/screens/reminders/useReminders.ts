import { logError, logFailure } from '@/services/errorLog';
import { ensurePermission } from '@/services/notifications';
import { DEFAULT_SETTINGS } from '@/shared/constants/defaultSettings';
import { syncReminders } from '@/shared/hooks/useReminderSync';
import { useToast } from '@/shared/hooks/useToast';
import type { ExportReminders, ReminderSettings } from '@/shared/types/settings';
import { useSettingsStore } from '@/stores/settings';

/** Lembretes gravados na hora (DESIGN.md §5.5). useReminderSync reagenda ao ver a mudança. */
export function useReminders() {
  const toast = useToast();
  const reminders = useSettingsStore((s) => s.settings.reminders) ?? DEFAULT_SETTINGS.reminders;
  const exportReminders = useSettingsStore((s) => s.settings.exportReminders) ?? DEFAULT_SETTINGS.exportReminders;
  const alternating = useSettingsStore((s) => s.settings.frequency?.mode === 'alternating');

  const store = async (write: () => Promise<void>, turnedOn: boolean) => {
    try {
      await write();
    } catch (error) {
      logError('settings.reminders', error);
      toast.error('Não foi possível salvar os lembretes. Tente de novo.');
      return;
    }
    if (!turnedOn) return;
    const allowed = await ensurePermission(true).catch(() => false);
    if (!allowed) {
      toast.error('Para receber lembretes, permita as notificações do Mellitus nos ajustes do aparelho.');
      return;
    }
    // A gravação pode ter tentado agendar antes de a permissão existir.
    await syncReminders().catch(logFailure('reminders.sync'));
  };

  const setReminders = (next: ReminderSettings) =>
    void store(
      () => useSettingsStore.getState().update('reminders', next),
      next.alarmsEnabled && !reminders.alarmsEnabled,
    );

  const setExportReminders = (next: ExportReminders) =>
    void store(
      () => useSettingsStore.getState().update('exportReminders', next),
      (next.weeklyXlsx.enabled && !exportReminders.weeklyXlsx.enabled) ||
        (next.monthlyPdf.enabled && !exportReminders.monthlyPdf.enabled),
    );

  return { reminders, setReminders, exportReminders, setExportReminders, showRestDay: alternating };
}
