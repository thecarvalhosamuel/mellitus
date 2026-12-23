export type HypoSymptom =
  | 'tremor'
  | 'sweating'
  | 'palpitations'
  | 'hunger'
  | 'dizziness'
  | 'weakness'
  | 'blurred-vision'
  | 'confusion'
  | 'fainting'
  | 'seizure'
  | 'other';

/** Hipo percebida sem um valor medido (DESIGN.md §6.1). Fica fora das médias e do % no alvo. */
export type HypoEpisode = {
  id: string;
  /** ISO 8601 em UTC. */
  timestamp: string;
  symptoms: HypoSymptom[];
  /** Precisou da ajuda de outra pessoa. */
  neededHelp: boolean;
  /** O aparelho mostrou "Lo": abaixo do que ele consegue medir. */
  meterLow: boolean;
  note?: string;
};

export type HypoEpisodeInput = Omit<HypoEpisode, 'id'>;
