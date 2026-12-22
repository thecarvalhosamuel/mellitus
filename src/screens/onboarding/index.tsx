import { ScreenContainer } from '@/components/layout/screenContainer';
import { useBackupRestore } from '@/shared/hooks/useBackupRestore';

import { DiabetesTypeStep } from './components/diabetesTypeStep';
import { MomentsStep } from './components/momentsStep';
import { NotificationsStep } from './components/notificationsStep';
import { OnboardingFooter } from './components/onboardingFooter';
import { OnboardingProgress } from './components/onboardingProgress';
import { TimesStep } from './components/timesStep';
import { WelcomeStep } from './components/welcomeStep';
import { ONBOARDING_STEPS, useOnboarding } from './useOnboarding';

/** Primeiro uso: nome → tipo de diabetes → momentos → horários → lembretes. */
export function OnboardingScreen() {
  const onboarding = useOnboarding();
  // Restaurar conclui o cadastro: o layout raiz troca para o app sozinho.
  const restore = useBackupRestore();
  const { current } = onboarding;

  return (
    // `key`: cada passo começa no topo da rolagem.
    <ScreenContainer key={current} variant="plain">
      <OnboardingProgress step={onboarding.step} total={ONBOARDING_STEPS.length} />
      {current === 'welcome' && (
        <WelcomeStep
          name={onboarding.name}
          onNameChange={onboarding.setName}
          maxLength={onboarding.nameMax}
          restoring={restore.restoring}
          onRestore={restore.pick}
        />
      )}
      {current === 'diabetes-type' && (
        <DiabetesTypeStep selected={onboarding.diabetesType} onSelect={onboarding.selectDiabetesType} />
      )}
      {current === 'moments' && <MomentsStep moments={onboarding.moments} onChange={onboarding.setMoments} />}
      {current === 'times' && (
        <TimesStep moments={onboarding.scheduledMoments} onTimeChange={onboarding.setMomentTime} />
      )}
      {current === 'notifications' && (
        <NotificationsStep
          status={onboarding.notifications}
          onAsk={onboarding.askNotifications}
          onOpenSettings={onboarding.openSettings}
        />
      )}
      <OnboardingFooter
        canGoBack={onboarding.step > 0}
        isLast={onboarding.isLast}
        canContinue={onboarding.canContinue}
        finishing={onboarding.finishing}
        onBack={onboarding.back}
        onNext={onboarding.next}
      />
    </ScreenContainer>
  );
}
