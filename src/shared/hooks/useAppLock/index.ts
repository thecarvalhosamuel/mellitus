import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Keyboard } from 'react-native';

import { confirmIdentity, hasDeviceSecurity } from '@/services/appLock';
import { logError } from '@/services/errorLog';
import { useAppLockStore } from '@/stores/appLock';
import { useSettingsStore } from '@/stores/settings';

/** Acompanha a saída e a volta ao app e pede o desbloqueio (DESIGN.md §13.8). */
export function useAppLock() {
  const enabled = useSettingsStore((s) => s.settings.appLock?.enabled ?? false);
  const status = useAppLockStore((s) => s.lock.status);
  const [unlocking, setUnlocking] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    // `inactive` (iOS) também acontece com o próprio pedido de Face ID: só `background` conta como sair.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'active') {
        useAppLockStore.getState().dispatch({ type: state, now: Date.now() });
      }
    });
    return () => subscription.remove();
  }, [enabled]);

  const unlock = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setUnlocking(true);
    try {
      // Sem nenhuma senha no aparelho não há o que pedir; bloquear aqui deixaria a pessoa sem os dados.
      if (!(await hasDeviceSecurity()) || (await confirmIdentity('Desbloquear o Mellitus'))) {
        useAppLockStore.getState().dispatch({ type: 'unlock' });
      }
    } catch (error) {
      logError('appLock.unlock', error);
      // Continua bloqueado; o botão permite tentar de novo.
    } finally {
      busy.current = false;
      setUnlocking(false);
    }
  }, []);

  const locked = status === 'locked';
  useEffect(() => {
    if (!locked) return;
    Keyboard.dismiss();
    void unlock();
  }, [locked, unlock]);

  return { locked, hidden: status !== 'unlocked', unlocking, unlock };
}
