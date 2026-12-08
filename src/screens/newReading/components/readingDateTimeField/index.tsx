import { Text, View } from 'react-native';

import { IconButton } from '@/components/ui/iconButton';
import { TimeField } from '@/components/ui/timeField';

type ReadingDateTimeFieldProps = {
  /** "Hoje, 25 de Novembro" / "Segunda-feira, 23 de Novembro". */
  dayLabel: string;
  canGoBack: boolean;
  canGoForward: boolean;
  onPreviousDay: () => void;
  onNextDay: () => void;
  /** "HH:mm" */
  time: string;
  onTimeChange: (time: string) => void;
  error?: string;
};

/** Quando a glicemia foi medida: dia (‹ ›) e horário. Começa em "agora". */
export function ReadingDateTimeField(props: ReadingDateTimeFieldProps) {
  return (
    <View className="gap-sm">
      <Text className="font-bold text-label-sm uppercase text-text-muted">Data e hora</Text>
      <View className="flex-row items-center gap-sm">
        <View className="flex-1 flex-row items-center rounded-input border border-control-border bg-control">
          <IconButton
            icon="chevron-left"
            accessibilityLabel="Dia anterior"
            onPress={props.onPreviousDay}
            disabled={!props.canGoBack}
          />
          <Text
            className="flex-1 text-center font-semibold text-label-lg text-text-strong"
            numberOfLines={1}
            adjustsFontSizeToFit
            accessibilityLiveRegion="polite">
            {props.dayLabel}
          </Text>
          <IconButton
            icon="chevron-right"
            accessibilityLabel="Dia seguinte"
            onPress={props.onNextDay}
            disabled={!props.canGoForward}
          />
        </View>
        <TimeField label="Horário da leitura" value={props.time} onChange={props.onTimeChange} compact />
      </View>
      {props.error && <Text className="font-medium text-body-sm text-status-danger-fg">{props.error}</Text>}
    </View>
  );
}
