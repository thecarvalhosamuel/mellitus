import type { MealContext } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';

import { getDatabase } from '../../client';

type SkippedMomentRow = {
  id: string;
  date_key: string;
  context: MealContext;
  note: string;
  created_at: string;
};

const fromRow = (row: SkippedMomentRow): SkippedMoment => ({
  id: row.id,
  dateKey: row.date_key,
  context: row.context,
  note: row.note,
  createdAt: row.created_at,
});

export const skippedMomentsRepository = {
  async create(skip: SkippedMoment): Promise<void> {
    await getDatabase().runAsync(
      'INSERT INTO skipped_moments (id, date_key, context, note, created_at) VALUES (?, ?, ?, ?, ?)',
      [skip.id, skip.dateKey, skip.context, skip.note, skip.createdAt],
    );
  },

  async updateNote(id: string, note: string): Promise<void> {
    await getDatabase().runAsync('UPDATE skipped_moments SET note = ? WHERE id = ?', [note, id]);
  },

  async remove(id: string): Promise<void> {
    await getDatabase().runAsync('DELETE FROM skipped_moments WHERE id = ?', [id]);
  },

  /** Medições puladas de um dia local ("YYYY-MM-DD"), na ordem em que foram puladas. */
  async listForDay(dateKey: string): Promise<SkippedMoment[]> {
    const rows = await getDatabase().getAllAsync<SkippedMomentRow>(
      'SELECT * FROM skipped_moments WHERE date_key = ? ORDER BY created_at ASC',
      [dateKey],
    );
    return rows.map(fromRow);
  },

  /** Medições puladas de um mês local (month = 1–12), para o histórico. */
  async listByMonth(year: number, month: number): Promise<SkippedMoment[]> {
    const prefix = `${year}-${String(month).padStart(2, '0')}-`;
    const rows = await getDatabase().getAllAsync<SkippedMomentRow>(
      'SELECT * FROM skipped_moments WHERE substr(date_key, 1, 8) = ? ORDER BY created_at DESC',
      [prefix],
    );
    return rows.map(fromRow);
  },

  /** Medições puladas dos dias locais em [fromKey, toKey) ("YYYY-MM-DD"), em ordem cronológica (laudo e planilha). */
  async listRange(fromKey: string, toKey: string): Promise<SkippedMoment[]> {
    const rows = await getDatabase().getAllAsync<SkippedMomentRow>(
      'SELECT * FROM skipped_moments WHERE date_key >= ? AND date_key < ? ORDER BY date_key ASC, created_at ASC',
      [fromKey, toKey],
    );
    return rows.map(fromRow);
  },
};
