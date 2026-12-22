import type { StripEntryKind, StripLevel } from '@/shared/types/strips';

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

/** Etiqueta do saldo baixo ou zerado. */
export const STRIP_LEVEL_LABELS: Record<Exclude<StripLevel, 'ok'>, string> = { low: 'Acabando', empty: 'Sem fitas' };

/** A validade aparece no card a partir deste prazo; vencidas somem do card depois dele. */
export const STRIP_EXPIRY_NOTICE_DAYS = 30;
export const STRIP_EXPIRY_REMINDER = { daysBefore: 15, time: '09:00' } as const;

/** Dias completos (sem contar hoje) usados na média de medições. */
export const PACE_WINDOW_DAYS = 14;
/** Com menos dias de registro que isso, a previsão usa a rotina programada. */
export const PACE_MIN_DAYS = 3;
/** Previsões além disso não ajudam a decidir a compra. */
export const FORECAST_MAX_DAYS = 365;
