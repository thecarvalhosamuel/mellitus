import type { FrequencySchedule } from '../schedule';

export type Appearance = 'system' | 'light' | 'dark';

export type DiabetesType = 'type-1' | 'type-2' | 'lada' | 'gestational' | 'other';

export type Profile = {
  name: string;
  /** Informado no cadastro inicial. */
  diabetesType?: DiabetesType;
};

export type ReminderSettings = {
  alarmsEnabled: boolean;
  snoozeMinutes: 10;
  postMealTimerHours: 1 | 2;
  adaptiveToCycle: boolean;
  restDay: {
    reduceAlerts: boolean;
    gentleFastingTime: string;
    encouragement: boolean;
    passiveSafetyAlertAt: string;
  };
};

export type ExportReminders = {
  weeklyXlsx: { enabled: boolean; weekday: number; time: string };
  monthlyPdf: { enabled: boolean };
};

export type BackupSettings = {
  /** Quando o último arquivo foi gerado (ISO 8601). */
  lastBackupAt?: string;
  monthlyReminder: boolean;
};

/** Conteúdo da tabela `settings` (DESIGN.md §13.3), por chave. */
export type SettingsMap = {
  profile: Profile;
  appearance: Appearance;
  frequency: FrequencySchedule;
  reminders: ReminderSettings;
  exportReminders: ExportReminders;
  /** Ausente em quem instalou antes do backup existir. */
  backup: BackupSettings;
  /** Bloqueio por biometria ou senha do aparelho. É deste aparelho: não vem do backup. */
  appLock: { enabled: boolean };
  onboarding: { completedAt?: string };
  /** Aviso de atualização pulado: dia ("YYYY-MM-DD") e versão. O aviso volta em outro dia. */
  updates: { skippedOn?: string; skippedVersion?: string };
};

export type SettingsKey = keyof SettingsMap;
