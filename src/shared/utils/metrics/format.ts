import { FEW_READINGS, MEAL_PAIR_MINUTES, MIN_SAMPLE } from '@/shared/constants/metrics';
import type { MealGroup } from '@/shared/types/metrics';

// Textos das métricas, iguais na tela, no PDF e na planilha.

/** Valor formatado, "poucas medições" com amostra pequena ou "—" sem medições. */
export function formatSample(value: number | null, sample: number, format: (value: number) => string): string {
  if (value === null || sample === 0) return '—';
  return sample < MIN_SAMPLE ? FEW_READINGS : format(value);
}

/** Variação com sinal: 42 → "+42", -8 → "−8". */
export function formatChange(value: number): string {
  const rounded = Math.round(value);
  if (rounded === 0) return '0';
  return `${rounded > 0 ? '+' : '−'}${Math.abs(rounded)}`;
}

export const MEAL_GROUP_LABELS: Record<MealGroup, string> = {
  'one-hour': '1h após a refeição',
  'two-hours': '2h após a refeição',
  dinner: 'Após o jantar',
};

/** Como os números foram calculados. */
export const METRICS_NOTES = {
  sample: `Médias e porcentagens aparecem a partir de ${MIN_SAMPLE} medições ou pares.`,
  events: 'Hipos e hipers contam medições, não episódios: medir de novo na mesma ocorrência conta outra vez.',
  meals: `Pares formados pelo horário das medições, de ${MEAL_PAIR_MINUTES.min} min a ${MEAL_PAIR_MINUTES.max / 60} h entre o pré e o pós.`,
} as const;
