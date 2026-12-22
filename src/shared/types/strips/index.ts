import type { MealContext } from '@/shared/types/reading';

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

/** Ritmo real de medições, tirado dos registros dos últimos dias. */
export type StripPace = {
  /** Quantos dias completos entraram na média. */
  days: number;
  /** Média de medições por dia. */
  perDay: number;
  /** Média por momento, com o horário mais comum (minutos desde 00:00), em ordem de horário. */
  moments: { context: MealContext; perDay: number; minutes: number }[];
};

/** Quando a última fita deve ser usada. */
export type StripForecast = {
  /** Dia local ("YYYY-MM-DD"). */
  dateKey: string;
  context: MealContext;
  daysLeft: number;
  /** `pace` = média dos registros; `routine` = rotina programada, enquanto há poucos registros. */
  basis: 'pace' | 'routine';
};
