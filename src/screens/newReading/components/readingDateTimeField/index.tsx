import { useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottomSheet';
import { Calendar } from '@/components/ui/calendar';
import { Icon } from '@/components/ui/icon';
import { TimeField } from '@/components/ui/timeField';
import { useTheme } from '@/shared/hooks/useTheme';

type ReadingDateTimeFieldProps = {
  /** "YYYY-MM-DD" */
  dateKey: string;
  /** "Hoje, 25 de Novembro" / "Segunda-feira, 23 de Novembro". */
  dayLabel: string;
  /** Primeiro e último dia aceitos. */
  minDate: string;
  maxDate: string;
  onDateChange: (dateKey: string) => void;
  /** "HH:mm" */
  time: string;
  onTimeChange: (time: string) => void;
  error?: string;
};

/** Quando a glicemia foi medida: dia (abre o calendário) e horário. Começa em "agora". */
export function ReadingDateTimeField(props: ReadingDateTimeFieldProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  const openCalendar = () => {
    Keyboard.dismiss();
    setOpen(true);
  };

  return (
    <View className="gap-sm">
      <Text className="font-bold text-label-sm uppercase text-text-muted">Data e hora</Text>
      <View className="flex-row items-center gap-sm">
        <Pressable
          onPress={openCalendar}
          accessibilityRole="button"
          accessibilityLabel={`Data da leitura: ${props.dayLabel}`}
          accessibilityHint="Abre o calendário"
          className="min-h-control flex-1 flex-row items-center gap-sm rounded-input border-2 border-input-border bg-input px-3">
          <Icon name="calendar-today" size={20} color={colors.textMuted} />
          <Text
            className="flex-1 font-semibold text-label-lg text-text-strong"
            numberOfLines={1}
            adjustsFontSizeToFit>
            {props.dayLabel}
          </Text>
        </Pressable>
        <TimeField label="Horário da leitura" value={props.time} onChange={props.onTimeChange} compact commitWhileTyping />
      </View>
      {props.error && (
        <Text accessibilityLiveRegion="polite" className="font-medium text-body-sm text-status-danger-fg">
          {props.error}
        </Text>
      )}
      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Data da leitura">
        <Calendar
          value={props.dateKey}
          minDate={props.minDate}
          maxDate={props.maxDate}
          onChange={(dateKey) => {
            props.onDateChange(dateKey);
            setOpen(false);
          }}
        />
      </BottomSheet>
    </View>
  );
}
