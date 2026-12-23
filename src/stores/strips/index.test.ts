import { setDatabase } from '@/database/client';
import { runMigrations } from '@/database/migrations';
import { readingsRepository } from '@/database/repositories/readings';
import { stripsRepository } from '@/database/repositories/strips';
import { runSeed } from '@/database/seed';
import { createMemoryDatabase } from '@/database/testUtils';
import { DEFAULT_PATTERNS } from '@/shared/constants/defaultPatterns';
import { buildReading } from '@/shared/utils/reading';
import { usePatternsStore } from '@/stores/patterns';
import { useReadingsStore } from '@/stores/readings';

import { useStripsStore } from '.';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));

let db: ReturnType<typeof createMemoryDatabase>;

beforeEach(async () => {
  db = createMemoryDatabase();
  setDatabase(db);
  await runMigrations(db);
  await runSeed();
  await usePatternsStore.getState().load();
  useStripsStore.setState({ entries: [], usage: [], balance: null, pace: null });
});

afterEach(() => {
  jest.restoreAllMocks();
  setDatabase(null);
  db.close();
});

const strips = () => useStripsStore.getState();
const at = (day: number, h: number, m = 0) => new Date(2024, 9, day, h, m).toISOString();
const measure = (id: string, timestamp: string, source: 'manual' | 'import' = 'manual') =>
  readingsRepository.create(buildReading(id, { value: 100, context: 'fasting', timestamp, source }, DEFAULT_PATTERNS[0]));

const waitForBalance = async (expected: number) => {
  for (let i = 0; i < 50 && strips().balance !== expected; i++) await new Promise((r) => setTimeout(r, 0));
  expect(strips().balance).toBe(expected);
};

it('caixa retroativa desconta só medições manuais desde o começo do dia, no fuso local', async () => {
  await measure('antes', at(9, 23, 59));
  await measure('meia-noite', at(10, 0, 0));
  await measure('noite', at(10, 23, 30));
  await measure('importada', at(11, 8), 'import');
  await strips().add({ kind: 'pack', quantity: 30, dateKey: '2024-10-10' });
  expect(strips().balance).toBe(28);
  expect(strips().usage).toEqual([at(10, 0, 0), at(10, 23, 30)]);
});

it('caixa cadastrada hoje não desconta medições anteriores ao cadastro', async () => {
  const now = new Date(2024, 9, 10, 14, 30);
  jest.useFakeTimers({ now, doNotFake: ['setTimeout', 'setImmediate', 'nextTick', 'queueMicrotask'] });
  try {
    await measure('manha', at(10, 7));
    await strips().add({ kind: 'pack', quantity: 30, dateKey: '2024-10-10' });
    expect(strips().balance).toBe(30);
    await measure('tarde', at(10, 18));
    await strips().load();
    expect(strips().balance).toBe(29);
  } finally {
    jest.useRealTimers();
  }
});

it('perdas descontam; editar e excluir recalculam', async () => {
  const pack = await strips().add({ kind: 'pack', quantity: 30, dateKey: '2024-10-10' });
  const loss = await strips().add({ kind: 'error', quantity: 2, dateKey: '2024-10-11' });
  expect(strips().balance).toBe(28);
  await strips().update(pack.id, { kind: 'pack', quantity: 50, dateKey: '2024-10-09' });
  expect(strips().balance).toBe(48);
  await strips().remove(loss.id);
  expect(strips().balance).toBe(50);
  expect(await stripsRepository.list()).toEqual([{ ...pack, quantity: 50, dateKey: '2024-10-09' }]);
});

it('grava, troca e remove a validade; caixa vencida não entra no saldo', async () => {
  const input = { kind: 'pack' as const, quantity: 30, dateKey: '2024-10-10' };
  const pack = await strips().add({ ...input, expiresOn: '2099-08-31' });
  expect((await stripsRepository.list())[0].expiresOn).toBe('2099-08-31');
  await strips().update(pack.id, { ...input, expiresOn: '2024-10-31' });
  expect(strips()).toMatchObject({ balance: 0, expired: [{ quantity: 30, expiresOn: '2024-10-31' }] });
  await strips().update(pack.id, { ...input, expiresOn: undefined });
  expect((await stripsRepository.list())[0].expiresOn).toBeUndefined();
  expect(strips().balance).toBe(30);
});

it('grava e troca o horário; o saldo segue a hora informada', async () => {
  const input = { kind: 'pack' as const, quantity: 30, dateKey: '2024-10-10' };
  await measure('manha', at(10, 7));
  await measure('tarde', at(10, 18));
  const pack = await strips().add({ ...input, time: '08:00' });
  expect((await stripsRepository.list())[0].time).toBe('08:00');
  expect(strips().balance).toBe(29);
  await strips().update(pack.id, { ...input, time: '06:30' });
  expect((await stripsRepository.list())[0].time).toBe('06:30');
  expect(strips().balance).toBe(28);
});

it('registrar e excluir uma medição atualiza o saldo', async () => {
  await strips().add({ kind: 'pack', quantity: 30, dateKey: '2024-10-10' });
  const reading = await useReadingsStore.getState().add({ value: 100, context: 'fasting', timestamp: at(12, 7) });
  await waitForBalance(29);
  await useReadingsStore.getState().remove(reading.id);
  await waitForBalance(30);
});

it('calcula a média dos dias completos, sem hoje nem importadas', async () => {
  const daysAgo = (days: number, h: number) => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - days, h).toISOString();
  };
  for (const day of [1, 2, 3, 4]) await measure(`m${day}`, daysAgo(day, 7));
  await measure('hoje', daysAgo(0, 0));
  await measure('importada', daysAgo(2, 9), 'import');
  await strips().load();
  expect(strips().pace).toBeNull(); // sem caixa, não calcula
  await strips().add({ kind: 'pack', quantity: 30, dateKey: '2024-10-10' });
  expect(strips().pace).toEqual({ days: 4, perDay: 1, moments: [{ context: 'fasting', perDay: 1, minutes: 420 }] });
});

it('recusa quantidade inválida e reverte se a gravação falhar', async () => {
  await expect(strips().add({ kind: 'pack', quantity: 0, dateKey: '2024-10-10' })).rejects.toThrow();
  jest.spyOn(stripsRepository, 'create').mockRejectedValueOnce(new Error('disco cheio'));
  await expect(strips().add({ kind: 'pack', quantity: 30, dateKey: '2024-10-10' })).rejects.toThrow('disco cheio');
  expect(strips()).toMatchObject({ entries: [], balance: null });
});
