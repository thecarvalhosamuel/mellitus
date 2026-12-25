import type { ExportPeriod } from '@/shared/types/metrics';
import { type CalendarMonth, monthOfDateKey, shiftMonth } from '@/shared/utils/calendar';
import { getRangeExportPeriod } from '@/shared/utils/comparison';
import { addDays, startOfDay } from '@/shared/utils/date';
import { formatMonthYear } from '@/shared/utils/format';

/** Dias escolhidos para exportar, "YYYY-MM-DD", com o primeiro e o último incluídos. */
export type ExportDays = { from: string; to: string };

const pad = (n: number) => String(n).padStart(2, '0');
const firstDay = ({ year, month }: CalendarMonth) => `${year}-${pad(month)}-01`;

/** Período de um mês inteiro: "Outubro 2024" e "2024-10". */
export const monthPeriod = ({ year, month }: CalendarMonth): ExportPeriod => ({
  range: { kind: 'month', from: new Date(year, month - 1, 1), to: new Date(year, month, 1) },
  label: formatMonthYear(year, month),
  fileKey: `${year}-${pad(month)}`,
});

/** Primeiro e último dia do mês; no mês em andamento, até hoje. */
export function getMonthDays(month: CalendarMonth, todayKey: string): ExportDays {
  const last = addDays(firstDay(shiftMonth(month, 1)), -1);
  return { from: firstDay(month), to: last > todayKey ? todayKey : last };
}

/** Troca uma das datas; se elas se cruzarem, a outra acompanha. */
export function changeExportDay(days: ExportDays, edge: keyof ExportDays, dateKey: string): ExportDays {
  const next = { ...days, [edge]: dateKey };
  return next.from <= next.to ? next : { from: dateKey, to: dateKey };
}

/** Dia mais antigo do calendário: início do primeiro mês com registros ou do mês selecionado. */
export function getOldestExportDay(monthKeys: string[], selected: CalendarMonth): string {
  return monthKeys.map((key) => `${key}-01`).reduce((min, day) => (day < min ? day : min), firstDay(selected));
}

/** Período das datas escolhidas. Um mês completo (ou o atual até hoje) sai como mês, com o nome dele. */
export function getDaysExportPeriod({ from, to }: ExportDays, todayKey: string): ExportPeriod {
  const month = monthOfDateKey(from);
  const whole = getMonthDays(month, todayKey);
  if (from === whole.from && to === whole.to) return monthPeriod(month);
  return getRangeExportPeriod({ kind: 'rolling', from: startOfDay(from), to: startOfDay(addDays(to, 1)) });
}
