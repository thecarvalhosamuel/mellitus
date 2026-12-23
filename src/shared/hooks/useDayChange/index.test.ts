import { setDatabase } from '@/database/client';
import { runMigrations } from '@/database/migrations';
import { runSeed } from '@/database/seed';
import { createMemoryDatabase } from '@/database/testUtils';
import { useDashboardStore } from '@/stores/dashboard';
import { useHistoryStore } from '@/stores/history';
import { usePatternsStore } from '@/stores/patterns';
import { useReadingsStore } from '@/stores/readings';
import { useSkipsStore } from '@/stores/skips';

import { refreshDay } from '.';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));
jest.mock('@/services/errorLog', () => ({ logFailure: () => () => undefined, logError: jest.fn() }));
jest.mock('@/services/attachments', () => ({}));

const night = new Date(2026, 11, 31, 22);
const morning = new Date(2027, 0, 1, 8);
let db: ReturnType<typeof createMemoryDatabase>;

beforeEach(async () => {
  // Só o relógio é falso: o banco e as promessas seguem normais.
  jest.useFakeTimers({ now: night, doNotFake: ['setTimeout', 'setImmediate', 'nextTick', 'queueMicrotask'] });
  db = createMemoryDatabase();
  setDatabase(db);
  await runMigrations(db);
  await runSeed(night);
  await usePatternsStore.getState().load();
  await useReadingsStore.getState().load();
  await useSkipsStore.getState().load();
  await useReadingsStore.getState().add({ value: 104, context: 'fasting', timestamp: new Date(2026, 11, 31, 7, 30).toISOString() });
  await useSkipsStore.getState().skip('bedtime', 'Dormi cedo');
});

afterEach(() => {
  jest.useRealTimers();
  setDatabase(null);
  db.close();
});

it('na virada, leituras e puladas de ontem deixam de contar como hoje', async () => {
  expect(useReadingsStore.getState().today).toHaveLength(1);
  expect(useSkipsStore.getState().today).toHaveLength(1);

  jest.setSystemTime(morning);
  await refreshDay();

  expect(useReadingsStore.getState().today).toEqual([]);
  expect(useSkipsStore.getState().today).toEqual([]);
  // A última leitura continua disponível.
  expect(useReadingsStore.getState().recent).toHaveLength(1);
});

it('atualiza o painel já aberto para o mês novo e não carrega telas nunca abertas', async () => {
  useHistoryStore.setState({ loaded: false });
  await useDashboardStore.getState().reload();
  expect(useDashboardStore.getState().periodReadings).toHaveLength(1);

  jest.setSystemTime(morning);
  await refreshDay();

  expect(useDashboardStore.getState().periodReadings).toEqual([]);
  expect(useHistoryStore.getState().loaded).toBe(false);
});
