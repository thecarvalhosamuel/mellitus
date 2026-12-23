import type { StripEntry, StripEntryKind } from '@/shared/types/strips';

import { getDatabase } from '../../client';

type StripEntryRow = {
  id: string;
  kind: StripEntryKind;
  quantity: number;
  date_key: string;
  time: string | null;
  expires_on: string | null;
  created_at: string;
};

const fromRow = (row: StripEntryRow): StripEntry => ({
  id: row.id,
  kind: row.kind,
  quantity: row.quantity,
  dateKey: row.date_key,
  ...(row.time !== null && { time: row.time }),
  ...(row.expires_on !== null && { expiresOn: row.expires_on }),
  createdAt: row.created_at,
});

export const stripsRepository = {
  async create(entry: StripEntry): Promise<void> {
    await getDatabase().runAsync(
      'INSERT INTO strip_entries (id, kind, quantity, date_key, time, expires_on, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [entry.id, entry.kind, entry.quantity, entry.dateKey, entry.time ?? null, entry.expiresOn ?? null, entry.createdAt],
    );
  },

  async update(entry: StripEntry): Promise<void> {
    await getDatabase().runAsync(
      'UPDATE strip_entries SET kind = ?, quantity = ?, date_key = ?, time = ?, expires_on = ? WHERE id = ?',
      [entry.kind, entry.quantity, entry.dateKey, entry.time ?? null, entry.expiresOn ?? null, entry.id],
    );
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

  /** Instantes (ISO) das medições feitas à mão a partir de `from` (importadas não gastam fita). */
  async listUsage(from: string): Promise<string[]> {
    const rows = await getDatabase().getAllAsync<{ measured_at: string }>(
      "SELECT measured_at FROM readings WHERE source = 'manual' AND measured_at >= ? ORDER BY measured_at",
      [from],
    );
    return rows.map((row) => row.measured_at);
  },
};
