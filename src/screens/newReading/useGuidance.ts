import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Keyboard, Linking } from 'react-native';

import { logError, logFailure } from '@/services/errorLog';
import { ensurePermission, openAppSettings } from '@/services/notifications';
import { EMERGENCY_PHONE } from '@/shared/constants/guidance';
import { syncReminders } from '@/shared/hooks/useReminderSync';
import { useToast } from '@/shared/hooks/useToast';
import type { GlucoseEvent } from '@/shared/utils/guidance';

import { loadGuidance, type GuidanceView } from './loadGuidance';

/** Fim do registro: fecha com o aviso de sucesso ou troca o conteúdo do sheet pela orientação. */
export function useGuidance() {
  const toast = useToast();
  const [view, setView] = useState<(GuidanceView & { savedMessage: string }) | undefined>();

  /** `event` ausente = nada mudou que peça orientação (ex.: só a nota foi editada). */
  const finish = async (savedMessage: string, event?: GlucoseEvent) => {
    const loaded = event && (await loadGuidance(event));
    if (loaded) {
      Keyboard.dismiss();
      return setView({ ...loaded, savedMessage });
    }
    toast.success(savedMessage);
    router.back();
  };

  const enableNotifications = async () => {
    try {
      // Bloqueada: só pelos ajustes do aparelho; ao voltar, useReminderSync agenda.
      if (view?.reminder === 'blocked') return await openAppSettings();
      const granted = await ensurePermission(true);
      setView((current) => current && { ...current, reminder: granted ? 'scheduled' : 'blocked' });
      if (granted) await syncReminders();
    } catch (error) {
      logError('reminders.permission', error);
    }
  };

  /** Abre o discador com o número; quem liga é a pessoa. */
  const callEmergency = () =>
    Linking.openURL(`tel:${EMERGENCY_PHONE}`).catch((error: unknown) => {
      logFailure('guidance.call')(error);
      Alert.alert(`Ligue para o ${EMERGENCY_PHONE}`, 'Não foi possível abrir o telefone neste aparelho. Use outro telefone ou peça ajuda a alguém por perto.');
    });

  return { view, finish, enableNotifications, callEmergency };
}
