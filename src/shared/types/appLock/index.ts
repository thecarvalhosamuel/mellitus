/** `covered`: em segundo plano, conteúdo escondido, sem decidir ainda se pede desbloqueio. */
export type AppLockState =
  | { status: 'unlocked' }
  | { status: 'covered'; since: number }
  | { status: 'locked' };

export type AppLockEvent = { type: 'background' | 'active'; now: number } | { type: 'lock' } | { type: 'unlock' };
