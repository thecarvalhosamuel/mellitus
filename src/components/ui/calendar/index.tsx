import { useState } from 'react';
import { Text, View } from 'react-native';

import { IconButton } from '@/components/ui/iconButton';
import { useTodayKey } from '@/shared/hooks/useTodayKey';
import { getMonthLimits, getMonthWeeks, monthOfDateKey, shiftMonth } from '@/shared/utils/calendar';
import { formatLongDate, formatMonthYear } from '@/shared/utils/format';

import { CalendarDay } from './components/calendarDay';

type CalendarProps = {
  /** Dia escolhido, "YYYY-MM-DD". */
  value: string;
  onChange: (dateKey: string) => void;
  /** Primeiro e último dia que podem ser escolhidos (inclusive). */
  minDate: string;
  maxDate: string;
};

const WEEKDAY_INITIALS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** Calendário mensal para escolher um dia. Abre no mês do dia escolhido. */
export function Calendar({ value, onChange, minDate, maxDate }: CalendarProps) {
  const [month, setMonth] = useState(() => monthOfDateKey(value));
  const limits = getMonthLimits(month, minDate, maxDate);
  const today = useTodayKey();

  return (
    <View className="gap-xs">
      <View className="flex-row items-center justify-between">
        <IconButton
          icon="chevron-left"
          accessibilityLabel="Mês anterior"
          onPress={() => setMonth((m) => shiftMonth(m, -1))}
          disabled={!limits.canGoBack}
        />
        <Text accessibilityLiveRegion="polite" className="font-bold text-body-lg text-text-strong">
          {formatMonthYear(month.year, month.month)}
        </Text>
        <IconButton
          icon="chevron-right"
          accessibilityLabel="Próximo mês"
          onPress={() => setMonth((m) => shiftMonth(m, 1))}
          disabled={!limits.canGoForward}
        />
      </View>
      <View className="flex-row" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {WEEKDAY_INITIALS.map((initial, index) => (
          <Text key={index} className="flex-1 text-center font-semibold text-label-md text-text-muted">
            {initial}
          </Text>
        ))}
      </View>
      <View>
        {getMonthWeeks(month).map((week, index) => (
          <View key={index} className="h-touch flex-row">
            {week.map((dateKey, weekday) =>
              dateKey ? (
                <CalendarDay
                  key={dateKey}
                  day={Number(dateKey.slice(-2))}
                  accessibilityLabel={formatLongDate(`${dateKey}T12:00:00`)}
                  selected={dateKey === value}
                  isToday={dateKey === today}
                  disabled={dateKey < minDate || dateKey > maxDate}
                  onPress={() => onChange(dateKey)}
                />
              ) : (
                <View key={weekday} className="flex-1" />
              ),
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
