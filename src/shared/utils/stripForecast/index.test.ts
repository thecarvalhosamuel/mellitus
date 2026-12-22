import type { MealContext } from '@/shared/types/reading';
import type { FrequencySchedule } from '@/shared/types/schedule';

import { forecastStrips, formatDaysLeft, formatPace, getStripPace } from '.';

const TODAY = '2024-10-24';
const at = (day: number, h: number, m = 0) => new Date(2024, 9, day, h, m);
const reading = (context: MealContext, day: number, h: number, source: 'manual' | 'import' = 'manual') => ({
  context,
  source,
  timestamp: at(day, h).toISOString(),
});
const threeADay = [21, 22, 23].flatMap((d) => [reading('bedtime', d, 22), reading('fasting', d, 7), reading('post-meal-2h', d, 14)]);
const pace3x = getStripPace(threeADay, '2024-10-21', TODAY);
const base = { pace: pace3x, now: at(24, 6), todayContexts: [] as MealContext[] };

describe('getStripPace', () => {
  it('separa a média por momento, em ordem de horário', () => {
    expect(pace3x).toMatchObject({ days: 3, perDay: 3 });
    expect(pace3x?.moments.map((m) => [m.context, m.perDay, m.minutes])).toEqual([
      ['fasting', 1, 420],
      ['post-meal-2h', 1, 840],
      ['bedtime', 1, 1320],
    ]);
  });

  it('conta dias sem medição e ignora hoje, importadas e o que saiu da janela', () => {
    const list = [reading('fasting', 5, 7), reading('fasting', 12, 7), reading('fasting', 24, 5), reading('fasting', 13, 7, 'import')];
    expect(getStripPace(list, '2024-10-01', TODAY)).toMatchObject({ days: 14, perDay: 1 / 14 });
  });

  it('não calcula com poucos dias ou sem medição recente', () => {
    expect(getStripPace([reading('fasting', 22, 7), reading('fasting', 23, 7)], '2024-10-22', TODAY)).toBeNull();
    expect(getStripPace([], '2024-01-01', TODAY)).toBeNull();
    expect(getStripPace([], null, TODAY)).toBeNull();
  });
});

describe('forecastStrips', () => {
  it('3 por dia com 10 fitas: acabam no jejum do quarto dia', () => {
    expect(forecastStrips({ ...base, balance: 10 })).toEqual({
      dateKey: '2024-10-27',
      context: 'fasting',
      daysLeft: 3,
      basis: 'pace',
    });
  });

  it('desconta o que já foi medido ou pulado hoje', () => {
    const later = { ...base, now: at(24, 8), todayContexts: ['fasting'] as MealContext[] };
    expect(forecastStrips({ ...later, balance: 2 })).toMatchObject({ dateKey: TODAY, context: 'bedtime', daysLeft: 0 });
    expect(forecastStrips({ ...later, balance: 3 })).toMatchObject({ dateKey: '2024-10-25', context: 'fasting' });
  });

  it('momento de hoje que passou há muito tempo não gasta fita', () => {
    expect(forecastStrips({ ...base, now: at(24, 8, 59), balance: 1 })).toMatchObject({ context: 'fasting', daysLeft: 0 });
    expect(forecastStrips({ ...base, now: at(24, 9, 1), balance: 1 })).toMatchObject({ context: 'post-meal-2h' });
  });

  it('usa médias quebradas', () => {
    const pace = { days: 14, perDay: 0.5, moments: [{ context: 'fasting' as const, perDay: 0.5, minutes: 420 }] };
    expect(forecastStrips({ ...base, pace, balance: 5 })).toMatchObject({ daysLeft: 9, context: 'fasting' });
  });

  it('sem média, segue a rotina programada, inclusive o ciclo alternado', () => {
    const frequency: FrequencySchedule = {
      mode: 'alternating',
      cycleStart: TODAY,
      dayA: { label: 'A', moments: [{ context: 'fasting', time: '07:00' }, { context: 'post-meal-2h', time: '14:00' }, { context: 'bedtime', time: '22:00' }] },
      dayB: { label: 'B', moments: [{ context: 'fasting', time: '07:30' }] },
    };
    expect(forecastStrips({ ...base, pace: null, frequency, balance: 7 })).toEqual({
      dateKey: '2024-10-26',
      context: 'bedtime',
      daysLeft: 2,
      basis: 'routine',
    });
  });

  it('sem previsão quando não há saldo, dados ou o prazo é longo demais', () => {
    expect(forecastStrips({ ...base, balance: null })).toBeNull();
    expect(forecastStrips({ ...base, balance: 0 })).toBeNull();
    expect(forecastStrips({ ...base, pace: null, balance: 10 })).toBeNull();
    expect(forecastStrips({ ...base, balance: 5000 })).toBeNull();
  });
});

it('formata prazo e ritmo', () => {
  expect([0, 1, 5].map(formatDaysLeft)).toEqual(['hoje', 'amanhã', 'em 5 dias']);
  expect([3, 2.43, 1, 0.5, 0.01].map(formatPace)).toEqual([
    '3 medições por dia',
    '2,4 medições por dia',
    '1 medição por dia',
    '0,5 medição por dia',
    'menos de 1 medição por dia',
  ]);
});
