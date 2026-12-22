import type { AppLockState } from '@/shared/types/appLock';

import { APP_LOCK_GRACE_MS, nextAppLockState } from '.';

const covered: AppLockState = { status: 'covered', since: 1_000_000 };
const back = (after: number) => nextAppLockState(covered, { type: 'active', now: 1_000_000 + after }).status;

it('esconde o conteúdo ao sair e libera se a volta for rápida', () => {
  expect(nextAppLockState({ status: 'unlocked' }, { type: 'background', now: 1_000_000 })).toEqual(covered);
  expect(back(0)).toBe('unlocked');
  expect(back(APP_LOCK_GRACE_MS - 1)).toBe('unlocked');
});

it('bloqueia depois de 1 minuto fora ou se o relógio voltou', () => {
  expect(back(APP_LOCK_GRACE_MS)).toBe('locked');
  expect(back(-1)).toBe('locked');
});

it('bloqueado, sair e voltar não libera: só o desbloqueio', () => {
  const locked: AppLockState = { status: 'locked' };
  expect(nextAppLockState(locked, { type: 'background', now: 1 })).toEqual(locked);
  expect(nextAppLockState(locked, { type: 'active', now: 2 })).toEqual(locked);
  expect(nextAppLockState(locked, { type: 'unlock' })).toEqual({ status: 'unlocked' });
});
