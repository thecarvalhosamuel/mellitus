import type { FrequencySchedule } from '../schedule';

export type Appearance = 'system' | 'light' | 'dark';

export type DiabetesType = 'type-1' | 'type-2' | 'lada' | 'gestational' | 'other';

export type Sex = 'female' | 'male' | 'other';

/** Gestação: a DPP prevalece; sem ela, as semanas avançam a partir do dia em que foram informadas. */
export type Pregnancy = {
  /** Data prevista do parto, "YYYY-MM-DD". */
  dueDate?: string;
  weeks?: { count: number; informedOn: string };
};

/** Só o nome sempre existe (pode ser vazio); o resto é opcional. */
export type Profile = {
  name: string;
  /** Informado no cadastro inicial. */
  diabetesType?: DiabetesType;
  /** "YYYY-MM-DD" */
  birthDate?: string;
  sex?: Sex;
  /** Só com sexo feminino e diabetes gestacional. */
  pregnancy?: Pregnancy;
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
