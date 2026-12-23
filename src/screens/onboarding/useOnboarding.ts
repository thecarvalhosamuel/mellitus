import { useState } from 'react';

import { logError, logFailure } from '@/services/errorLog';
import { DEFAULT_SETTINGS } from '@/shared/constants/defaultSettings';
import { DIABETES_TYPES } from '@/shared/constants/diabetesTypes';
import { useNotificationPermission } from '@/shared/hooks/useNotificationPermission';
import { useProfileDetails } from '@/shared/hooks/useProfileDetails';
import { syncReminders } from '@/shared/hooks/useReminderSync';
import { useToast } from '@/shared/hooks/useToast';
import type { MealContext } from '@/shared/types/reading';
import type { MomentTimeMap } from '@/shared/types/schedule';
import type { DiabetesType } from '@/shared/types/settings';
import { toDateKey } from '@/shared/utils/date';
import { applyOnboardingRoutine, withMomentTimes } from '@/shared/utils/frequency';
import { usePatternsStore } from '@/stores/patterns';
import { useSettingsStore } from '@/stores/settings';

export type OnboardingStep = 'welcome' | 'about' | 'diabetes-type' | 'pregnancy' | 'moments' | 'times' | 'notifications';

/** A gestação vem depois das respostas que a habilitam: entrar ou sair da lista não muda o passo atual. */
const getSteps = (pregnancy: boolean): OnboardingStep[] => [
  'welcome',
  'about',
  'diabetes-type',
  ...(pregnancy ? (['pregnancy'] as const) : []),
  'moments',
  'times',
  'notifications',
];

const NAME_MAX = 40;

/**
 * Primeiro uso (ROADMAP §3.1): nome, dados pessoais, tipo de diabetes, gestação,
 * momentos, horários e lembretes. O tipo define o padrão de metas. Ao concluir, grava
 * `onboarding.completedAt` e o layout raiz libera o app.
 */
export function useOnboarding() {
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [savedProfile] = useState(() => useSettingsStore.getState().settings.profile);
  const [name, setName] = useState(savedProfile?.name ?? '');
  const [diabetesType, setDiabetesType] = useState<DiabetesType>();
  const details = useProfileDetails(savedProfile, diabetesType);
  const [moments, setMoments] = useState<MealContext[]>([]);
  const [times, setTimes] = useState<MomentTimeMap>({});
  const permission = useNotificationPermission();
  const [asked, setAsked] = useState(false);
  const [finishing, setFinishing] = useState(false);

  // Já permitido (ex.: depois de apagar os dados) → "permitidos"; negado ou bloqueado → caminho pelos ajustes.
  const notifications: 'unknown' | 'granted' | 'denied' =
    permission.status === 'granted' ? 'granted' : asked || permission.status === 'blocked' ? 'denied' : 'unknown';

  const steps = getSteps(details.showPregnancy);
  const current = steps[step];
  const isLast = step === steps.length - 1;
  const scheduledMoments = withMomentTimes(moments, times);
  const blocked: Partial<Record<OnboardingStep, boolean>> = {
    about: !details.birthDateValid,
    'diabetes-type': diabetesType === undefined,
    pregnancy: !details.pregnancyValid,
    moments: moments.length === 0,
  };

  // Trocar o tipo refaz as sugestões; tocar de novo no mesmo mantém as escolhas.
  const selectDiabetesType = (type: DiabetesType) => {
    if (type === diabetesType) return;
    setDiabetesType(type);
    setMoments(DIABETES_TYPES[type].suggestedMoments);
  };

  const setMomentTime = (index: number, time: string) => {
    setTimes((t) => ({ ...t, [moments[index]]: time }));
  };

  const askNotifications = async () => {
    setAsked(true);
    await permission.request();
  };

  const finish = async () => {
    if (finishing || !diabetesType) return;
    setFinishing(true);
    try {
      const settings = useSettingsStore.getState();
      const { patternId } = DIABETES_TYPES[diabetesType];
      const frequency = settings.settings.frequency ?? {
        ...DEFAULT_SETTINGS.frequency,
        cycleStart: toDateKey(new Date()),
      };
      await settings.update('profile', details.applyTo({ name: name.trim(), diabetesType }));
      await settings.update('frequency', applyOnboardingRoutine(frequency, moments, times));
      if (patternId !== usePatternsStore.getState().active?.id) {
        await usePatternsStore.getState().activate(patternId);
      }
      await syncReminders().catch(logFailure('reminders.sync'));
      // Por último: libera as abas (Stack.Protected no layout raiz).
      await settings.update('onboarding', { completedAt: new Date().toISOString() });
    } catch (error) {
      logError('onboarding.finish', error);
      toast.error('Não foi possível salvar. Tente de novo.');
      setFinishing(false);
    }
  };

  return {
    step,
    totalSteps: steps.length,
    current,
    isLast,
    next: () => (isLast ? void finish() : setStep(step + 1)),
    back: () => setStep(Math.max(0, step - 1)),
    name,
    setName: (value: string) => setName(value.slice(0, NAME_MAX)),
    nameMax: NAME_MAX,
    details,
    diabetesType,
    selectDiabetesType,
    moments,
    setMoments,
    scheduledMoments,
    setMomentTime,
    canContinue: !blocked[current],
    notifications,
    askNotifications,
    openSettings: () => void permission.openSettings().catch(() => undefined),
    finishing,
  };
}
