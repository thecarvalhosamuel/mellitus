import { useState } from 'react';

import { SharingUnavailableError, sharePdfReport } from '@/services/export/pdf';
import { shareReadingsSpreadsheet, shareSummarySpreadsheet } from '@/services/export/xlsx';
import { toast } from '@/shared/hooks/useToast';
import { lightColors } from '@/shared/theme/colors';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { formatMonthYear } from '@/shared/utils/format';
import { buildReportHtml } from '@/shared/utils/report';
import { buildSummaryReportHtml } from '@/shared/utils/report/summary';
import { buildReadingRows, buildSkippedRows, buildSummaryRows } from '@/shared/utils/spreadsheet';
import { usePatternsStore } from '@/stores/patterns';
import { useReadingsStore } from '@/stores/readings';
import { useSettingsStore } from '@/stores/settings';
import { useSkipsStore } from '@/stores/skips';

// Geração e compartilhamento de laudo/planilha de qualquer período: usada pelo
// menu Exportar do Histórico e pelos lembretes de exportação.

export type MonthRef = { year: number; month: number };
export type SpreadsheetPeriod = { from: Date; to: Date; label: string; fileKey: string };
/** Completa: laudo/planilha detalhados. Resumida: um dia por linha e um momento por coluna, sem datas. */
export type ExportVersion = 'complete' | 'summary';

const pad = (n: number) => String(n).padStart(2, '0');
const monthBounds = ({ year, month }: MonthRef) => ({ from: new Date(year, month - 1, 1), to: new Date(year, month, 1) });

/** Dados já carregados pela tela, para não reconsultar o banco. */
export type LoadedPeriod = { readings: GlucoseReading[]; skips: SkippedMoment[] };

async function loadPeriod(range: { from: Date; to: Date }, loaded?: LoadedPeriod): Promise<LoadedPeriod> {
  if (loaded) return loaded;
  const [readings, skips] = await Promise.all([
    useReadingsStore.getState().listRange(range.from.toISOString(), range.to.toISOString()),
    useSkipsStore.getState().listRange(range.from, range.to),
  ]);
  return { readings, skips };
}

/** Laudo PDF do mês, com as leituras e as medições puladas (com nota). */
export async function shareMonthlyReport(
  ref: MonthRef,
  loaded?: LoadedPeriod,
  version: ExportVersion = 'complete',
): Promise<'shared' | 'empty'> {
  const range = monthBounds(ref);
  const { readings: list, skips } = await loadPeriod(range, loaded);
  const pattern = usePatternsStore.getState().active;
  if ((list.length === 0 && skips.length === 0) || !pattern) return 'empty';
  const patientName = useSettingsStore.getState().settings.profile?.name;
  const fileKey = `${ref.year}-${pad(ref.month)}`;
  if (version === 'summary') {
    // Papel é sempre claro, mesmo com o app no tema escuro.
    const html = buildSummaryReportHtml({ patientName, readings: list, skips, colors: lightColors });
    await sharePdfReport(html, `mellitus-resumo-${fileKey}.pdf`);
    return 'shared';
  }
  const html = buildReportHtml({
    patientName,
    periodLabel: formatMonthYear(ref.year, ref.month),
    range,
    generatedAt: new Date(),
    pattern,
    readings: list,
    skips,
    // Papel é sempre claro, mesmo com o app no tema escuro.
    colors: lightColors,
  });
  await sharePdfReport(html, `mellitus-laudo-${fileKey}.pdf`);
  return 'shared';
}

/** Planilha XLSX das leituras de um período; medições puladas vão numa segunda aba. */
export async function shareSpreadsheet(
  period: SpreadsheetPeriod,
  loaded?: LoadedPeriod,
  version: ExportVersion = 'complete',
): Promise<'shared' | 'empty'> {
  const { readings: list, skips } = await loadPeriod(period, loaded);
  if (list.length === 0 && skips.length === 0) return 'empty';
  if (version === 'summary') {
    const patientName = useSettingsStore.getState().settings.profile?.name;
    await shareSummarySpreadsheet(
      buildSummaryRows(list, skips, patientName),
      `Resumo ${period.label}`,
      `mellitus-resumo-${period.fileKey}.xlsx`,
    );
    return 'shared';
  }
  await shareReadingsSpreadsheet(
    buildReadingRows(list),
    `Leituras ${period.label}`,
    `mellitus-leituras-${period.fileKey}.xlsx`,
    buildSkippedRows(skips),
  );
  return 'shared';
}

export const monthSpreadsheetPeriod = (ref: MonthRef): SpreadsheetPeriod => ({
  ...monthBounds(ref),
  label: formatMonthYear(ref.year, ref.month),
  fileKey: `${ref.year}-${pad(ref.month)}`,
});

type ExportMessages = { empty: string; failed: string };

/** Roda uma exportação com mensagens calmas para período vazio e erros. */
export async function runExport(task: () => Promise<'shared' | 'empty'>, messages: ExportMessages): Promise<void> {
  try {
    if ((await task()) === 'empty') toast.error(messages.empty);
  } catch (error) {
    toast.error(error instanceof SharingUnavailableError ? 'Este aparelho não permite compartilhar arquivos.' : messages.failed);
  }
}

/** Estado "gerando…" para botões, em volta de `runExport`. */
export function useExportFlow() {
  const [exporting, setExporting] = useState(false);
  const run = async (task: () => Promise<'shared' | 'empty'>, messages: ExportMessages) => {
    setExporting(true);
    try {
      await runExport(task, messages);
    } finally {
      setExporting(false);
    }
  };
  return { exporting, run };
}
