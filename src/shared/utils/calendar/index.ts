import { addDays, daysBetween } from '@/shared/utils/date';

/** Mês de calendário (month = 1–12). */
export type CalendarMonth = { year: number; month: number };

const WEEKS_SHOWN = 6;
const pad = (n: number) => String(n).padStart(2, '0');

const firstDayKey = ({ year, month }: CalendarMonth) => `${year}-${pad(month)}-01`;

/** "2026-11-25" → { year: 2026, month: 11 }. */
export function monthOfDateKey(dateKey: string): CalendarMonth {
  const [year, month] = dateKey.split('-').map(Number);
  return { year, month };
}

export function shiftMonth({ year, month }: CalendarMonth, delta: number): CalendarMonth {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/**
 * Semanas (domingo a sábado) do mês como "YYYY-MM-DD"; `null` fora do mês.
 * Sempre 6 semanas, para a altura do calendário não mudar entre os meses.
 */
export function getMonthWeeks(month: CalendarMonth): (string | null)[][] {
  const first = firstDayKey(month);
  const offset = new Date(month.year, month.month - 1, 1).getDay();
  const total = daysBetween(first, firstDayKey(shiftMonth(month, 1)));
  return Array.from({ length: WEEKS_SHOWN }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const day = week * 7 + weekday - offset;
      return day >= 0 && day < total ? addDays(first, day) : null;
    }),
  );
}

/** Se dá para ir ao mês anterior/seguinte sem sair de [minKey, maxKey]. */
export function getMonthLimits(month: CalendarMonth, minKey: string, maxKey: string) {
  const first = firstDayKey(month);
  return {
    canGoBack: minKey < first,
    canGoForward: maxKey >= firstDayKey(shiftMonth(month, 1)),
  };
}
