import type { Database } from '../client';

export type Migration = { version: number; up: string };

// Nunca editar uma migration já publicada: mudanças entram como nova versão (DESIGN.md §13.4).
export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    up: `
      CREATE TABLE patterns (
        id                    TEXT PRIMARY KEY,
        name                  TEXT NOT NULL,
        kind                  TEXT NOT NULL CHECK (kind IN ('standard','gestational','custom')),
        condition             TEXT,
        fasting_min           INTEGER,
        fasting_max           INTEGER,
        postmeal_max          INTEGER,
        postmeal_window_hours INTEGER NOT NULL DEFAULT 2 CHECK (postmeal_window_hours IN (1,2)),
        bedtime_min           INTEGER,
        bedtime_max           INTEGER,
        alert_hypo            INTEGER NOT NULL DEFAULT 70,
        alert_hyper           INTEGER NOT NULL DEFAULT 200,
        hypo_bypass_dnd       INTEGER NOT NULL DEFAULT 1,
        doctor_name           TEXT,
        doctor_crm            TEXT,
        doctor_specialty      TEXT,
        medical_notes         TEXT,
        reviewed_at           TEXT,
        status                TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active','draft','inactive')),
        is_builtin            INTEGER NOT NULL DEFAULT 0,
        created_at            TEXT NOT NULL,
        updated_at            TEXT NOT NULL
      );
      CREATE UNIQUE INDEX idx_patterns_single_active ON patterns(status) WHERE status = 'active';

      CREATE TABLE readings (
        id               TEXT PRIMARY KEY,
        value            INTEGER NOT NULL CHECK (value BETWEEN 20 AND 600),
        measured_at      TEXT NOT NULL,
        context          TEXT NOT NULL,
        note             TEXT,
        insulin_units    REAL,
        is_correction    INTEGER NOT NULL DEFAULT 0,
        cycle_day        TEXT CHECK (cycle_day IN ('A','B')),
        cycle_slot_index INTEGER,
        cycle_slot_total INTEGER,
        pattern_id       TEXT REFERENCES patterns(id) ON DELETE SET NULL,
        target_min       INTEGER,
        target_max       INTEGER,
        status           TEXT NOT NULL,
        source           TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','import')),
        created_at       TEXT NOT NULL,
        updated_at       TEXT NOT NULL
      );
      CREATE INDEX idx_readings_measured_at ON readings(measured_at DESC);
      CREATE INDEX idx_readings_context     ON readings(context, measured_at DESC);

      CREATE TABLE attachments (
        id          TEXT PRIMARY KEY,
        pattern_id  TEXT NOT NULL REFERENCES patterns(id) ON DELETE CASCADE,
        file_uri    TEXT NOT NULL,
        mime_type   TEXT NOT NULL,
        created_at  TEXT NOT NULL
      );

      CREATE TABLE settings (
        key         TEXT PRIMARY KEY,
        value       TEXT NOT NULL,
        updated_at  TEXT NOT NULL
      );
    `,
  },
  {
    version: 2,
    up: `
      CREATE TABLE skipped_moments (
        id          TEXT PRIMARY KEY,
        date_key    TEXT NOT NULL,
        context     TEXT NOT NULL,
        note        TEXT NOT NULL CHECK (length(trim(note)) > 0),
        created_at  TEXT NOT NULL
      );
      CREATE INDEX idx_skipped_moments_date ON skipped_moments(date_key);
    `,
  },
  {
    // Novas metas dos padrões prontos. Leituras já feitas e padrões personalizados não mudam.
    version: 3,
    up: `
      ALTER TABLE patterns ADD COLUMN postmeal_max_2h INTEGER;
      UPDATE patterns
         SET bedtime_min = 90, bedtime_max = 150, alert_hyper = 250,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = 'builtin-standard' AND is_builtin = 1;
      UPDATE patterns
         SET fasting_min = 66, fasting_max = 94, postmeal_max = 139, postmeal_max_2h = 119, alert_hyper = 250,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = 'builtin-gestational' AND is_builtin = 1;
    `,
  },
  {
    // Controle de fitas: caixas que entraram e fitas perdidas ou com erro.
    version: 4,
    up: `
      CREATE TABLE strip_entries (
        id          TEXT PRIMARY KEY,
        kind        TEXT NOT NULL CHECK (kind IN ('pack','lost','error')),
        quantity    INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 999),
        date_key    TEXT NOT NULL,
        created_at  TEXT NOT NULL
      );
      CREATE INDEX idx_strip_entries_date ON strip_entries(date_key);
    `,
  },
  {
    // Validade da caixa de fitas (opcional): último dia de uso, "YYYY-MM-DD".
    version: 5,
    up: 'ALTER TABLE strip_entries ADD COLUMN expires_on TEXT;',
  },
  {
    // Horário das fitas, "HH:mm" local. Nulo em registros antigos, que seguem a hora do cadastro.
    version: 6,
    up: 'ALTER TABLE strip_entries ADD COLUMN time TEXT;',
  },
  {
    // Hipos percebidas sem um valor medido. Separadas das leituras para não entrar em médias nem no % no alvo.
    version: 7,
    up: `
      CREATE TABLE hypo_episodes (
        id           TEXT PRIMARY KEY,
        occurred_at  TEXT NOT NULL,
        symptoms     TEXT NOT NULL DEFAULT '',
        needed_help  INTEGER NOT NULL DEFAULT 0 CHECK (needed_help IN (0,1)),
        meter_low    INTEGER NOT NULL DEFAULT 0 CHECK (meter_low IN (0,1)),
        note         TEXT,
        created_at   TEXT NOT NULL,
        updated_at   TEXT NOT NULL
      );
      CREATE INDEX idx_hypo_episodes_occurred_at ON hypo_episodes(occurred_at DESC);
    `,
  },
];

/** Aplica, em transação, as migrations com versão maior que `PRAGMA user_version`. */
export async function runMigrations(db: Database, migrations: Migration[] = MIGRATIONS): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  let version = row?.user_version ?? 0;

  for (const migration of [...migrations].sort((a, b) => a.version - b.version)) {
    if (migration.version <= version) continue;
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration.up);
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
    version = migration.version;
  }
  return version;
}
