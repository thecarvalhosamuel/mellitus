import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { DateField } from '@/components/ui/dateField';
import { SegmentedControl } from '@/components/ui/segmentedControl';
import type { ExportDays } from '@/shared/utils/exportPeriod';
import { formatDateKey } from '@/shared/utils/format';

export type ExportPeriodFieldProps = {
  mode: 'month' | 'custom';
  onChangeMode: (mode: 'month' | 'custom') => void;
  /** Mês selecionado no histórico. */
  monthLabel: string;
  days: ExportDays;
  minDate: string;
  maxDate: string;
  /** Data aberta no calendário, que ocupa o lugar do menu. */
  editing: keyof ExportDays | null;
  onEdit: (edge: keyof ExportDays | null) => void;
  onChangeDay: (edge: keyof ExportDays, dateKey: string) => void;
};

const EDGES = [
  { edge: 'from', title: 'De', label: 'Data inicial' },
  { edge: 'to', title: 'Até', label: 'Data final' },
] as const;

/** Período do arquivo: o mês do histórico, já marcado, ou duas datas escolhidas no calendário. */
export function ExportPeriodField({
  mode,
  onChangeMode,
  monthLabel,
  days,
  minDate,
  maxDate,
  editing,
  onEdit,
  onChangeDay,
}: ExportPeriodFieldProps) {
  if (editing) {
    return (
      <View className="gap-sm">
        <Text className="font-bold text-label-sm uppercase text-text-muted">
          {EDGES.find(({ edge }) => edge === editing)?.label}
        </Text>
        <Calendar
          value={days[editing]}
          minDate={minDate}
          maxDate={maxDate}
          onChange={(dateKey) => onChangeDay(editing, dateKey)}
        />
        <Button label="Voltar" variant="ghost" onPress={() => onEdit(null)} fullWidth />
      </View>
    );
  }

  return (
    <View className="gap-sm">
      <Text className="font-bold text-label-sm uppercase text-text-muted">Qual período?</Text>
      <SegmentedControl
        accessibilityLabel="Período da exportação"
        options={[
          { value: 'month', label: monthLabel },
          { value: 'custom', label: 'Escolher datas' },
        ]}
        value={mode}
        onChange={onChangeMode}
      />
      {mode === 'custom' && (
        <View className="flex-row gap-sm">
          {EDGES.map(({ edge, title, label }) => (
            <View key={edge} className="flex-1 gap-xs">
              <Text className="font-semibold text-label-md text-text-secondary">{title}</Text>
              <DateField label={label} dayLabel={formatDateKey(days[edge])} onPress={() => onEdit(edge)} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
