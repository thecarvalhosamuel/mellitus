import type { Sex } from '@/shared/types/settings';

export const SEX_LABELS: Record<Sex, string> = { female: 'Feminino', male: 'Masculino', other: 'Outro' };

export const SEX_OPTIONS = (Object.keys(SEX_LABELS) as Sex[]).map((value) => ({ value, label: SEX_LABELS[value] }));
