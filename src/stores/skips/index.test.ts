import { setDatabase } from '@/database/client';
import { runMigrations } from '@/database/migrations';
import { skippedMomentsRepository } from '@/database/repositories/skippedMoments';
import { createMemoryDatabase } from '@/database/testUtils';
import { toDateKey } from '@/shared/utils/date';

import { useHistoryStore } from '@/stores/history';

import { useSkipsStore } from '.';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));

let db: ReturnType<typeof createMemoryDatabase>;

beforeEach(async () => {
  db = createMemoryDatabase();
  setDatabase(db);
  await runMigrations(db);
  useSkipsStore.setState({ today: [] });
  useHistoryStore.setState({ readings: [], skips: [], months: [], loaded: false });
});

afterEach(() => {
  setDatabase(null);
  db.close();
});

describe('pular medição', () => {
  it('grava o momento pulado de hoje com a nota sem espaços sobrando', async () => {
    await useSkipsStore.getState().skip('bedtime', '  sem fitas em casa  ');
    const saved = await skippedMomentsRepository.listForDay(toDateKey(new Date()));
    expect(saved).toEqual([expect.objectContaining({ context: 'bedtime', note: 'sem fitas em casa' })]);
    expect(useSkipsStore.getState().today).toEqual(saved);
  });

  it('não pula sem nota', async () => {
    await expect(useSkipsStore.getState().skip('fasting', '   ')).rejects.toThrow();
    expect(useSkipsStore.getState().today).toEqual([]);
    expect(await skippedMomentsRepository.listForDay(toDateKey(new Date()))).toEqual([]);
  });

  it('o banco também recusa nota vazia', async () => {
    await expect(
      skippedMomentsRepository.create({ id: 'x', dateKey: '2024-10-24', context: 'fasting', note: ' ', createdAt: '' }),
    ).rejects.toThrow();
  });

  it('desfazer volta o momento para pendente', async () => {
    const skip = await useSkipsStore.getState().skip('fasting', 'orientação médica');
    await useSkipsStore.getState().undo(skip.id);
    expect(useSkipsStore.getState().today).toEqual([]);
    expect(await skippedMomentsRepository.listForDay(skip.dateKey)).toEqual([]);
  });

  it('edita a nota de uma medição pulada, inclusive de outro dia', async () => {
    const skip = await useSkipsStore.getState().skip('fasting', 'sem fitas');
    await useSkipsStore.getState().updateNote(skip.id, '  acabaram as fitas  ');
    expect(useSkipsStore.getState().today).toEqual([expect.objectContaining({ id: skip.id, note: 'acabaram as fitas' })]);
    expect(await skippedMomentsRepository.listForDay(skip.dateKey)).toEqual([
      expect.objectContaining({ note: 'acabaram as fitas' }),
    ]);

    await skippedMomentsRepository.create({ id: 'old', dateKey: '2024-10-01', context: 'bedtime', note: 'viagem', createdAt: '' });
    await useSkipsStore.getState().updateNote('old', 'estava em viagem');
    expect(await skippedMomentsRepository.listForDay('2024-10-01')).toEqual([
      expect.objectContaining({ note: 'estava em viagem' }),
    ]);
  });

  it('não troca a nota por uma vazia', async () => {
    const skip = await useSkipsStore.getState().skip('fasting', 'sem fitas');
    await expect(useSkipsStore.getState().updateNote(skip.id, '  ')).rejects.toThrow();
    expect(await skippedMomentsRepository.listForDay(skip.dateKey)).toEqual([expect.objectContaining({ note: 'sem fitas' })]);
  });

  it('o histórico do mês mostra a medição pulada', async () => {
    const now = new Date();
    await useHistoryStore.getState().selectMonth({ year: now.getFullYear(), month: now.getMonth() + 1 });
    await useSkipsStore.getState().skip('fasting', 'estava em viagem');
    for (let i = 0; i < 50 && useHistoryStore.getState().skips.length === 0; i++) await new Promise((r) => setTimeout(r, 0));
    expect(useHistoryStore.getState().skips).toEqual([expect.objectContaining({ note: 'estava em viagem' })]);

    await useHistoryStore.getState().selectMonth({ year: 2000, month: 1 });
    expect(useHistoryStore.getState().skips).toEqual([]);
  });

  it('busca as puladas de um período por dia local, com fim exclusivo', async () => {
    const make = (id: string, dateKey: string) =>
      skippedMomentsRepository.create({ id, dateKey, context: 'fasting', note: 'sem fitas', createdAt: `${dateKey}T10:00:00.000Z` });
    await make('a', '2024-09-30');
    await make('b', '2024-10-01');
    await make('c', '2024-10-31');
    await make('d', '2024-11-01');
    const list = await useSkipsStore.getState().listRange(new Date(2024, 9, 1), new Date(2024, 10, 1));
    expect(list.map((s) => s.id)).toEqual(['b', 'c']);
  });

  it('reverte o estado se a gravação falhar', async () => {
    jest.spyOn(skippedMomentsRepository, 'create').mockRejectedValueOnce(new Error('disco cheio'));
    await expect(useSkipsStore.getState().skip('fasting', 'sem fitas')).rejects.toThrow('disco cheio');
    expect(useSkipsStore.getState().today).toEqual([]);
  });
});
