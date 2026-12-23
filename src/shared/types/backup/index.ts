import type { SettingsMap } from '../settings';

/** Linha do banco como está gravada (nomes de coluna em snake_case). */
export type BackupRow = Record<string, string | number | null>;

export type BackupAttachment = {
  id: string;
  patternId: string;
  mimeType: 'image/jpeg' | 'image/png' | 'application/pdf';
  createdAt: string;
  base64: string;
};

/** Tabelas copiadas linha a linha. Anexos e configurações têm formato próprio. */
export type BackupTables = {
  patterns: BackupRow[];
  readings: BackupRow[];
  skippedMoments: BackupRow[];
  stripEntries: BackupRow[];
  hypoEpisodes: BackupRow[];
};

/** Conteúdo do arquivo `mellitus-backup-AAAA-MM-DD.json` (DESIGN.md §13.6). */
export type BackupFile = BackupTables & {
  app: 'mellitus';
  /** Versão do formato do arquivo. */
  schemaVersion: number;
  /** Versão do banco (`PRAGMA user_version`) que gerou as linhas. */
  databaseVersion: number;
  exportedAt: string;
  settings: Partial<SettingsMap>;
  attachments: BackupAttachment[];
};
