import type { HypoSymptom } from '@/shared/types/hypoEpisode';

/** `severe`: sinal de que a hipo é severa, mesmo sem valor. Precisa de validação profissional. */
export const HYPO_SYMPTOMS: Record<HypoSymptom, { label: string; severe?: true }> = {
  tremor: { label: 'Tremor' },
  sweating: { label: 'Suor frio' },
  palpitations: { label: 'Coração acelerado' },
  hunger: { label: 'Fome intensa' },
  dizziness: { label: 'Tontura' },
  weakness: { label: 'Fraqueza' },
  'blurred-vision': { label: 'Visão embaçada' },
  confusion: { label: 'Confusão', severe: true },
  fainting: { label: 'Desmaio', severe: true },
  seizure: { label: 'Convulsão', severe: true },
  other: { label: 'Outro' },
};

export const HYPO_SYMPTOM_KEYS = Object.keys(HYPO_SYMPTOMS) as HypoSymptom[];

export const HYPO_NOTE_MAX = 140;
