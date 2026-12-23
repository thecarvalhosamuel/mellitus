// Limites da orientação após hipo ou hiper (DESIGN.md §6.1).
// Valores de exemplo: precisam de validação profissional.

/** Depois disso, a leitura já não descreve o momento atual e a orientação não aparece. */
export const GUIDANCE_WINDOW_MINUTES = 120;

/** Hipo até este tempo depois de outra: a glicemia "continua baixa" (e conta como a mesma ocorrência). */
export const SAME_HYPO_MINUTES = 60;

/** Quantas hipos em quantos dias sugerem conversar com o médico. */
export const FREQUENT_HYPOS = { count: 3, days: 7 } as const;

/** SAMU. */
export const EMERGENCY_PHONE = '192';
