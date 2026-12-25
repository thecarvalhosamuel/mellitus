import { FREQUENCY_LABELS } from '@/shared/constants/frequency';
import type { ClinicalPattern } from '@/shared/types/pattern';
import type { FrequencySchedule } from '@/shared/types/schedule';
import type { ExportReminders, Profile, ReminderSettings, SettingsMap } from '@/shared/types/settings';
import { formatTargetRange } from '@/shared/utils/format';
import { cyclePeriod, cyclePosition } from '@/shared/utils/frequency';
import { getProfilePregnancy } from '@/shared/utils/pregnancy';
import { formatStripCount } from '@/shared/utils/strips';

// Valor atual de cada linha de Ajustes (DESIGN.md §5.5).

const SEPARATOR = ' • ';

export function describeProfile(profile: Profile | undefined, todayKey: string): string {
  const pregnancy = getProfilePregnancy(profile, todayKey);
  return pregnancy ? `Gestação: ${pregnancy.age}` : 'Nome e dados pessoais';
}

export function describePattern(pattern: ClinicalPattern | null): string {
  if (!pattern) return 'Escolha seu padrão';
  const fasting = formatTargetRange(pattern.fasting);
  return [pattern.name, fasting && `Jejum ${fasting}`].filter(Boolean).join(SEPARATOR);
}

/** "Ciclo Alternado • Hoje é Dia A" / "Espaçado (72h) • Próxima medição em 2 dias" */
export function describeFrequency(frequency: FrequencySchedule | undefined, todayKey: string): string {
  if (!frequency) return 'Escolha quando medir';
  const label = FREQUENCY_LABELS[frequency.mode];
  const period = cyclePeriod(frequency.mode);
  if (period === null) return label;

  const position = cyclePosition(frequency, todayKey);
  if (frequency.mode === 'alternating') return `${label}${SEPARATOR}Hoje é Dia ${position === 0 ? 'A' : 'B'}`;
  const daysLeft = position === 0 ? 0 : period - position;
  const when = daysLeft === 0 ? 'hoje' : daysLeft === 1 ? 'amanhã' : `em ${daysLeft} dias`;
  return `${label}${SEPARATOR}Próxima medição ${when}`;
}

/** `null` = nenhuma caixa cadastrada. */
export function describeStrips(balance: number | null): string {
  if (balance === null) return 'Cadastre para acompanhar o saldo';
  return `${formatStripCount(balance)} ${balance === 1 ? 'restante' : 'restantes'}`;
}

/** "Medições, planilha semanal e laudo mensal" */
export function describeReminders(reminders?: ReminderSettings, exports?: ExportReminders): string {
  const active = [
    reminders?.alarmsEnabled && 'medições',
    exports?.weeklyXlsx.enabled && 'planilha semanal',
    exports?.monthlyPdf.enabled && 'laudo mensal',
  ].filter((item): item is string => Boolean(item));
  if (active.length === 0) return 'Desligados';
  const text = active.length === 1 ? active[0] : `${active.slice(0, -1).join(', ')} e ${active[active.length - 1]}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Algum lembrete ligado depende da permissão de notificações. */
export function wantsNotifications({
  reminders,
  exportReminders,
  backup,
}: Partial<Pick<SettingsMap, 'reminders' | 'exportReminders' | 'backup'>>): boolean {
  return Boolean(
    reminders?.alarmsEnabled ||
      exportReminders?.weeklyXlsx.enabled ||
      exportReminders?.monthlyPdf.enabled ||
      backup?.monthlyReminder,
  );
}
