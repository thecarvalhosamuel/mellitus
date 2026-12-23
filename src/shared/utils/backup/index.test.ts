import { type BackupErrorReason, BackupFormatError, backupFileName, formatBackupDate, getBackupNotice, parseBackup } from '.';

const exportedAt = new Date(2026, 11, 22, 10, 0).toISOString();
const valid = () => ({
  app: 'mellitus',
  schemaVersion: 1,
  databaseVersion: 4,
  exportedAt,
  patterns: [{ id: 'builtin-standard', name: 'Diabetes Comum', status: 'active' }],
  readings: [{ id: 'r1', value: 104, measured_at: exportedAt, context: 'fasting', status: 'in-range', note: null }],
  skippedMoments: [{ id: 's1', date_key: '2026-12-21', context: 'bedtime', note: 'Dormi cedo' }],
  stripEntries: [{ id: 'f1', kind: 'pack', quantity: 50, date_key: '2026-12-01' }],
  settings: { frequency: { mode: '3x', cycleStart: '2026-12-01' } } as Record<string, unknown>,
  attachments: [
    { id: 'a1', patternId: 'builtin-standard', mimeType: 'image/jpeg', createdAt: exportedAt, base64: 'AAAA' },
  ],
});
type Raw = ReturnType<typeof valid>;

function reasonFor(text: string): BackupErrorReason | null {
  try {
    parseBackup(text, 4);
    return null;
  } catch (error) {
    if (error instanceof BackupFormatError) return error.reason;
    throw error;
  }
}
const reasonWith = (patch: Record<string, unknown>) => reasonFor(JSON.stringify({ ...valid(), ...patch }));
const row = (key: 'readings' | 'patterns' | 'stripEntries' | 'attachments', patch: object) => ({
  [key]: [{ ...(valid() as Raw)[key][0], ...patch }],
});

describe('parseBackup', () => {
  it('aceita um backup válido e completa o que falta nas configurações', () => {
    const backup = parseBackup(JSON.stringify(valid()), 4);
    expect(backup.readings).toHaveLength(1);
    expect(backup.settings).toMatchObject({
      appearance: 'system',
      frequency: { mode: '3x' },
      reminders: { alarmsEnabled: true },
      onboarding: { completedAt: exportedAt },
      backup: { lastBackupAt: exportedAt, monthlyReminder: false },
    });
  });

  it('recusa o que não é backup do Mellitus', () => {
    expect(reasonFor('não é json')).toBe('not-backup');
    expect(reasonFor('[]')).toBe('not-backup');
    expect(reasonWith({ app: 'outro' })).toBe('not-backup');
  });

  it('recusa arquivo de versão mais nova do formato ou do banco', () => {
    expect(reasonWith({ schemaVersion: 2 })).toBe('newer-version');
    expect(reasonWith({ databaseVersion: 5 })).toBe('newer-version');
  });

  it('hipos sem medição: opcionais em backup antigo, conferidas no novo', () => {
    const parse = (databaseVersion: number, hypoEpisodes?: unknown) =>
      parseBackup(JSON.stringify({ ...valid(), databaseVersion, hypoEpisodes }), 7).hypoEpisodes;
    const episode = { id: 'h1', occurred_at: exportedAt, symptoms: 'tremor,hunger', needed_help: 0, meter_low: 1, note: null };
    expect(parse(6)).toEqual([]);
    expect(parse(7, [episode])).toEqual([episode]);
    expect(() => parse(7)).toThrow(BackupFormatError);
    expect(() => parse(7, [{ ...episode, symptoms: 'constructor' }])).toThrow(BackupFormatError);
    expect(() => parse(7, [{ ...episode, needed_help: 2 }])).toThrow(BackupFormatError);
  });

  it('dados pessoais do perfil: opcionais, conferidos quando existem', () => {
    const parse = (profile: object) =>
      parseBackup(JSON.stringify({ ...valid(), settings: { profile } }), 4).settings.profile;
    const full = {
      name: 'Ana',
      birthDate: '1995-03-02',
      sex: 'female',
      pregnancy: { dueDate: '2027-04-14', weeks: { count: 24, informedOn: '2026-12-22' } },
    };
    expect(parse({ name: 'Ana' })).toEqual({ name: 'Ana' });
    expect(parse(full)).toEqual(full);
    const damaged = [
      { birthDate: '02/03/1995' },
      { sex: 'constructor' },
      { pregnancy: { dueDate: 'abril' } },
      { pregnancy: { weeks: { count: 24 } } },
      { pregnancy: { weeks: { count: 99, informedOn: '2026-12-22' } } },
    ];
    for (const patch of damaged) expect(() => parse({ ...full, ...patch })).toThrow(BackupFormatError);
  });

  it.each([
    ['sem leituras', { readings: undefined }],
    ['momento desconhecido', row('readings', { context: 'lunch' })],
    ['status herdado de objeto', row('readings', { status: 'constructor' })],
    ['data inválida', row('readings', { measured_at: 'ontem' })],
    ['nenhum padrão ativo', row('patterns', { status: 'inactive' })],
    ['id com caminho de arquivo', row('attachments', { id: '../fora' })],
    ['anexo sem padrão', row('attachments', { patternId: 'sumiu' })],
    ['dia inválido nas fitas', row('stripEntries', { date_key: '1/12' })],
    ['horário inválido nas fitas', row('stripEntries', { time: '25:00' })],
    ['validade inválida nas fitas', row('stripEntries', { expires_on: '08/2027' })],
    ['frequência desconhecida', { settings: { frequency: { mode: '9x', cycleStart: '2026-12-01' } } }],
  ])('recusa conteúdo danificado: %s', (_name, patch) => {
    expect(reasonWith(patch)).toBe('damaged');
  });
});

describe('getBackupNotice', () => {
  const now = new Date(2026, 11, 22, 10);
  const last = (month: number, day: number) => ({
    monthlyReminder: false,
    lastBackupAt: new Date(2026, month - 1, day, 10).toISOString(),
  });

  it('avisa só depois de 30 dias do último backup', () => {
    expect(getBackupNotice(last(11, 22), 10, now)).toBeNull();
    expect(getBackupNotice(last(11, 21), 10, now)).toContain('31 dias');
    expect(getBackupNotice(last(1, 1), 0, now)).toBeNull();
  });

  it('quem nunca fez backup é avisado a partir de 30 leituras', () => {
    expect(getBackupNotice(undefined, 29, now)).toBeNull();
    expect(getBackupNotice(undefined, 30, now)).toContain('só neste aparelho');
  });
});

it('nome do arquivo e data usam o dia local', () => {
  expect(backupFileName(new Date(2026, 11, 22, 23, 30))).toBe('mellitus-backup-2026-12-22.json');
  expect(formatBackupDate(exportedAt)).toBe('22/12/2026');
});
