import { msUntilNextDay, startOfDay, toDateKey } from '.';

it('início do dia é a meia-noite local', () => {
  expect(startOfDay('2026-12-23')).toEqual(new Date(2026, 11, 23));
  expect(toDateKey(startOfDay('2024-02-29'))).toBe('2024-02-29');
});

it('tempo até o próximo dia, inclusive na virada do ano', () => {
  expect(msUntilNextDay(new Date(2026, 11, 23, 23, 59, 30))).toBe(30_000);
  const newYear = new Date(2026, 11, 31, 20);
  expect(new Date(newYear.getTime() + msUntilNextDay(newYear))).toEqual(new Date(2027, 0, 1));
});
