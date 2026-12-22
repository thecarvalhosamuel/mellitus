import { useState } from 'react';

import { confirmIdentity, hasDeviceSecurity } from '@/services/appLock';
import { logError } from '@/services/errorLog';
import { useToast } from '@/shared/hooks/useToast';
import { useSettingsStore } from '@/stores/settings';

/** Liga e desliga o bloqueio, sempre confirmando quem está com o aparelho. Grava na hora. */
export function useAppLockSetting() {
  const toast = useToast();
  const enabled = useSettingsStore((s) => s.settings.appLock?.enabled ?? false);
  const [changing, setChanging] = useState(false);

  const change = async (next: boolean) => {
    if (changing) return;
    setChanging(true);
    try {
      const secure = await hasDeviceSecurity();
      if (next && !secure) {
        toast.error('Configure uma senha, digital ou rosto nos ajustes do aparelho para usar o bloqueio.');
        return;
      }
      if (secure && !(await confirmIdentity(next ? 'Ligar o bloqueio do Mellitus' : 'Desligar o bloqueio do Mellitus'))) return;
      await useSettingsStore.getState().update('appLock', { enabled: next });
      toast.success(next ? 'Bloqueio ligado.' : 'Bloqueio desligado.');
    } catch (error) {
      logError('appLock.change', error);
      toast.error('Não foi possível mudar o bloqueio. Tente de novo.');
    } finally {
      setChanging(false);
    }
  };

  return { enabled, changing, onChange: change };
}
