import type { BackupFile, BackupRow, BackupTables } from '@/shared/types/backup';
import type { SettingsKey } from '@/shared/types/settings';

import { getDatabase, runInTransaction } from '../../client';
import type { Attachment } from '../attachments';
import { maintenanceRepository } from '../maintenance';
import { settingsRepository } from '../settings';

/** Padrões primeiro: leituras e anexos apontam para eles. */
const TABLES: [keyof BackupTables, string][] = [
  ['patterns', 'patterns'],
  ['readings', 'readings'],
  ['skippedMoments', 'skipped_moments'],
  ['stripEntries', 'strip_entries'],
  ['hypoEpisodes', 'hypo_episodes'],
];

type AttachmentRow = Pick<Attachment, 'id' | 'patternId' | 'fileUri' | 'mimeType' | 'createdAt'>;

/** Só colunas que existem no banco entram no SQL; as ausentes no arquivo ficam com o padrão da tabela. */
async function insertRows(table: string, rows: BackupRow[]): Promise<void> {
  const db = getDatabase();
  const info = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`, []);
  for (const row of rows) {
    const columns = info.map((c) => c.name).filter((name) => row[name] !== undefined);
    await db.runAsync(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
      columns.map((name) => row[name]),
    );
  }
}

export const backupRepository = {
  async getDatabaseVersion(): Promise<number> {
    const row = await getDatabase().getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
    return row?.user_version ?? 0;
  },

  async dumpTables(): Promise<BackupTables> {
    const dump: BackupTables = { patterns: [], readings: [], skippedMoments: [], stripEntries: [], hypoEpisodes: [] };
    for (const [key, table] of TABLES) {
      dump[key] = await getDatabase().getAllAsync<BackupRow>(`SELECT * FROM ${table} ORDER BY created_at, id`, []);
    }
    return dump;
  },

  async listAttachments(): Promise<AttachmentRow[]> {
    return getDatabase().getAllAsync<AttachmentRow>(
      `SELECT id, pattern_id AS patternId, file_uri AS fileUri, mime_type AS mimeType, created_at AS createdAt
       FROM attachments ORDER BY created_at, id`,
      [],
    );
  },

  /** Troca todo o conteúdo do banco pelo do backup, numa transação: se algo falhar, nada muda. */
  async replaceAll(backup: Omit<BackupFile, 'attachments'>, attachments: AttachmentRow[]): Promise<void> {
    await runInTransaction(async () => {
      await maintenanceRepository.deleteAll();
      for (const [key, table] of TABLES) await insertRows(table, backup[key]);
      await insertRows(
        'attachments',
        attachments.map((a) => ({
          id: a.id,
          pattern_id: a.patternId,
          file_uri: a.fileUri,
          mime_type: a.mimeType,
          created_at: a.createdAt,
        })),
      );
      for (const key of Object.keys(backup.settings) as SettingsKey[]) {
        const value = backup.settings[key];
        if (value !== undefined) await settingsRepository.set(key, value);
      }
    });
  },
};
