import { DEFAULT_PATTERNS, GESTATIONAL_PATTERN_ID, STANDARD_PATTERN_ID } from '@/shared/constants/defaultPatterns';
import { buildReading } from '@/shared/utils/reading';

import { setDatabase } from './client';
import { MIGRATIONS, runMigrations } from './migrations';
import { attachmentsRepository } from './repositories/attachments';
import { patternsRepository } from './repositories/patterns';
import { readingsRepository } from './repositories/readings';
import { settingsRepository } from './repositories/settings';
import { stripsRepository } from './repositories/strips';
import { maintenanceRepository } from './repositories/maintenance';
import { runSeed } from './seed';
import { wipeDatabase } from './wipe';
import { createMemoryDatabase } from './testUtils';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));

let db: ReturnType<typeof createMemoryDatabase>;

beforeEach(async () => {
  db = createMemoryDatabase();
  setDatabase(db);
  await runMigrations(db);
  await runSeed(new Date(2024, 9, 21, 9, 0));
});

afterEach(() => {
  setDatabase(null);
  db.close();
});

const standard = DEFAULT_PATTERNS[0];
const at = (day: number, h: number, m = 0) => new Date(2024, 9, day, h, m).toISOString();
let seq = 0;
const reading = (value: number, context: 'fasting' | 'post-meal-2h' | 'bedtime', timestamp: string) =>
  buildReading(`r${++seq}`, { value, context, timestamp }, standard);

describe('migrations', () => {
  it('sobe a versão do esquema e não reaplica', async () => {
    expect(await runMigrations(db)).toBe(MIGRATIONS.length);
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
    expect(row?.user_version).toBe(MIGRATIONS.length);
  });

  it('v3 leva as novas metas a quem já tinha o app, sem mexer em padrões próprios', async () => {
    const old = createMemoryDatabase();
    setDatabase(old);
    await runMigrations(old, MIGRATIONS.filter((m) => m.version < 3));
    const insert = (id: string, kind: string, status: string, builtin: number) =>
      old.runAsync(
        `INSERT INTO patterns (id, name, kind, fasting_min, fasting_max, postmeal_max, bedtime_min, bedtime_max, status, is_builtin, created_at, updated_at)
         VALUES (?, ?, ?, 70, 95, 140, 100, 140, ?, ?, '2024', '2024')`,
        [id, id, kind, status, builtin],
      );
    await insert(STANDARD_PATTERN_ID, 'standard', 'inactive', 1);
    await insert(GESTATIONAL_PATTERN_ID, 'gestational', 'active', 1);
    await insert('custom-1', 'custom', 'draft', 0);

    await runMigrations(old);

    expect(await patternsRepository.getById(STANDARD_PATTERN_ID)).toMatchObject({
      bedtime: DEFAULT_PATTERNS[0].bedtime,
      alerts: DEFAULT_PATTERNS[0].alerts,
    });
    expect(await patternsRepository.getActive()).toMatchObject({
      id: GESTATIONAL_PATTERN_ID,
      fasting: DEFAULT_PATTERNS[1].fasting,
      postprandial: { max: 139, max2h: 119 },
      alerts: DEFAULT_PATTERNS[1].alerts,
    });
    const custom = await patternsRepository.getById('custom-1');
    expect(custom).toMatchObject({ fasting: { min: 70, max: 95 }, bedtime: { min: 100, max: 140 }, alerts: { hyper: 200 } });
    expect(custom?.postprandial).toEqual({ max: 140, windowHours: 2 });
    old.close();
  });

  it('desfaz a migration inteira se ela falhar', async () => {
    const fresh = createMemoryDatabase();
    await expect(
      runMigrations(fresh, [{ version: 1, up: 'CREATE TABLE a (id TEXT); CREATE TABLE a (id TEXT);' }]),
    ).rejects.toThrow();
    expect(await fresh.getAllAsync("SELECT name FROM sqlite_master WHERE name = 'a'", [])).toEqual([]);
    fresh.close();
  });
});

describe('seed', () => {
  it('cria os padrões prontos com Diabetes Comum ativo', async () => {
    const patterns = await patternsRepository.list();
    expect(patterns.map((p) => [p.id, p.status, p.isBuiltin])).toEqual([
      [STANDARD_PATTERN_ID, 'active', true],
      [GESTATIONAL_PATTERN_ID, 'inactive', true],
    ]);
    const active = await patternsRepository.getActive();
    expect(active?.fasting).toEqual({ min: 80, max: 130 });
    expect(active?.postprandial).toEqual({ max: 180, windowHours: 2 });
    expect((await patternsRepository.getById(GESTATIONAL_PATTERN_ID))?.postprandial).toEqual(DEFAULT_PATTERNS[1].postprandial);
    expect(active?.alerts).toEqual({ hypo: 70, hyper: 250, hypoBypassDND: true });
  });

  it('grava as configurações iniciais com o ciclo começando no dia da instalação', async () => {
    expect(await settingsRepository.get('appearance')).toBe('system');
    const frequency = await settingsRepository.get('frequency');
    expect(frequency?.mode).toBe('3x');
    expect(frequency?.cycleStart).toBe('2024-10-21');
    expect(await settingsRepository.get('profile')).toBeNull();
  });

  it('roda só na primeira execução', async () => {
    expect(await runSeed()).toBe(false);
    expect(await patternsRepository.count()).toBe(2);
  });
});

describe('settingsRepository', () => {
  it('grava e lê JSON por chave', async () => {
    await settingsRepository.set('profile', { name: 'Ana' });
    await settingsRepository.set('appearance', 'dark');
    expect(await settingsRepository.get('profile')).toEqual({ name: 'Ana' });
    const all = await settingsRepository.getAll();
    expect(all.appearance).toBe('dark');
    expect(all.reminders?.snoozeMinutes).toBe(10);
  });
});

describe('patternsRepository', () => {
  const custom = {
    ...standard,
    id: 'custom-1',
    name: 'Plano Dr. Roberto',
    kind: 'custom' as const,
    condition: 'athlete' as const,
    fasting: { min: 70, max: 120 },
    medicalTeam: { name: 'Dr. Roberto', crm: 'CRM/SP 1', specialty: 'Endocrinologia' },
    status: 'draft' as const,
  };

  it('salva rascunho sem mexer no ativo', async () => {
    await patternsRepository.save(custom, { activate: false });
    expect((await patternsRepository.getActive())?.id).toBe(STANDARD_PATTERN_ID);
    const saved = await patternsRepository.getById('custom-1');
    expect(saved?.status).toBe('draft');
    expect(saved?.medicalTeam?.name).toBe('Dr. Roberto');
  });

  it('salvar e ativar deixa um único padrão ativo', async () => {
    await patternsRepository.save(custom, { activate: true });
    const statuses = (await patternsRepository.list()).map((p) => [p.id, p.status]);
    expect(statuses).toEqual([
      [STANDARD_PATTERN_ID, 'inactive'],
      [GESTATIONAL_PATTERN_ID, 'inactive'],
      ['custom-1', 'active'],
    ]);
  });

  it('ativar troca o padrão ativo e falha sem alterar nada se o id não existir', async () => {
    await patternsRepository.activate(GESTATIONAL_PATTERN_ID);
    expect((await patternsRepository.getActive())?.id).toBe(GESTATIONAL_PATTERN_ID);
    await expect(patternsRepository.activate('nope')).rejects.toThrow();
    expect((await patternsRepository.getActive())?.id).toBe(GESTATIONAL_PATTERN_ID);
  });

  it('protege padrões prontos e o padrão ativo de exclusão', async () => {
    await expect(patternsRepository.remove(GESTATIONAL_PATTERN_ID)).rejects.toThrow();
    await patternsRepository.save(custom, { activate: true });
    await expect(patternsRepository.remove('custom-1')).rejects.toThrow();
    await patternsRepository.activate(STANDARD_PATTERN_ID);
    await patternsRepository.remove('custom-1');
    expect(await patternsRepository.getById('custom-1')).toBeNull();
  });

  it('anexos são apagados junto com o padrão', async () => {
    await patternsRepository.save(custom, { activate: false });
    await attachmentsRepository.add({ id: 'a1', patternId: 'custom-1', fileUri: 'attachments/a1.jpg', mimeType: 'image/jpeg' });
    expect(await attachmentsRepository.listByPattern('custom-1')).toHaveLength(1);
    await patternsRepository.remove('custom-1');
    expect(await attachmentsRepository.listByPattern('custom-1')).toEqual([]);
  });
});

describe('wipeDatabase', () => {
  it('apaga leituras, anexos, padrões próprios e perfil, e volta ao estado de fábrica', async () => {
    await readingsRepository.create(reading(104, 'fasting', at(24, 7)));
    await settingsRepository.set('profile', { name: 'Carlos' });
    await patternsRepository.save({ ...DEFAULT_PATTERNS[0], id: 'custom-1', name: 'Meu padrão' }, { activate: true });
    await attachmentsRepository.add({ id: 'a1', patternId: 'custom-1', fileUri: 'attachments/a1.jpg', mimeType: 'image/jpeg' });

    await stripsRepository.create({ id: 's1', kind: 'pack', quantity: 30, dateKey: '2024-10-24', createdAt: at(24, 7) });

    await wipeDatabase(new Date(2024, 10, 2));

    expect(await maintenanceRepository.countRows()).toMatchObject({ readings: 0, attachments: 0, strip_entries: 0 });
    expect((await patternsRepository.list()).map((p) => p.id).sort()).toEqual(DEFAULT_PATTERNS.map((p) => p.id).sort());
    expect((await patternsRepository.getActive())?.id).toBe(STANDARD_PATTERN_ID);
    const settings = await settingsRepository.getAll();
    expect(settings.profile).toBeUndefined();
    expect(settings.frequency?.cycleStart).toBe('2024-11-02');
  });
});

describe('readingsRepository', () => {
  it('grava a leitura com status e meta e lê de volta igual', async () => {
    const r = buildReading(
      'x1',
      { value: 188, context: 'post-meal-2h', timestamp: at(22, 20, 30), note: ' Pizza ', insulinUnits: 1, isCorrection: true, cycleDay: 'A', cycleSlot: { index: 2, total: 3 } },
      standard,
    );
    await readingsRepository.create(r);
    expect(await readingsRepository.getById('x1')).toEqual(r);
    expect(r).toMatchObject({ status: 'above-target', target: { max: 180 }, note: 'Pizza', patternId: STANDARD_PATTERN_ID });
  });

  it('lista recentes, a última e por dia em ordem de horário', async () => {
    await readingsRepository.create(reading(104, 'fasting', at(24, 7, 30)));
    await readingsRepository.create(reading(122, 'bedtime', at(23, 22, 15)));
    await readingsRepository.create(reading(99, 'fasting', at(23, 7, 45)));

    expect((await readingsRepository.getLatest())?.value).toBe(104);
    expect((await readingsRepository.listRecent(2)).map((r) => r.value)).toEqual([104, 122]);
    expect((await readingsRepository.listForDay('2024-10-23')).map((r) => r.value)).toEqual([99, 122]);
  });

  it('data da primeira leitura, em qualquer ordem de gravação', async () => {
    expect(await readingsRepository.getFirstTimestamp()).toBeNull();
    await readingsRepository.create(reading(104, 'fasting', at(24, 7)));
    await readingsRepository.create(reading(99, 'fasting', at(20, 7)));
    await readingsRepository.create(reading(122, 'fasting', at(23, 7)));
    expect(await readingsRepository.getFirstTimestamp()).toBe(at(20, 7));
  });

  it('consulta por mês local, com filtro de contexto e ordenação', async () => {
    await readingsRepository.create(reading(100, 'fasting', new Date(2024, 8, 30, 23, 59).toISOString()));
    await readingsRepository.create(reading(110, 'fasting', new Date(2024, 9, 1, 0, 0).toISOString()));
    await readingsRepository.create(reading(150, 'post-meal-2h', at(15, 14)));
    await readingsRepository.create(reading(120, 'fasting', new Date(2024, 9, 31, 23, 59).toISOString()));
    await readingsRepository.create(reading(90, 'fasting', new Date(2024, 10, 1, 0, 0).toISOString()));

    expect((await readingsRepository.listByMonth(2024, 10)).map((r) => r.value)).toEqual([120, 150, 110]);
    expect((await readingsRepository.listByMonth(2024, 10, { context: 'fasting', order: 'asc' })).map((r) => r.value)).toEqual([110, 120]);
    expect(await readingsRepository.countByMonth()).toEqual([
      { month: '2024-11', total: 1 },
      { month: '2024-10', total: 3 },
      { month: '2024-09', total: 1 },
    ]);
  });

  it('atualiza e exclui', async () => {
    const r = reading(104, 'fasting', at(24, 7, 30));
    await readingsRepository.create(r);
    await readingsRepository.update({ ...r, value: 140, status: 'above-target' });
    expect(await readingsRepository.getById(r.id)).toMatchObject({ value: 140, status: 'above-target' });
    await readingsRepository.remove(r.id);
    expect(await readingsRepository.getById(r.id)).toBeNull();
  });

  it('calcula estatísticas do período no banco', async () => {
    await readingsRepository.create(reading(80, 'fasting', at(2, 7)));
    await readingsRepository.create(reading(120, 'fasting', at(3, 7)));
    await readingsRepository.create(reading(250, 'post-meal-2h', at(4, 14)));
    const stats = await readingsRepository.statsForRange(at(1, 0), at(4, 0));
    expect(stats.count).toBe(2);
    expect(stats.mean).toBe(100);
    expect(stats.tir.inRange).toBe(1);
  });

  it('importa em lote pulando duplicatas do mesmo minuto e valor', async () => {
    await readingsRepository.create(reading(104, 'fasting', new Date(2024, 9, 24, 7, 30, 42).toISOString()));
    const inserted = await readingsRepository.createMany([
      { ...reading(104, 'fasting', at(24, 7, 30)), source: 'import' },
      { ...reading(105, 'fasting', at(24, 7, 30)), source: 'import' },
      { ...reading(188, 'post-meal-2h', at(24, 20)), source: 'import' },
    ]);
    expect(inserted).toBe(2);
    expect((await readingsRepository.listByMonth(2024, 10, { order: 'asc' })).map((r) => [r.value, r.source])).toEqual([
      [105, 'import'],
      [104, 'manual'],
      [188, 'import'],
    ]);
    expect(await readingsRepository.listMinuteKeys(at(24, 0), at(25, 0))).toEqual(
      expect.arrayContaining([{ minute: at(24, 7, 30).slice(0, 16), value: 104 }]),
    );
  });

  it('importação em lote desfaz tudo se uma leitura falhar', async () => {
    await expect(
      readingsRepository.createMany([reading(104, 'fasting', at(24, 7)), { ...reading(104, 'fasting', at(25, 7)), value: 700 }]),
    ).rejects.toThrow();
    expect(await readingsRepository.listByMonth(2024, 10)).toEqual([]);
  });

  it('o banco rejeita valores fora de 20–600', async () => {
    await expect(readingsRepository.create({ ...reading(104, 'fasting', at(1, 7)), value: 700 })).rejects.toThrow();
  });

  it('grava e lê leitura sem meta', async () => {
    const r = buildReading('sem-meta', { value: 140, context: 'bedtime', timestamp: at(24, 22) }, DEFAULT_PATTERNS[1]);
    await readingsRepository.create(r);
    const saved = await readingsRepository.getById('sem-meta');
    expect(saved?.status).toBe('no-target');
    expect(saved?.target).toBeUndefined();
  });

  it('a leitura mantém a meta gravada mesmo se o padrão mudar depois', async () => {
    const r = reading(125, 'fasting', at(24, 7));
    await readingsRepository.create(r);
    await patternsRepository.activate(GESTATIONAL_PATTERN_ID);
    expect(await readingsRepository.getById(r.id)).toMatchObject({ status: 'in-range', target: { min: 80, max: 130 } });
  });
});
