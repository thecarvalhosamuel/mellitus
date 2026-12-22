/** `pack` = fitas que entraram; `lost` e `error` = fitas gastas sem gerar leitura. */
export type StripEntryKind = 'pack' | 'lost' | 'error';

export type StripEntry = {
  id: string;
  kind: StripEntryKind;
  quantity: number;
  /** Dia local ("YYYY-MM-DD"). */
  dateKey: string;
  /** ISO 8601 (UTC). */
  createdAt: string;
};

export type StripEntryInput = Pick<StripEntry, 'kind' | 'quantity' | 'dateKey'>;

/** Fitas gastas em medições registradas à mão num dia local. */
export type StripUsage = { dateKey: string; total: number };

export type StripLevel = 'ok' | 'low' | 'empty';
