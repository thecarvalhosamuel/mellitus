export type ErrorLogEntry = {
  /** ISO da ocorrência mais recente. */
  at: string;
  /** Onde aconteceu, em inglês (ex.: "readings.save"). */
  scope: string;
  name: string;
  message: string;
  stack?: string;
  /** Vezes seguidas em que o mesmo erro aconteceu. */
  count: number;
};

/** Dados técnicos do aparelho no cabeçalho do relatório. */
export type DeviceInfo = { appVersion: string; system: string; model: string };
