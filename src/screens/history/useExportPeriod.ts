import { useState } from 'react';

import { useTodayKey } from '@/shared/hooks/useTodayKey';
import {
  changeExportDay,
  type ExportDays,
  getDaysExportPeriod,
  getMonthDays,
  getOldestExportDay,
  monthPeriod,
} from '@/shared/utils/exportPeriod';
import { useHistoryStore } from '@/stores/history';

export type ExportPeriodMode = 'month' | 'custom';

/** Período do menu Exportar: o mês do histórico ou datas escolhidas, inclusive mais antigas. */
export function useExportPeriod() {
  const month = useHistoryStore((s) => s.month);
  const months = useHistoryStore((s) => s.months);
  const today = useTodayKey();
  const [mode, setMode] = useState<ExportPeriodMode>('month');
  /** `null`: ainda nas datas do mês selecionado. */
  const [chosen, setChosen] = useState<ExportDays | null>(null);
  /** Data sendo escolhida no calendário. */
  const [editing, setEditing] = useState<keyof ExportDays | null>(null);

  const days = chosen ?? getMonthDays(month, today);

  return {
    period: mode === 'month' ? monthPeriod(month) : getDaysExportPeriod(days, today),
    field: {
      mode,
      onChangeMode: setMode,
      monthLabel: monthPeriod(month).label,
      days,
      minDate: getOldestExportDay(months.map((m) => m.month), month),
      maxDate: today,
      editing,
      onEdit: setEditing,
      onChangeDay: (edge: keyof ExportDays, dateKey: string) => {
        setChosen(changeExportDay(days, edge, dateKey));
        setEditing(null);
      },
    },
    /** Volta ao mês selecionado no histórico. */
    reset: () => {
      setMode('month');
      setChosen(null);
      setEditing(null);
    },
  };
}
