import { useState } from 'react';
import { Keyboard, Text, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottomSheet';
import { Calendar } from '@/components/ui/calendar';
import { DateField } from '@/components/ui/dateField';
import { TimeField } from '@/components/ui/timeField';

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
  /** O que aconteceu nesse momento, para os rótulos. */
  subject?: 'leitura' | 'hipo';
};

/** Quando a glicemia foi medida: dia (abre o calendário) e horário. Começa em "agora". */
export function ReadingDateTimeField(props: ReadingDateTimeFieldProps) {
  const [open, setOpen] = useState(false);
  const subject = props.subject ?? 'leitura';

  const openCalendar = () => {
    Keyboard.dismiss();
    setOpen(true);
  };

  return (
    <View className="gap-sm">
      <Text className="font-bold text-label-sm uppercase text-text-muted">Data e hora</Text>
      <View className="flex-row items-center gap-sm">
        <View className="flex-1">
          <DateField label={`Data da ${subject}`} dayLabel={props.dayLabel} onPress={openCalendar} />
        </View>
        <TimeField label={`Horário da ${subject}`} value={props.time} onChange={props.onTimeChange} compact commitWhileTyping />
      </View>
      {props.error && (
        <Text accessibilityLiveRegion="polite" className="font-medium text-body-sm text-status-danger-fg">
          {props.error}
        </Text>
      )}
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={`Data da ${subject}`}>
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
