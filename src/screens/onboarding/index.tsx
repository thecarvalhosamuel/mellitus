import { ScreenContainer } from '@/components/layout/screenContainer';
import { useBackupRestore } from '@/shared/hooks/useBackupRestore';

import { AboutStep } from './components/aboutStep';
import { DiabetesTypeStep } from './components/diabetesTypeStep';
import { MomentsStep } from './components/momentsStep';
import { NotificationsStep } from './components/notificationsStep';
import { OnboardingFooter } from './components/onboardingFooter';
import { OnboardingProgress } from './components/onboardingProgress';
import { PregnancyStep } from './components/pregnancyStep';
import { TimesStep } from './components/timesStep';
import { WelcomeStep } from './components/welcomeStep';
import { useOnboarding } from './useOnboarding';

/** Primeiro uso: nome → sobre você → tipo de diabetes → gestação (se for o caso) → momentos → horários → lembretes. */
export function OnboardingScreen() {
  const onboarding = useOnboarding();
  // Restaurar conclui o cadastro: o layout raiz troca para o app sozinho.
  const restore = useBackupRestore();
  const { current, details } = onboarding;

  return (
    // `key`: cada passo começa no topo da rolagem.
    <ScreenContainer key={current} variant="plain">
      <OnboardingProgress step={onboarding.step} total={onboarding.totalSteps} />
      {current === 'welcome' && (
        <WelcomeStep
          name={onboarding.name}
          onNameChange={onboarding.setName}
          maxLength={onboarding.nameMax}
          restoring={restore.restoring}
          onRestore={restore.pick}
        />
      )}
      {current === 'about' && <AboutStep draft={details.draft} errors={details.errors} onChange={details.change} />}
      {current === 'diabetes-type' && (
        <DiabetesTypeStep selected={onboarding.diabetesType} onSelect={onboarding.selectDiabetesType} />
      )}
      {current === 'pregnancy' && (
        <PregnancyStep
          draft={details.draft}
          errors={details.errors}
          summary={details.pregnancySummary}
          onChange={details.change}
        />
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
