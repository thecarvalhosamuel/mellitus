import { useTodayKey } from '@/shared/hooks/useTodayKey';
import { getBackupNotice } from '@/shared/utils/backup';
import { startOfDay } from '@/shared/utils/date';
import { useHistoryStore } from '@/stores/history';
import { useSettingsStore } from '@/stores/settings';

/** Props do aviso de backup, ou `null` quando não há o que lembrar. */
export function useBackupNotice(onExport: () => void, exporting: boolean) {
  const backup = useSettingsStore((s) => s.settings.backup);
  const months = useHistoryStore((s) => s.months);
  const todayKey = useTodayKey();
  const message = getBackupNotice(
    backup,
    months.reduce((sum, m) => sum + m.total, 0),
    startOfDay(todayKey),
  );
  return message ? { message, onExport, exporting } : null;
}
