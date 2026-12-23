import { setDatabase } from '@/database/client';
import { runMigrations } from '@/database/migrations';
import { readingsRepository } from '@/database/repositories/readings';
import { skippedMomentsRepository } from '@/database/repositories/skippedMoments';
import { createMemoryDatabase } from '@/database/testUtils';
import type { GlucoseReading } from '@/shared/types/reading';
import { getMetricsRange } from '@/shared/utils/comparison';
import { toDateKey } from '@/shared/utils/date';

import { useMetricsStore } from '.';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));

let db: ReturnType<typeof createMemoryDatabase>;
const now = new Date();
const daysAgo = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, 0, 1);

const addReading = (days: number, value: number): Promise<GlucoseReading> =>
  readingsRepository.create({
    id: `r-${days}-${value}`,
    value,
    timestamp: daysAgo(days).toISOString(),
    context: 'fasting',
    status: 'in-range',
    source: 'manual',
  });
const addSkip = (days: number) =>
  skippedMomentsRepository.create({
    id: `s-${days}`,
    dateKey: toDateKey(daysAgo(days)),
    context: 'bedtime',
    note: 'Sem fitas',
    createdAt: daysAgo(days).toISOString(),
  });
const values = (readings?: GlucoseReading[]) => readings?.map((r) => r.value);
const store = () => useMetricsStore.getState();

beforeEach(async () => {
  db = createMemoryDatabase();
  setDatabase(db);
  await runMigrations(db);
  useMetricsStore.setState({ period: 'last-7', data: null, failed: false });
});

afterEach(() => {
  jest.restoreAllMocks();
  setDatabase(null);
  db.close();
});

describe('useMetricsStore', () => {
  it('carrega o período atual, o anterior, as puladas e a primeira leitura', async () => {
    await Promise.all([addReading(0, 100), addReading(6, 110), addReading(7, 120), addReading(20, 130)]);
    await Promise.all([addSkip(2), addSkip(7)]);
    await store().reload();

    const { data, failed } = store();
    expect(failed).toBe(false);
    expect(values(data?.readings)).toEqual([110, 100]);
    expect(values(data?.previousReadings)).toEqual([120]);
    expect(data?.skips.map((s) => s.id)).toEqual(['s-2']);
    expect(data?.firstReadingAt).toBe(daysAgo(20).toISOString());
  });

  it('recarregar mantém os dados na tela; trocar de período os limpa', async () => {
    await store().reload();
    const reloading = store().reload();
    expect(store().data).not.toBeNull();
    await reloading;
    const changing = store().setPeriod('last-14');
    expect(store()).toMatchObject({ period: 'last-14', data: null });
    await changing;
    expect(store().data?.range).toEqual(getMetricsRange('last-14'));
  });

  it('sinaliza a falha e se recupera ao tentar de novo', async () => {
    jest.spyOn(readingsRepository, 'listRange').mockRejectedValueOnce(new Error('falhou'));
    await expect(store().reload()).rejects.toThrow('falhou');
    expect(store()).toMatchObject({ data: null, failed: true });
    await store().reload();
    expect(store().failed).toBe(false);
    expect(store().data).not.toBeNull();
  });

  it('descarta a resposta atrasada do período antigo, com sucesso ou erro', async () => {
    for (const outcome of ['resolve', 'reject'] as const) {
      let finish = () => {};
      jest.spyOn(readingsRepository, 'listRange').mockImplementationOnce(
        () =>
          new Promise((resolve, reject) => {
            finish = () => (outcome === 'resolve' ? resolve([]) : reject(new Error('atrasado')));
          }),
      );
      useMetricsStore.setState({ period: 'last-7', data: null });
      const slow = store().reload();
      await store().setPeriod('last-90');
      finish();
      await slow;
      expect(store().failed).toBe(false);
      expect(store().data?.range).toEqual(getMetricsRange('last-90'));
    }
  });

  it('limpar durante a carga impede que dados apagados voltem', async () => {
    await addReading(0, 100);
    const loading = store().reload();
    store().clear();
    await loading;
    expect(store().data).toBeNull();
  });

  it('fetchRange não mexe no estado e aproveita o que já foi carregado', async () => {
    await Promise.all([addReading(1, 100), addReading(8, 120)]);
    const listRange = jest.spyOn(readingsRepository, 'listRange');
    const listSkips = jest.spyOn(skippedMomentsRepository, 'listRange');
    const loaded = { readings: [], skips: [], episodes: [] };
    const input = await store().fetchRange(getMetricsRange('last-7'), loaded);

    expect(input.readings).toBe(loaded.readings);
    expect(values(input.previousReadings)).toEqual([120]);
    expect(listRange).toHaveBeenCalledTimes(1);
    expect(listSkips).not.toHaveBeenCalled();
    expect(store().data).toBeNull();
  });
});
