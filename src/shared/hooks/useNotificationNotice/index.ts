import { useNotificationPermission } from '@/shared/hooks/useNotificationPermission';
import { wantsNotifications } from '@/shared/utils/settingsSummary';
import { useSettingsStore } from '@/stores/settings';

/** Aviso de lembretes ligados sem permissão do aparelho; `null` quando não há o que avisar. */
export function useNotificationNotice() {
  const wanted = useSettingsStore((s) => wantsNotifications(s.settings));
  const { status, request } = useNotificationPermission();
  if (!wanted || status === null || status === 'granted') return null;
  return { blocked: status === 'blocked', onRequest: () => void request() };
}
