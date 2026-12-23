import type { HypoEpisode, HypoSymptom } from '@/shared/types/hypoEpisode';

import { getDatabase, type SqlValue } from '../../client';

type HypoEpisodeRow = {
  id: string;
  occurred_at: string;
  /** Identificadores separados por vírgula. */
  symptoms: string;
  needed_help: number;
  meter_low: number;
  note: string | null;
};

const fromRow = (row: HypoEpisodeRow): HypoEpisode => ({
  id: row.id,
  timestamp: row.occurred_at,
  symptoms: row.symptoms.split(',').filter(Boolean) as HypoSymptom[],
  neededHelp: row.needed_help === 1,
  meterLow: row.meter_low === 1,
  ...(row.note !== null && { note: row.note }),
});

const toParams = (e: HypoEpisode): SqlValue[] => [
  new Date(e.timestamp).toISOString(),
  e.symptoms.join(','),
  e.neededHelp ? 1 : 0,
  e.meterLow ? 1 : 0,
  e.note ?? null,
];

export const hypoEpisodesRepository = {
  async create(episode: HypoEpisode): Promise<void> {
    const now = new Date().toISOString();
    await getDatabase().runAsync(
      `INSERT INTO hypo_episodes (id, occurred_at, symptoms, needed_help, meter_low, note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [episode.id, ...toParams(episode), now, now],
    );
  },

  async update(episode: HypoEpisode): Promise<void> {
    await getDatabase().runAsync(
      `UPDATE hypo_episodes
          SET occurred_at = ?, symptoms = ?, needed_help = ?, meter_low = ?, note = ?, updated_at = ?
        WHERE id = ?`,
      [...toParams(episode), new Date().toISOString(), episode.id],
    );
  },

  async remove(id: string): Promise<void> {
    await getDatabase().runAsync('DELETE FROM hypo_episodes WHERE id = ?', [id]);
  },

  async getById(id: string): Promise<HypoEpisode | null> {
    const row = await getDatabase().getFirstAsync<HypoEpisodeRow>('SELECT * FROM hypo_episodes WHERE id = ?', [id]);
    return row ? fromRow(row) : null;
  },

  async getLatest(): Promise<HypoEpisode | null> {
    const row = await getDatabase().getFirstAsync<HypoEpisodeRow>(
      'SELECT * FROM hypo_episodes ORDER BY occurred_at DESC LIMIT 1',
      [],
    );
    return row ? fromRow(row) : null;
  },

  /** Hipos sem medição de [from, to) (ISO), em ordem de horário. */
  async listRange(from: string, to: string): Promise<HypoEpisode[]> {
    const rows = await getDatabase().getAllAsync<HypoEpisodeRow>(
      'SELECT * FROM hypo_episodes WHERE occurred_at >= ? AND occurred_at < ? ORDER BY occurred_at ASC',
      [new Date(from).toISOString(), new Date(to).toISOString()],
    );
    return rows.map(fromRow);
  },

  /** Meses locais ("YYYY-MM") com alguma hipo sem medição (seletor de mês). */
  async listMonths(): Promise<string[]> {
    const rows = await getDatabase().getAllAsync<{ month: string }>(
      `SELECT DISTINCT strftime('%Y-%m', occurred_at, 'localtime') AS month FROM hypo_episodes`,
      [],
    );
    return rows.map((r) => r.month);
  },
};
