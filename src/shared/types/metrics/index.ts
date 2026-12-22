export type MetricsPeriod = 'last-7' | 'last-14' | 'last-30' | 'last-90' | 'current-month';

/** Intervalo local [from, to). */
export type DateRange = { from: Date; to: Date };

/**
 * O tipo define o período anterior: no dia 14, "14 dias" e "Este mês" têm as
 * mesmas datas, mas são comparados com períodos diferentes.
 */
export type MetricsRange = DateRange & { kind: 'rolling' | 'month' };

export type MealGroup = 'one-hour' | 'two-hours' | 'dinner';

/** Variação (pós − pré, em mg/dL) dos pares de um grupo. */
export type MealEffect = { group: MealGroup; pairs: number; mean: number; min: number; max: number };
