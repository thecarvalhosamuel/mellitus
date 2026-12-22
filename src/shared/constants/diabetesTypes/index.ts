import { GESTATIONAL_PATTERN_ID, STANDARD_PATTERN_ID } from '@/shared/constants/defaultPatterns';
import type { MealContext } from '@/shared/types/reading';
import type { DiabetesType } from '@/shared/types/settings';

export type DiabetesTypeInfo = {
  label: string;
  description: string;
  /** Padrão de metas ativado no cadastro inicial. */
  patternId: string;
  /** Momentos que já vêm marcados no cadastro inicial. */
  suggestedMoments: MealContext[];
};

// ⚠️ Sugestões de EXEMPLO: precisam de validação por profissional de saúde antes do lançamento.
const standard = {
  patternId: STANDARD_PATTERN_ID,
  suggestedMoments: ['fasting', 'post-meal-2h', 'bedtime'] as MealContext[],
};

export const DIABETES_TYPES: Record<DiabetesType, DiabetesTypeInfo> = {
  'type-1': { label: 'Tipo 1', description: 'Uso de insulina desde o diagnóstico', ...standard },
  'type-2': { label: 'Tipo 2', description: 'O tipo mais comum em adultos', ...standard },
  lada: { label: 'LADA', description: 'Autoimune, de início na vida adulta', ...standard },
  gestational: {
    label: 'Gestacional',
    description: 'Identificado durante a gravidez',
    patternId: GESTATIONAL_PATTERN_ID,
    // Sem "Ao deitar": o padrão gestacional não tem meta para esse momento.
    suggestedMoments: ['fasting', 'post-meal-1h', 'post-dinner'],
  },
  other: { label: 'Outro ou ainda não sei', description: 'Você pode ajustar as metas depois', ...standard },
};

export const DIABETES_TYPE_OPTIONS = Object.keys(DIABETES_TYPES) as DiabetesType[];
