import { STRIP_LEVEL_LABELS } from '@/shared/constants/strips';
import { useStripForecast } from '@/shared/hooks/useStripForecast';
import { useTodayKey } from '@/shared/hooks/useTodayKey';
import { formatBackupDate } from '@/shared/utils/backup';
import {
  describeFrequency,
  describePattern,
  describeProfile,
  describeReminders,
  describeStrips,
} from '@/shared/utils/settingsSummary';
import { getStripLevel } from '@/shared/utils/strips';
import { usePatternsStore } from '@/stores/patterns';
import { useSettingsStore } from '@/stores/settings';
import { useStripsStore } from '@/stores/strips';

/** Valor atual mostrado em cada linha de Ajustes. */
export function useSettingsSummary() {
  const settings = useSettingsStore((s) => s.settings);
  const pattern = usePatternsStore((s) => s.active);
  const balance = useStripsStore((s) => s.balance);
  const { expiryNotices } = useStripForecast();
  const todayKey = useTodayKey();

  const level = balance === null ? 'ok' : getStripLevel(balance);
  const expiring = expiryNotices.some((notice) => notice.attention);
  const lastBackupAt = settings.backup?.lastBackupAt;

  return {
    name: settings.profile?.name || 'Perfil',
    profile: describeProfile(settings.profile, todayKey),
    pattern: describePattern(pattern),
    frequency: describeFrequency(settings.frequency, todayKey),
    strips: describeStrips(balance),
    /** Etiqueta âmbar quando as fitas pedem atenção. */
    stripsAlert: level !== 'ok' ? STRIP_LEVEL_LABELS[level] : expiring ? 'Ver validade' : undefined,
    reminders: describeReminders(settings.reminders, settings.exportReminders),
    backup: lastBackupAt ? `Último backup em ${formatBackupDate(lastBackupAt)}` : 'Nenhum backup gerado ainda',
  };
}
