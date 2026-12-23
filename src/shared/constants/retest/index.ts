import type { GlucoseStatus } from '@/shared/types/reading';

export type RetestKind = 'hypo' | 'hyper';

/**
 * Minutos depois da leitura em que o app lembra de medir de novo (DESIGN.md §6.1).
 * Na hiper, o segundo aviso só chega se não houver nova medição até lá.
 * Valores de exemplo: precisam de validação profissional.
 */
export const RETEST_MINUTES: Record<RetestKind, number[]> = {
  hypo: [15],
  hyper: [60, 120],
};

/** Só os status de perigo pedem nova medição; "Acima/Abaixo da Meta" não. */
export const RETEST_KIND_BY_STATUS: Partial<Record<GlucoseStatus, RetestKind>> = {
  'severe-hypo': 'hypo',
  hypo: 'hypo',
  'severe-hyper': 'hyper',
};
