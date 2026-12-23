import { setDatabase } from '@/database/client';
import { runMigrations } from '@/database/migrations';
import { attachmentsRepository } from '@/database/repositories/attachments';
import { backupRepository } from '@/database/repositories/backup';
import { maintenanceRepository } from '@/database/repositories/maintenance';
import { settingsRepository } from '@/database/repositories/settings';
import { skippedMomentsRepository } from '@/database/repositories/skippedMoments';
import { stripsRepository } from '@/database/repositories/strips';
import { runSeed } from '@/database/seed';
import { createMemoryDatabase } from '@/database/testUtils';
import { deleteAttachmentFile } from '@/services/attachments';
import { shareBackupFile } from '@/services/backup';
import { GESTATIONAL_PATTERN_ID } from '@/shared/constants/defaultPatterns';
import { buildBackup, exportBackup } from '@/shared/hooks/useBackupExport';
import type { Profile } from '@/shared/types/settings';
import { parseBackup } from '@/shared/utils/backup';
import { usePatternsStore } from '@/stores/patterns';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';

import { restoreBackup } from '.';

const mockFiles = new Map<string, string>();

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));
jest.mock('@/services/attachments', () => ({
  readAttachmentBase64: jest.fn(async (uri: string) => mockFiles.get(uri) ?? null),
  writeAttachmentBase64: jest.fn(async (base64: string, _mime: string, id: string) => {
    mockFiles.set(`attachments/${id}.jpg`, base64);
    return `attachments/${id}.jpg`;
  }),
  deleteAttachmentFile: jest.fn((uri: string) => mockFiles.delete(uri)),
}));
jest.mock('@/services/backup', () => ({ shareBackupFile: jest.fn(async () => undefined), pickBackupFile: jest.fn() }));
jest.mock('@/services/export/share', () => ({ SharingUnavailableError: class extends Error {} }));
jest.mock('@/services/notifications', () => ({ cancelAllNotifications: jest.fn(async () => undefined) }));
jest.mock('@/shared/hooks/useReminderSync', () => ({ syncReminders: jest.fn(async () => undefined) }));

let db: ReturnType<typeof createMemoryDatabase>;
const now = new Date(2026, 11, 22, 10);
const profile: Profile = {
  name: 'Ana',
  diabetesType: 'gestational',
  birthDate: '1995-03-02',
  sex: 'female',
  pregnancy: { dueDate: '2027-04-14', weeks: { count: 24, informedOn: '2026-12-22' } },
};

async function openNewDevice() {
  db = createMemoryDatabase();
  setDatabase(db);
  await runMigrations(db);
  await runSeed(now);
  await Promise.all([useSettingsStore.getState().load(), usePatternsStore.getState().load()]);
  await useReadingsStore.getState().load();
}

beforeEach(async () => {
  mockFiles.clear();
  await openNewDevice();
  await usePatternsStore.getState().activate(GESTATIONAL_PATTERN_ID);
  await useReadingsStore.getState().add({ value: 92, context: 'fasting', timestamp: now.toISOString(), note: 'Café "leve"' });
  await useSettingsStore.getState().update('profile', profile);
  await skippedMomentsRepository.create({
    id: 's1', dateKey: '2026-12-21', context: 'bedtime', note: 'Dormi cedo', createdAt: now.toISOString(),
  });
  await stripsRepository.create({ id: 'f1', kind: 'pack', quantity: 50, dateKey: '2026-12-01', createdAt: now.toISOString() });
  await attachmentsRepository.add({ id: 'a1', patternId: GESTATIONAL_PATTERN_ID, fileUri: 'attachments/a1.jpg', mimeType: 'image/jpeg' });
  mockFiles.set('attachments/a1.jpg', 'Zm90bw==');
});

afterEach(() => {
  jest.restoreAllMocks();
  setDatabase(null);
  db.close();
});

const roundTrip = async () => parseBackup(JSON.stringify((await buildBackup(now)).backup), await backupRepository.getDatabaseVersion());

it('leva tudo para outro aparelho: tabelas, configurações e anexos', async () => {
  const tables = await backupRepository.dumpTables();
  const backup = await roundTrip();

  db.close();
  mockFiles.clear();
  await openNewDevice();
  await restoreBackup(backup);

  expect(await backupRepository.dumpTables()).toEqual(tables);
  expect(usePatternsStore.getState().active?.id).toBe(GESTATIONAL_PATTERN_ID);
  expect(useReadingsStore.getState().recent[0]).toMatchObject({ value: 92, note: 'Café "leve"' });
  expect(useSettingsStore.getState().settings).toMatchObject({
    profile,
    onboarding: { completedAt: now.toISOString() },
    backup: { lastBackupAt: now.toISOString() },
  });
  const [attachment] = await attachmentsRepository.listByPattern(GESTATIONAL_PATTERN_ID);
  expect(attachment.id).toBe('a1');
  expect(mockFiles.get(attachment.fileUri)).toBe('Zm90bw==');
});

it('restaurar no mesmo aparelho substitui os dados e apaga o arquivo antigo do anexo', async () => {
  const backup = await roundTrip();
  await useReadingsStore.getState().add({ value: 150, context: 'fasting', timestamp: now.toISOString() });
  await restoreBackup(backup);
  expect((await maintenanceRepository.countRows()).readings).toBe(1);
  expect(deleteAttachmentFile).toHaveBeenCalledWith('attachments/a1.jpg');
  expect(mockFiles.size).toBe(1);
});

it('o bloqueio do app é do aparelho: não vem do backup nem é desligado por ele', async () => {
  await useSettingsStore.getState().update('appLock', { enabled: true });
  const backup = await roundTrip();
  await restoreBackup(backup);
  expect(useSettingsStore.getState().settings.appLock).toEqual({ enabled: true });
  await useSettingsStore.getState().update('appLock', { enabled: false });
  await restoreBackup(backup);
  expect(useSettingsStore.getState().settings.appLock).toEqual({ enabled: false });
});

it('se o banco recusar uma linha, nada muda e os anexos copiados são apagados', async () => {
  const backup = await roundTrip();
  const before = await backupRepository.dumpTables();
  backup.readings[0] = { ...backup.readings[0], value: 9999 };

  await expect(restoreBackup(backup)).rejects.toThrow();

  expect(await backupRepository.dumpTables()).toEqual(before);
  expect((await settingsRepository.get('profile'))?.name).toBe('Ana');
  expect([...mockFiles.keys()]).toEqual(['attachments/a1.jpg']);
});

it('coluna ausente no arquivo fica com o padrão da tabela; desconhecida é ignorada', async () => {
  const backup = await roundTrip();
  const { is_correction: _omitted, ...reading } = backup.readings[0];
  backup.readings = [{ ...reading, 'x); DROP TABLE readings;--': 1 }];
  await restoreBackup(backup);
  expect((await backupRepository.dumpTables()).readings).toMatchObject([{ value: 92, is_correction: 0 }]);
});

it('anexo sem arquivo fica de fora e é contado', async () => {
  mockFiles.clear();
  const { backup, missingFiles } = await buildBackup(now);
  expect(backup.attachments).toEqual([]);
  expect(missingFiles).toBe(1);
});

it('exportar guarda a data; falha ao compartilhar não', async () => {
  jest.mocked(shareBackupFile).mockRejectedValueOnce(new Error('x'));
  await exportBackup(now);
  expect(useSettingsStore.getState().settings.backup?.lastBackupAt).toBeUndefined();

  await exportBackup(now);
  expect(shareBackupFile).toHaveBeenLastCalledWith(expect.any(String), 'mellitus-backup-2026-12-22.json');
  expect((await settingsRepository.get('backup'))?.lastBackupAt).toBe(now.toISOString());
});
