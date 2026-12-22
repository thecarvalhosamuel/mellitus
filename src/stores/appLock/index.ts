import { create } from 'zustand';

import type { AppLockEvent, AppLockState } from '@/shared/types/appLock';
import { nextAppLockState } from '@/shared/utils/appLock';

type AppLockStore = { lock: AppLockState; dispatch(event: AppLockEvent): void };

/** Estado do bloqueio nesta sessão (só em memória). Se está ligado, fica em `settings.appLock`. */
export const useAppLockStore = create<AppLockStore>()((set, get) => ({
  lock: { status: 'unlocked' },
  dispatch: (event) => {
    const lock = nextAppLockState(get().lock, event);
    if (lock !== get().lock) set({ lock });
  },
}));

/** Roda já ou assim que o app for liberado (ex.: toque num lembrete com o app bloqueado). */
export function runWhenUnlocked(task: () => void): void {
  if (useAppLockStore.getState().lock.status === 'unlocked') {
    task();
    return;
  }
  const stop = useAppLockStore.subscribe(({ lock }) => {
    if (lock.status !== 'unlocked') return;
    stop();
    task();
  });
}
