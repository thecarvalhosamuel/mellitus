import { Alert } from 'react-native';

import { logFailure } from '@/services/errorLog';
import { ensurePermission, getNotificationPermission, openAppSettings } from '@/services/notifications';
import { syncReminders } from '@/shared/hooks/useReminderSync';
import type { GlucoseReading } from '@/shared/types/reading';
import { buildRetestNotice, buildRetestReminders } from '@/shared/utils/retest';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';

async function enableNotifications(blocked: boolean): Promise<void> {
  // Bloqueada: só pelos ajustes do aparelho; ao voltar, useReminderSync agenda.
  if (blocked) return openAppSettings();
  if (await ensurePermission(true)) await syncReminders();
}

/**
 * Mensagem depois de salvar uma hipo ou hiper: quando medir de novo e se o app vai
 * avisar. O agendamento é feito por useReminderSync, a partir da leitura mais recente.
 */
export async function showRetestNotice(saved: GlucoseReading): Promise<void> {
  // Leitura antiga registrada agora: já existe uma medição mais nova.
  if (useReadingsStore.getState().recent[0]?.id !== saved.id) return;
  const notice = buildRetestNotice(buildRetestReminders(saved, new Date()));
  if (!notice) return;

  if (!useSettingsStore.getState().settings.reminders?.alarmsEnabled) {
    Alert.alert(notice.title, `${notice.message}\n\nOs lembretes estão desligados em Ajustes, então o app não vai avisar.`);
    return;
  }
  const permission = await getNotificationPermission().catch(() => null);
  if (permission === 'granted') {
    Alert.alert(notice.title, `${notice.message}\n\nVamos enviar uma notificação para lembrar você.`, [{ text: 'Entendi' }]);
    return;
  }
  Alert.alert(notice.title, `${notice.message}\n\nLigue as notificações para receber o lembrete.`, [
    { text: 'Agora não', style: 'cancel' },
    {
      text: 'Ligar notificações',
      onPress: () => void enableNotifications(permission === 'blocked').catch(logFailure('reminders.permission')),
    },
  ]);
}
