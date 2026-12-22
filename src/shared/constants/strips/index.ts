import type { StripEntryKind } from '@/shared/types/strips';

/** Quantidade sugerida ao cadastrar fitas. */
export const DEFAULT_PACK_QUANTITY = 30;
export const DEFAULT_LOSS_QUANTITY = 1;

export const STRIP_QUANTITY_MIN = 1;
export const STRIP_QUANTITY_MAX = 999;

/** A partir desta quantidade, o app avisa que as fitas estão acabando. */
export const LOW_STRIPS_THRESHOLD = 10;

export const STRIP_KIND_LABELS: Record<StripEntryKind, string> = {
  pack: 'Fitas adicionadas',
  lost: 'Perdida',
  error: 'Com erro',
};
