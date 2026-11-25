import type { MealContext } from '@/shared/types/reading';

export type ScheduleMoment = {
  context: MealContext;
  label: string;
  time?: string;
  status: 'done' | 'pending' | 'skipped';
  /** Registro do "pular" (com a nota), quando o momento foi pulado. */
  skip?: { id: string; note: string };
};
