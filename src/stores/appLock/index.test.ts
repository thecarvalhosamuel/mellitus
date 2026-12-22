import { runWhenUnlocked, useAppLockStore } from '.';

const { dispatch } = useAppLockStore.getState();

it('ação pedida com o app bloqueado espera o desbloqueio e roda uma vez', () => {
  const task = jest.fn();
  dispatch({ type: 'lock' });
  runWhenUnlocked(task);
  dispatch({ type: 'active', now: 1 });
  expect(task).not.toHaveBeenCalled();
  dispatch({ type: 'unlock' });
  dispatch({ type: 'lock' });
  dispatch({ type: 'unlock' });
  expect(task).toHaveBeenCalledTimes(1);
});

it('app liberado: roda na hora', () => {
  const task = jest.fn();
  runWhenUnlocked(task);
  expect(task).toHaveBeenCalledTimes(1);
});
