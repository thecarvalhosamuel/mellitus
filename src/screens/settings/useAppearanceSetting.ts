import { logError } from '@/services/errorLog';
import { useToast } from '@/shared/hooks/useToast';
import type { Appearance } from '@/shared/types/settings';
import { useSettingsStore } from '@/stores/settings';

/** Tema do app, aplicado e gravado na hora. */
export function useAppearanceSetting() {
  const toast = useToast();
  const value = useSettingsStore((s) => s.settings.appearance ?? 'system');

  const onChange = (appearance: Appearance) =>
    useSettingsStore
      .getState()
      .update('appearance', appearance)
      .catch((error: unknown) => {
        logError('settings.appearance', error);
        toast.error('Não foi possível trocar a aparência.');
      });

  return { value, onChange };
}
