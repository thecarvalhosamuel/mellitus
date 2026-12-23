import { DEFAULT_SETTINGS } from '@/shared/constants/defaultSettings';
import { FREQUENCY_LABELS } from '@/shared/constants/frequency';
import { GLUCOSE_STATUS } from '@/shared/constants/glucose';
import { HYPO_SYMPTOMS } from '@/shared/constants/hypoSymptoms';
import { PREGNANCY_MAX_WEEKS } from '@/shared/constants/pregnancy';
import { READING_CONTEXTS } from '@/shared/constants/readingContexts';
import { SEX_LABELS } from '@/shared/constants/sex';
import type { BackupAttachment, BackupFile, BackupRow } from '@/shared/types/backup';
import type { BackupSettings, SettingsMap } from '@/shared/types/settings';
import { daysBetween, toDateKey } from '@/shared/utils/date';
import { formatDateKey } from '@/shared/utils/format';

// Regras do arquivo de backup (DESIGN.md §13.6). Tudo é conferido antes de tocar no banco.

export const BACKUP_SCHEMA_VERSION = 1;
/** Primeira versão do banco com hipos sem medição: backups anteriores não têm essa lista. */
const HYPO_EPISODES_DATABASE_VERSION = 7;
/** Depois disso, o Histórico sugere um backup novo. */
export const BACKUP_STALE_DAYS = 30;
/** Quem nunca fez backup só é avisado quando já tem o que perder. */
export const BACKUP_NOTICE_MIN_READINGS = 30;

/** `not-backup`: outro arquivo · `newer-version`: feito por um app mais novo · `damaged`: conteúdo incompleto. */
export type BackupErrorReason = 'not-backup' | 'newer-version' | 'damaged';

export class BackupFormatError extends Error {
  constructor(readonly reason: BackupErrorReason) {
    super(`Backup inválido: ${reason}`);
  }
}

type JsonObject = Record<string, unknown>;

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isIn = (map: object, value: unknown) => typeof value === 'string' && Object.hasOwn(map, value);
const isInstant = (value: unknown) => typeof value === 'string' && !Number.isNaN(Date.parse(value));
const isDateKey = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isTime = (value: unknown) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const isFlag = (value: unknown) => value === 0 || value === 1;
const isId = (value: unknown): value is string => typeof value === 'string' && /^[\w-]{1,100}$/.test(value);

const MIME_TYPES: Record<BackupAttachment['mimeType'], true> = {
  'image/jpeg': true,
  'image/png': true,
  'application/pdf': true,
};
const APPEARANCES: Record<SettingsMap['appearance'], true> = { system: true, light: true, dark: true };

function check(condition: boolean): asserts condition {
  if (!condition) throw new BackupFormatError('damaged');
}

function parseRows(value: unknown, isValid: (row: BackupRow) => boolean): BackupRow[] {
  check(Array.isArray(value));
  return value.map((row: unknown) => {
    check(isObject(row) && isId(row.id));
    check(Object.values(row).every((v) => v === null || typeof v === 'string' || Number.isFinite(v)));
    check(isValid(row as BackupRow));
    return row as BackupRow;
  });
}

function parseAttachments(value: unknown, patternIds: Set<unknown>): BackupAttachment[] {
  check(Array.isArray(value));
  return value.map((item: unknown) => {
    check(isObject(item) && isId(item.id) && patternIds.has(item.patternId));
    check(isIn(MIME_TYPES, item.mimeType) && isInstant(item.createdAt) && typeof item.base64 === 'string');
    return item as BackupAttachment;
  });
}

/** Dados pessoais são opcionais, mas o que vier precisa servir para as contas da gestação. */
function isProfile(profile: JsonObject): boolean {
  const { name, birthDate, sex, pregnancy } = profile;
  if (typeof name !== 'string') return false;
  if (birthDate !== undefined && !isDateKey(birthDate)) return false;
  if (sex !== undefined && !isIn(SEX_LABELS, sex)) return false;
  if (pregnancy === undefined) return true;
  if (!isObject(pregnancy) || (pregnancy.dueDate !== undefined && !isDateKey(pregnancy.dueDate))) return false;
  const { weeks } = pregnancy;
  if (weeks === undefined) return true;
  if (!isObject(weeks) || !isDateKey(weeks.informedOn)) return false;
  return Number.isInteger(weeks.count) && Number(weeks.count) >= 0 && Number(weeks.count) <= PREGNANCY_MAX_WEEKS;
}

/** Chaves conhecidas; o que faltar (backup de versão antiga) volta ao valor de fábrica. */
function parseSettings(value: unknown, exportedAt: string): Partial<SettingsMap> {
  check(isObject(value));
  const { profile, appearance, frequency, reminders, exportReminders, onboarding, backup } = value;
  const optionalObject = (v: unknown) => v === undefined || isObject(v);
  check([profile, frequency, reminders, exportReminders, onboarding, backup].every(optionalObject));
  check(appearance === undefined || isIn(APPEARANCES, appearance));
  check(!isObject(profile) || isProfile(profile));
  check(!isObject(frequency) || (isIn(FREQUENCY_LABELS, frequency.mode) && isDateKey(frequency.cycleStart)));

  const saved = value as Partial<SettingsMap>;
  const defaults = DEFAULT_SETTINGS;
  return {
    ...(saved.profile && { profile: saved.profile }),
    appearance: saved.appearance ?? defaults.appearance,
    frequency: saved.frequency ?? { ...defaults.frequency, cycleStart: toDateKey(exportedAt) },
    reminders: {
      ...defaults.reminders,
      ...saved.reminders,
      restDay: { ...defaults.reminders.restDay, ...saved.reminders?.restDay },
    },
    exportReminders: {
      weeklyXlsx: { ...defaults.exportReminders.weeklyXlsx, ...saved.exportReminders?.weeklyXlsx },
      monthlyPdf: { ...defaults.exportReminders.monthlyPdf, ...saved.exportReminders?.monthlyPdf },
    },
    // Quem restaura já passou pelo cadastro inicial.
    onboarding: { completedAt: saved.onboarding?.completedAt ?? exportedAt },
    // O próprio arquivo restaurado é o backup mais recente destes dados.
    backup: { monthlyReminder: saved.backup?.monthlyReminder === true, lastBackupAt: exportedAt },
    updates: defaults.updates,
    // Quem restaura decide: o aparelho novo pode nem ter senha (restoreBackup mantém a escolha atual).
    appLock: defaults.appLock,
  };
}

/** Lê e confere o arquivo inteiro. Lança `BackupFormatError` se ele não puder ser restaurado. */
export function parseBackup(text: string, databaseVersion: number): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new BackupFormatError('not-backup');
  }
  if (!isObject(data) || data.app !== 'mellitus') throw new BackupFormatError('not-backup');

  const { schemaVersion, databaseVersion: fileDatabase, exportedAt } = data;
  check(typeof schemaVersion === 'number' && typeof fileDatabase === 'number');
  if (schemaVersion > BACKUP_SCHEMA_VERSION || fileDatabase > databaseVersion) {
    throw new BackupFormatError('newer-version');
  }
  check(typeof exportedAt === 'string' && isInstant(exportedAt));

  const patterns = parseRows(data.patterns, (row) => typeof row.name === 'string');
  check(patterns.filter((row) => row.status === 'active').length === 1);

  return {
    app: 'mellitus',
    schemaVersion,
    databaseVersion: fileDatabase,
    exportedAt,
    patterns,
    readings: parseRows(
      data.readings,
      (row) =>
        typeof row.value === 'number' &&
        isInstant(row.measured_at) &&
        isIn(READING_CONTEXTS, row.context) &&
        isIn(GLUCOSE_STATUS, row.status),
    ),
    skippedMoments: parseRows(
      data.skippedMoments,
      (row) => isDateKey(row.date_key) && isIn(READING_CONTEXTS, row.context),
    ),
    stripEntries: parseRows(
      data.stripEntries,
      (row) =>
        isDateKey(row.date_key) &&
        typeof row.quantity === 'number' &&
        (row.time == null || isTime(row.time)) &&
        (row.expires_on == null || isDateKey(row.expires_on)),
    ),
    hypoEpisodes: parseRows(
      fileDatabase < HYPO_EPISODES_DATABASE_VERSION ? [] : data.hypoEpisodes,
      (row) =>
        isInstant(row.occurred_at) &&
        typeof row.symptoms === 'string' &&
        row.symptoms.split(',').every((s) => s === '' || isIn(HYPO_SYMPTOMS, s)) &&
        isFlag(row.needed_help) &&
        isFlag(row.meter_low),
    ),
    settings: parseSettings(data.settings, exportedAt),
    attachments: parseAttachments(data.attachments, new Set(patterns.map((row) => row.id))),
  };
}

/** "mellitus-backup-2026-12-22.json" */
export const backupFileName = (now: Date) => `mellitus-backup-${toDateKey(now)}.json`;

/** "22/12/2026" */
export const formatBackupDate = (instant: string): string => formatDateKey(toDateKey(instant));

/** Mensagem do aviso no Histórico, ou `null` se não há o que lembrar. */
export function getBackupNotice(
  backup: BackupSettings | undefined,
  totalReadings: number,
  now: Date = new Date(),
): string | null {
  if (totalReadings === 0) return null;
  if (!backup?.lastBackupAt) {
    return totalReadings >= BACKUP_NOTICE_MIN_READINGS
      ? 'Seus registros estão só neste aparelho. Guarde uma cópia para não perder nada se trocar de celular.'
      : null;
  }
  const days = daysBetween(toDateKey(backup.lastBackupAt), toDateKey(now));
  return days > BACKUP_STALE_DAYS ? `Seu último backup foi há ${days} dias. Que tal guardar uma cópia nova?` : null;
}
