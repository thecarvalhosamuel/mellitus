import { MEAL_PAIR_MINUTES } from '@/shared/constants/metrics';
import type { MealEffect, MealGroup } from '@/shared/types/metrics';
import type { GlucoseReading, MealContext } from '@/shared/types/reading';

// "Pós-jantar" não diz se foi 1h ou 2h depois: fica num grupo próprio. Jejum vale
// como pré do café da manhã.
const RULES: { group: MealGroup; post: MealContext; pre: MealContext[] }[] = [
  { group: 'one-hour', post: 'post-meal-1h', pre: ['fasting', 'pre-meal', 'pre-dinner'] },
  { group: 'two-hours', post: 'post-meal-2h', pre: ['fasting', 'pre-meal', 'pre-dinner'] },
  { group: 'dinner', post: 'post-dinner', pre: ['pre-meal', 'pre-dinner'] },
];

const minutesBetween = (from: GlucoseReading, to: GlucoseReading) =>
  (Date.parse(to.timestamp) - Date.parse(from.timestamp)) / 60_000;

/**
 * Variação da glicemia entre antes e depois da refeição. O app não registra qual
 * foi a refeição: cada pós usa o pré mais próximo dentro da janela de tempo, e um
 * pré pode servir ao pós de 1h e ao de 2h. Grupos sem par ficam de fora.
 */
export function computeMealEffects(readings: GlucoseReading[]): MealEffect[] {
  const newestFirst = [...readings].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  return RULES.flatMap(({ group, post, pre }): MealEffect[] => {
    const deltas = newestFirst
      .filter((r) => r.context === post)
      .flatMap((after) => {
        const before = newestFirst.find((r) => {
          if (!pre.includes(r.context)) return false;
          const minutes = minutesBetween(r, after);
          return minutes >= MEAL_PAIR_MINUTES.min && minutes <= MEAL_PAIR_MINUTES.max;
        });
        return before ? [after.value - before.value] : [];
      });
    if (deltas.length === 0) return [];
    return [
      {
        group,
        pairs: deltas.length,
        mean: deltas.reduce((sum, d) => sum + d, 0) / deltas.length,
        min: Math.min(...deltas),
        max: Math.max(...deltas),
      },
    ];
  });
}
