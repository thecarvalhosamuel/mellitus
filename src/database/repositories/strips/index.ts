import type { StripEntry, StripEntryKind, StripUsage } from '@/shared/types/strips';

import { getDatabase } from '../../client';

type StripEntryRow = {
  id: string;
  kind: StripEntryKind;
  quantity: number;
  date_key: string;
  expires_on: string | null;
  created_at: string;
};

const fromRow = (row: StripEntryRow): StripEntry => ({
  id: row.id,
  kind: row.kind,
  quantity: row.quantity,
  dateKey: row.date_key,
  ...(row.expires_on !== null && { expiresOn: row.expires_on }),
  createdAt: row.created_at,
});

export const stripsRepository = {
  async create(entry: StripEntry): Promise<void> {
    await getDatabase().runAsync(
      'INSERT INTO strip_entries (id, kind, quantity, date_key, expires_on, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [entry.id, entry.kind, entry.quantity, entry.dateKey, entry.expiresOn ?? null, entry.createdAt],
    );
  },

  async update(entry: StripEntry): Promise<void> {
    await getDatabase().runAsync('UPDATE strip_entries SET kind = ?, quantity = ?, date_key = ?, expires_on = ? WHERE id = ?', [
      entry.kind,
      entry.quantity,
      entry.dateKey,
      entry.expiresOn ?? null,
      entry.id,
    ]);
  },

  async remove(id: string): Promise<void> {
    await getDatabase().runAsync('DELETE FROM strip_entries WHERE id = ?', [id]);
  },

  /** Caixas e perdas, da mais recente à mais antiga. */
  async list(): Promise<StripEntry[]> {
    const rows = await getDatabase().getAllAsync<StripEntryRow>(
      'SELECT * FROM strip_entries ORDER BY date_key DESC, created_at DESC',
      [],
    );
    return rows.map(fromRow);
  },

  /** Instante (ISO) da medição manual mais antiga, ou `null` se não houver. */
  async getFirstMeasuredAt(): Promise<string | null> {
    const row = await getDatabase().getFirstAsync<{ first: string | null }>(
      "SELECT MIN(measured_at) AS first FROM readings WHERE source = 'manual'",
      [],
    );
    return row?.first ?? null;
  },

  /** Medições feitas à mão por dia local, a partir de `fromKey` (importadas não gastam fita). */
  async listUsage(fromKey: string): Promise<StripUsage[]> {
    const [y, m, d] = fromKey.split('-').map(Number);
    return getDatabase().getAllAsync<StripUsage>(
      `SELECT strftime('%Y-%m-%d', measured_at, 'localtime') AS dateKey, COUNT(*) AS total
       FROM readings WHERE source = 'manual' AND measured_at >= ? GROUP BY dateKey ORDER BY dateKey`,
      [new Date(y, m - 1, d).toISOString()],
    );
  },
};
