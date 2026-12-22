import type { GlucoseReading, MealContext } from '@/shared/types/reading';

import { computeMealEffects } from '.';

/** Leitura em minutos depois das 7h de 10/12/2026 (horário local). */
const at = (minutes: number, context: MealContext, value: number): GlucoseReading => ({
  id: `${context}-${minutes}`,
  value,
  timestamp: new Date(2026, 11, 10, 7, minutes).toISOString(),
  context,
  status: 'in-range',
  source: 'manual',
});

describe('computeMealEffects', () => {
  it.each([
    [29, 0],
    [30, 1],
    [180, 1],
    [181, 0],
  ])('pré %i minutos antes do pós: %i par(es)', (minutes, pairs) => {
    const effects = computeMealEffects([at(0, 'pre-meal', 100), at(minutes, 'post-meal-2h', 140)]);
    expect(effects[0]?.pairs ?? 0).toBe(pairs);
  });

  it('usa o pré mais próximo, em qualquer ordem de entrada', () => {
    const effects = computeMealEffects([
      at(170, 'post-meal-2h', 150),
      at(60, 'pre-meal', 110),
      at(0, 'fasting', 90),
    ]);
    expect(effects).toEqual([{ group: 'two-hours', pairs: 1, mean: 40, min: 40, max: 40 }]);
  });

  it('pré fora da janela, mesmo mais próximo, não impede o par', () => {
    const effects = computeMealEffects([
      at(0, 'pre-meal', 100),
      at(100, 'pre-meal', 130),
      at(120, 'post-meal-2h', 150),
    ]);
    expect(effects[0]).toMatchObject({ pairs: 1, mean: 50 });
  });

  it('o mesmo pré forma par com o pós de 1h e o de 2h', () => {
    const effects = computeMealEffects([
      at(0, 'fasting', 90),
      at(60, 'post-meal-1h', 150),
      at(120, 'post-meal-2h', 120),
    ]);
    expect(effects).toEqual([
      { group: 'one-hour', pairs: 1, mean: 60, min: 60, max: 60 },
      { group: 'two-hours', pairs: 1, mean: 30, min: 30, max: 30 },
    ]);
  });

  it('o jantar aceita pré-refeição e pré-jantar, mas não jejum', () => {
    const dinner = (pre: MealContext) => computeMealEffects([at(0, pre, 100), at(90, 'post-dinner', 145)]);
    expect(dinner('pre-dinner')).toEqual([{ group: 'dinner', pairs: 1, mean: 45, min: 45, max: 45 }]);
    expect(dinner('pre-meal')).toHaveLength(1);
    expect(dinner('fasting')).toEqual([]);
  });

  it('média, menor e maior variação, com queda depois da refeição', () => {
    const day = 24 * 60;
    const effects = computeMealEffects([
      at(0, 'fasting', 120), at(120, 'post-meal-2h', 110),
      at(day, 'fasting', 100), at(day + 120, 'post-meal-2h', 150),
      at(2 * day, 'fasting', 100), at(2 * day + 120, 'post-meal-2h', 120),
    ]);
    expect(effects).toEqual([{ group: 'two-hours', pairs: 3, mean: 20, min: -10, max: 50 }]);
  });

  it('forma par atravessando a meia-noite', () => {
    const effects = computeMealEffects([at(16 * 60, 'pre-dinner', 100), at(17 * 60 + 30, 'post-dinner', 130)]);
    expect(effects[0]).toMatchObject({ group: 'dinner', pairs: 1, mean: 30 });
  });

  it('sem pré, com pré depois do pós ou sem leituras, não há efeito', () => {
    expect(computeMealEffects([])).toEqual([]);
    expect(computeMealEffects([at(120, 'post-meal-2h', 150)])).toEqual([]);
    expect(computeMealEffects([at(0, 'post-meal-2h', 150), at(60, 'pre-meal', 100)])).toEqual([]);
    expect(computeMealEffects([at(0, 'bedtime', 100), at(60, 'post-meal-1h', 150)])).toEqual([]);
  });
});
