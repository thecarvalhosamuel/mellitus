import { DEFAULT_SETTINGS } from '@/shared/constants/defaultSettings';
import { getCycleDay, getDayMoments } from '@/shared/utils/cycle';

import {
  applyOnboardingRoutine,
  cyclePeriod,
  cyclePosition,
  cycleStartFor,
  setMomentTime,
  setMyRoutineMoments,
  withMomentTimes,
} from '.';

const base = { ...DEFAULT_SETTINGS.frequency, cycleStart: '2024-10-21' };
const today = '2024-10-24';

describe('ciclo', () => {
  it('período por modo', () => {
    expect(cyclePeriod('alternating')).toBe(2);
    expect(cyclePeriod('every-72h')).toBe(3);
    expect(cyclePeriod('3x')).toBeNull();
  });

  it('escolher "hoje é Dia B" ajusta o início e o ciclo confirma', () => {
    const frequency = { ...base, mode: 'alternating' as const, cycleStart: cycleStartFor(1, today) };
    expect(cyclePosition(frequency, today)).toBe(1);
    expect(getCycleDay(today, frequency.cycleStart)).toBe('B');
  });

  it('72h: "próxima medição amanhã" mede amanhã e não hoje', () => {
    const frequency = { ...base, mode: 'every-72h' as const, cycleStart: cycleStartFor(2, today) };
    expect(getDayMoments(frequency, today)).toEqual([]);
    expect(getDayMoments(frequency, '2024-10-25')).toHaveLength(1);
  });
});

describe('setMomentTime', () => {
  it('troca só o horário do momento escolhido', () => {
    const next = setMomentTime(base, 'dayA', 1, '13:30');
    expect(next.dayA?.moments.map((m) => m.time)).toEqual(['07:00', '13:30', '22:00']);
    expect(base.dayA?.moments[1].time).toBe('14:00');
  });
});

describe('rotina do cadastro', () => {
  it('usa o horário padrão quando nada foi escolhido', () => {
    expect(withMomentTimes(['fasting', 'bedtime'], { bedtime: '23:00' })).toEqual([
      { context: 'fasting', time: '07:00' },
      { context: 'bedtime', time: '23:00' },
    ]);
  });

  it('salva como Minha Rotina ativa e também como Personalizado', () => {
    const next = applyOnboardingRoutine(base, ['fasting', 'post-meal-1h'], { fasting: '06:30' });
    expect(next.mode).toBe('my-routine');
    expect(next.myRoutine?.moments).toEqual([
      { context: 'fasting', time: '06:30' },
      { context: 'post-meal-1h', time: '13:00' },
    ]);
    expect(getDayMoments({ ...next, mode: 'custom' }, today)).toEqual(next.myRoutine?.moments);
    expect(next.dayA).toEqual(base.dayA);
  });

  it('mudar os momentos da Minha Rotina mantém os horários e não mexe no Personalizado', () => {
    const start = applyOnboardingRoutine(base, ['fasting', 'bedtime'], { fasting: '06:30' });
    const next = setMyRoutineMoments(start, ['fasting', 'pre-dinner']);
    expect(next.myRoutine?.moments).toEqual([
      { context: 'fasting', time: '06:30' },
      { context: 'pre-dinner', time: '18:30' },
    ]);
    expect(next.customMoments).toEqual(['fasting', 'bedtime']);
  });
});
