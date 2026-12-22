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

/** Conteúdo da tabela `settings` (DESIGN.md §13.3), por chave. */
export type SettingsMap = {
  profile: Profile;
  appearance: Appearance;
  frequency: FrequencySchedule;
  reminders: ReminderSettings;
  exportReminders: ExportReminders;
  onboarding: { completedAt?: string };
  /** Aviso de atualização pulado: dia ("YYYY-MM-DD") e versão. O aviso volta em outro dia. */
  updates: { skippedOn?: string; skippedVersion?: string };
};

export type SettingsKey = keyof SettingsMap;
