import { setDatabase } from '@/database/client';
import { runMigrations } from '@/database/migrations';
import { backupRepository } from '@/database/repositories/backup';
import { hypoEpisodesRepository } from '@/database/repositories/hypoEpisodes';
import { maintenanceRepository } from '@/database/repositories/maintenance';
import { createMemoryDatabase } from '@/database/testUtils';
import type { HypoEpisodeInput } from '@/shared/types/hypoEpisode';
import { useHistoryStore } from '@/stores/history';

import { useHypoEpisodesStore } from '.';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));

let db: ReturnType<typeof createMemoryDatabase>;
const store = () => useHypoEpisodesStore.getState();
const at = (day: number, hour = 14, month = 10) => new Date(2024, month - 1, day, hour).toISOString();
const input = (timestamp: string, patch: Partial<HypoEpisodeInput> = {}): HypoEpisodeInput => ({
  timestamp, symptoms: ['tremor', 'sweating'], neededHelp: false, meterLow: false, ...patch,
});

beforeEach(async () => {
  db = createMemoryDatabase();
  setDatabase(db);
  await runMigrations(db);
  useHypoEpisodesStore.setState({ latest: null });
  useHistoryStore.setState({ readings: [], skips: [], episodes: [], months: [], loaded: false });
});

afterEach(() => {
  setDatabase(null);
  db.close();
});

describe('hipo sem medição', () => {
  it('grava, lê de volta igual e mantém a mais recente', async () => {
    const saved = await store().add(input(at(24), { note: ' no trânsito ', neededHelp: true }));
    expect(saved.note).toBe('no trânsito');
    expect(await store().getById(saved.id)).toEqual(saved);
    await store().add(input(at(20)));
    expect(store().latest).toEqual(saved);
  });

  it('não grava sem nenhum sinal; só "Lo" já basta', async () => {
    await expect(store().add(input(at(24), { symptoms: [] }))).rejects.toThrow();
    expect(store().latest).toBeNull();
    const low = await store().add(input(at(24), { symptoms: [], meterLow: true }));
    expect(await store().getById(low.id)).toMatchObject({ symptoms: [], meterLow: true });
  });

  it('edita e exclui', async () => {
    const saved = await store().add(input(at(24)));
    await store().update(saved.id, input(at(23), { symptoms: ['hunger'] }));
    expect(store().latest).toMatchObject({ timestamp: at(23), symptoms: ['hunger'] });
    await store().remove(saved.id);
    expect(store().latest).toBeNull();
  });

  it('não vira leitura e aparece no mês do histórico, mesmo sem leituras', async () => {
    await store().add(input(at(24)));
    await useHistoryStore.getState().selectMonth({ year: 2024, month: 10 });
    const history = useHistoryStore.getState();
    expect(history.readings).toEqual([]);
    expect(history.episodes).toHaveLength(1);
    expect(history.months).toEqual([{ month: '2024-10', total: 0 }]);
  });

  it('entra no backup, volta na restauração e sai ao apagar tudo', async () => {
    const saved = await store().add(input(at(24), { note: 'teste' }));
    const tables = await backupRepository.dumpTables();
    await maintenanceRepository.deleteAll();
    expect(await hypoEpisodesRepository.getLatest()).toBeNull();
    await backupRepository.replaceAll(
      { app: 'mellitus', schemaVersion: 1, databaseVersion: 7, exportedAt: at(25), settings: {}, ...tables }, [],
    );
    expect(await store().getById(saved.id)).toEqual(saved);
  });
});
