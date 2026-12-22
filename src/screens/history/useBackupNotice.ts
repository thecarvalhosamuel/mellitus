import { getBackupNotice } from '@/shared/utils/backup';
import { useHistoryStore } from '@/stores/history';
import { useSettingsStore } from '@/stores/settings';

/** Props do aviso de backup, ou `null` quando não há o que lembrar. */
export function useBackupNotice(onExport: () => void, exporting: boolean) {
  const backup = useSettingsStore((s) => s.settings.backup);
  const months = useHistoryStore((s) => s.months);
  const message = getBackupNotice(
    backup,
    months.reduce((sum, m) => sum + m.total, 0),
  );
  return message ? { message, onExport, exporting } : null;
}
