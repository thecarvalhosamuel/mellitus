import { View } from 'react-native';

import { MomentTimes } from '@/components/glucose/momentTimes';
import type { ScheduledMoment } from '@/shared/types/schedule';

import { StepIntro } from '../stepIntro';

type TimesStepProps = { moments: ScheduledMoment[]; onTimeChange: (index: number, time: string) => void };

/** Horário de cada momento escolhido, com o padrão preenchido. */
export function TimesStep({ moments, onTimeChange }: TimesStepProps) {
  return (
    <View className="gap-md">
      <StepIntro
        title="Em quais horários?"
        description="Preenchemos horários comuns. Toque em um deles para mudar. Os lembretes seguem essa rotina."
      />
      <MomentTimes title="Minha Rotina" plan={{ label: 'Minha Rotina', moments }} onTimeChange={onTimeChange} />
    </View>
  );
}
