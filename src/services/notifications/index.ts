import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import type { ExportReminderKind, ExportReminderPlanItem } from '@/shared/utils/exportReminders';
import type { StripExpiryReminder } from '@/shared/types/strips';
import type { ReminderPlanItem } from '@/shared/utils/reminders';
import type { RetestReminder } from '@/shared/utils/retest';

// Notificações locais (sem push nem servidor). Este módulo só fala com o sistema;
// o que agendar vem de buildReminderPlan.

const CATEGORY = 'reading-reminder';
const CHANNELS = { reminders: 'reminders', safety: 'safety', hypo: 'hypo-alerts', reports: 'reports' } as const;
const EXPORT_IDS: ExportReminderKind[] = ['export-weekly', 'export-monthly', 'backup-monthly'];
const PLAN_PREFIXES = ['moment-', 'gentle-', 'safety-'];
const STRIP_EXPIRY_KIND = 'strip-expiry';
const POST_MEAL_ID = 'post-meal-timer';
const RETEST_PREFIX = 'retest-';

export const ACTION_SNOOZE = 'snooze';
export const ACTION_REGISTER = 'register';

let configured = false;

/** Handler de exibição, canais do Android e ações "Adiar 10 min" / "Registrar". */
export async function configureNotifications(): Promise<void> {
  if (configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNELS.reminders, {
      name: 'Lembretes de medição',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
    });
    await Notifications.setNotificationChannelAsync(CHANNELS.reports, {
      name: 'Lembretes de relatório',
      importance: AndroidImportance.DEFAULT,
    });
    await Notifications.setNotificationChannelAsync(CHANNELS.safety, {
      name: 'Avisos de segurança',
      importance: AndroidImportance.HIGH,
    });
    // Nova medição após hipo: prioridade máxima e passando pelo Não Perturbe
    // quando o sistema permitir. O texto depende de validação clínica.
    await Notifications.setNotificationChannelAsync(CHANNELS.hypo, {
      name: 'Alarme de hipoglicemia',
      importance: AndroidImportance.MAX,
      bypassDnd: true,
    });
  }
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: ACTION_SNOOZE, buttonTitle: 'Adiar 10 min', options: { opensAppToForeground: false } },
    { identifier: ACTION_REGISTER, buttonTitle: 'Registrar', options: { opensAppToForeground: true } },
  ]);
}

/** `blocked`: o sistema não deixa mais perguntar; só pelos ajustes do aparelho. */
export type NotificationPermission = 'granted' | 'undetermined' | 'blocked';

export async function getNotificationPermission(): Promise<NotificationPermission> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return 'granted';
  return current.canAskAgain ? 'undetermined' : 'blocked';
}

/** Abre a tela do app nos ajustes do aparelho (para ligar as notificações). */
export function openAppSettings(): Promise<void> {
  return Linking.openSettings();
}

/** Permissão já concedida? Com `ask`, pede ao usuário se ainda não decidiu. */
export async function ensurePermission(ask: boolean): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!ask || !current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Substitui os lembretes da rotina pelos do plano (timers e outros avisos ficam). */
export async function replaceReminderPlan(plan: ReminderPlanItem[]): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => PLAN_PREFIXES.some((prefix) => n.identifier.startsWith(prefix)))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  for (const item of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: item.id,
      content: {
        title: item.title,
        body: item.body,
        categoryIdentifier: CATEGORY,
        data: { kind: item.kind, context: item.context },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: item.date,
        channelId: item.kind === 'safety' ? CHANNELS.safety : CHANNELS.reminders,
      },
    });
  }
}

/** Timer pós-refeição: lembra da medição 1h ou 2h depois (substitui o anterior). */
export async function schedulePostMealTimer(hours: 1 | 2): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(POST_MEAL_ID);
  await Notifications.scheduleNotificationAsync({
    identifier: POST_MEAL_ID,
    content: {
      title: `Medição de ${hours}h pós-refeição`,
      body: 'Chegou a hora da medição depois da refeição.',
      categoryIdentifier: CATEGORY,
      data: { kind: 'post-meal' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: hours * 3600,
      channelId: CHANNELS.reminders,
    },
  });
}

const retestChannel = (kind: unknown) => (kind === 'hypo' ? CHANNELS.hypo : CHANNELS.safety);
const retestSnoozeId = (readingId: string) => `${RETEST_PREFIX}${readingId}-snoozed`;

/**
 * Substitui os lembretes de nova medição. `pendingReadingId` é a leitura que ainda
 * pede nova medição: o aviso dela que foi adiado continua valendo.
 */
export async function replaceRetestReminders(plan: RetestReminder[], pendingReadingId?: string): Promise<void> {
  const keep = pendingReadingId && retestSnoozeId(pendingReadingId);
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(RETEST_PREFIX) && n.identifier !== keep)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  for (const { id, kind, readingId, title, body, date } of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: {
        title,
        body,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.MAX,
        categoryIdentifier: CATEGORY,
        data: { kind: 'retest', retestKind: kind, readingId },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: retestChannel(kind) },
    });
  }
}

/** Reagenda a mesma notificação daqui a `minutes`. */
export async function snoozeNotification(content: Notifications.NotificationContent, minutes: number): Promise<void> {
  // Adiado com o id da leitura, para ser cancelado quando houver nova medição.
  const isRetest = content.data?.kind === 'retest';
  await Notifications.scheduleNotificationAsync({
    ...(isRetest && { identifier: retestSnoozeId(String(content.data?.readingId)) }),
    content: {
      ...(isRetest && { sound: true, priority: Notifications.AndroidNotificationPriority.MAX }),
      title: content.title ?? 'Lembrete de medição',
      body: content.body ?? '',
      categoryIdentifier: CATEGORY,
      data: content.data,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: minutes * 60,
      channelId: isRetest ? retestChannel(content.data?.retestKind) : CHANNELS.reminders,
    },
  });
}

/** Cancela tudo o que está agendado e limpa as notificações já exibidas. */
export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

/** Substitui os lembretes de exportação e de backup (repetidos: semanal e mensal). */
export async function replaceExportReminders(plan: ExportReminderPlanItem[]): Promise<void> {
  await Promise.all(EXPORT_IDS.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  for (const item of plan) {
    const { repeat } = item;
    await Notifications.scheduleNotificationAsync({
      identifier: item.id,
      content: { title: item.title, body: item.body, data: { kind: item.id } },
      trigger:
        repeat.every === 'week'
          ? {
              type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
              // expo-notifications conta de 1 (domingo) a 7 (sábado).
              weekday: repeat.weekday + 1,
              hour: repeat.hour,
              minute: repeat.minute,
              channelId: CHANNELS.reports,
            }
          : {
              type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
              day: repeat.day,
              hour: repeat.hour,
              minute: repeat.minute,
              channelId: CHANNELS.reports,
            },
    });
  }
}

/** Substitui os lembretes de validade das fitas. */
export async function replaceStripExpiryReminders(plan: StripExpiryReminder[]): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(STRIP_EXPIRY_KIND))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  for (const { id, title, body, date } of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title, body, data: { kind: STRIP_EXPIRY_KIND } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNELS.reminders },
    });
  }
}

export type ReminderResponse = { id: string } & (
  | { action: 'snooze' | 'register'; content: Notifications.NotificationContent }
  | { action: 'export'; kind: ExportReminderKind }
  | { action: 'strips' }
);

function toResponse(event: Notifications.NotificationResponse): ReminderResponse {
  const { request, date } = event.notification;
  // Mesma entrega + mesmo botão: serve para não tratar o toque duas vezes.
  const id = `${request.identifier}@${date}:${event.actionIdentifier}`;
  const kind = request.content.data?.kind;
  if (kind === STRIP_EXPIRY_KIND) return { id, action: 'strips' };
  const exportKind = EXPORT_IDS.find((known) => known === kind);
  if (exportKind) return { id, action: 'export', kind: exportKind };
  return { id, action: event.actionIdentifier === ACTION_SNOOZE ? 'snooze' : 'register', content: request.content };
}

/** Toque na notificação ou num botão dela (com o app aberto ou em segundo plano). */
export function onReminderResponse(listener: (response: ReminderResponse) => void) {
  const subscription = Notifications.addNotificationResponseReceivedListener((event) => listener(toResponse(event)));
  return () => subscription.remove();
}

/**
 * Toque que abriu o app do zero (o listener ainda não existia). Limpa em
 * seguida para não repetir a ação na próxima abertura.
 */
export async function takeLaunchResponse(): Promise<ReminderResponse | null> {
  const event = await Notifications.getLastNotificationResponseAsync();
  if (!event) return null;
  await Notifications.clearLastNotificationResponseAsync();
  return toResponse(event);
}
