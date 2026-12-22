import type { AppLockEvent, AppLockState } from '@/shared/types/appLock';

/** Fora do app por menos que isso, não pede desbloqueio de novo. */
export const APP_LOCK_GRACE_MS = 60_000;

/** Transições do bloqueio. Bloqueado, só `unlock` libera. */
export function nextAppLockState(state: AppLockState, event: AppLockEvent): AppLockState {
  switch (event.type) {
    case 'lock':
      return { status: 'locked' };
    case 'unlock':
      return { status: 'unlocked' };
    case 'background':
      return state.status === 'unlocked' ? { status: 'covered', since: event.now } : state;
    case 'active': {
      if (state.status !== 'covered') return state;
      const away = event.now - state.since;
      // Tempo negativo = relógio do aparelho atrasado: na dúvida, bloqueia.
      return away >= 0 && away < APP_LOCK_GRACE_MS ? { status: 'unlocked' } : { status: 'locked' };
    }
  }
}
