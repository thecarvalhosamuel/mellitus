import { Text, View } from 'react-native';

import { MomentPicker } from '@/components/glucose/momentPicker';
import { MomentTimes } from '@/components/glucose/momentTimes';
import { SegmentedControl } from '@/components/ui/segmentedControl';
import { useTodayKey } from '@/shared/hooks/useTodayKey';
import type { FrequencySchedule } from '@/shared/types/schedule';
import { cyclePosition, setMomentTime, setMyRoutineMoments, withMomentTimes } from '@/shared/utils/frequency';

import { CustomFrequencyBuilder } from '../customFrequencyBuilder';

type FrequencyDetailsProps = {
  frequency: FrequencySchedule;
  onChange: (frequency: FrequencySchedule) => void;
  onCyclePositionChange: (position: number) => void;
};

// Onde o ciclo está hoje, por modo. `value` = posição de hoje no ciclo (0 = dia de medir / Dia A).
type StartOption = { value: number; label: string };
const START_OPTIONS: Partial<Record<FrequencySchedule['mode'], { title: string; options: StartOption[] }>> = {
  alternating: {
    title: 'Início da sequência',
    options: [
      { value: 0, label: 'Hoje é Dia A' },
      { value: 1, label: 'Hoje é Dia B' },
    ],
  },
  'every-other-day': {
    title: 'Próxima medição',
    options: [
      { value: 0, label: 'Hoje' },
      { value: 1, label: 'Amanhã' },
    ],
  },
  'every-72h': {
    title: 'Próxima medição',
    options: [
      { value: 0, label: 'Hoje' },
      { value: 2, label: 'Amanhã' },
      { value: 1, label: 'Depois de amanhã' },
    ],
  },
};

/** Detalhe da opção selecionada: horários, início do ciclo ou momentos personalizados. */
export function FrequencyDetails({ frequency, onChange, onCyclePositionChange }: FrequencyDetailsProps) {
  const todayKey = useTodayKey();
  const start = START_OPTIONS[frequency.mode];
  const setTime = (day: 'dayA' | 'dayB' | 'myRoutine') => (index: number, time: string) =>
    onChange(setMomentTime(frequency, day, index, time));

  const customMoments = withMomentTimes(frequency.customMoments ?? [], frequency.customTimes);
  const setCustomTime = (index: number, time: string) =>
    onChange({ ...frequency, customTimes: { ...frequency.customTimes, [customMoments[index].context]: time } });

  return (
    <View className="gap-md">
      {frequency.mode === 'my-routine' && (
        <>
          <MomentPicker
            moments={(frequency.myRoutine?.moments ?? []).map((m) => m.context)}
            onChange={(moments) => onChange(setMyRoutineMoments(frequency, moments))}
            minSelected={1}
          />
          <MomentTimes title="Minha Rotina" plan={frequency.myRoutine} onTimeChange={setTime('myRoutine')} />
        </>
      )}
      {(frequency.mode === '3x' || frequency.mode === 'alternating' || frequency.mode === 'every-other-day') && (
        <MomentTimes
          title={frequency.mode === 'alternating' ? 'Dia A (Intensivo)' : 'Dia de medir'}
          plan={frequency.dayA}
          onTimeChange={setTime('dayA')}
        />
      )}
      {(frequency.mode === '1x' || frequency.mode === 'alternating' || frequency.mode === 'every-72h') && (
        <MomentTimes
          title={frequency.mode === 'alternating' ? 'Dia B (Manutenção)' : 'Medição'}
          plan={frequency.dayB}
          onTimeChange={setTime('dayB')}
        />
      )}
      {frequency.mode === 'custom' && (
        <CustomFrequencyBuilder
          count={frequency.customCount}
          moments={frequency.customMoments ?? []}
          onCountChange={(customCount) =>
            onChange({
              ...frequency,
              customCount,
              customMoments: frequency.customMoments?.slice(0, customCount === 'free' ? undefined : customCount),
            })
          }
          onMomentsChange={(moments) => onChange({ ...frequency, customMoments: moments })}
        />
      )}
      {frequency.mode === 'custom' && customMoments.length > 0 && (
        <MomentTimes
          title="Personalizado"
          plan={{ label: 'Personalizado', moments: customMoments }}
          onTimeChange={setCustomTime}
        />
      )}
      {start && (
        <View className="gap-sm">
          <Text className="font-semibold text-label-md text-text-secondary">{start.title}</Text>
          <SegmentedControl
            accessibilityLabel={start.title}
            options={start.options}
            value={cyclePosition(frequency, todayKey)}
            onChange={onCyclePositionChange}
          />
        </View>
      )}
    </View>
  );
}
