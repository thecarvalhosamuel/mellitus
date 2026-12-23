import { useState } from 'react';

import { logError } from '@/services/errorLog';
import { SharingUnavailableError, sharePdfReport } from '@/services/export/pdf';
import { shareReadingsSpreadsheet, shareSummarySpreadsheet } from '@/services/export/xlsx';
import { toast } from '@/shared/hooks/useToast';
import { lightColors } from '@/shared/theme/colors';
import type { ExportPeriod, MetricsRange } from '@/shared/types/metrics';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { formatMonthYear } from '@/shared/utils/format';
import { buildMetrics } from '@/shared/utils/metrics';
import { buildReportHtml } from '@/shared/utils/report';
import { buildSummaryReportHtml } from '@/shared/utils/report/summary';
import { buildEpisodeRows, buildReadingRows, buildSkippedRows, buildSummaryRows } from '@/shared/utils/spreadsheet';
import { buildMetricsRows } from '@/shared/utils/spreadsheet/metrics';
import { useMetricsStore } from '@/stores/metrics';
import { usePatternsStore } from '@/stores/patterns';
import { useSettingsStore } from '@/stores/settings';

// Geração e compartilhamento de laudo/planilha de qualquer período: usada pelo
// menu Exportar do Histórico, pela tab Métricas e pelos lembretes de exportação.

export type MonthRef = { year: number; month: number };
/** Completa: laudo/planilha detalhados. Resumida: um dia por linha e um momento por coluna, sem datas. */
export type ExportVersion = 'complete' | 'summary';

const pad = (n: number) => String(n).padStart(2, '0');

/** Dados já carregados pela tela, para não reconsultar o banco. */
export type LoadedPeriod = { readings: GlucoseReading[]; skips: SkippedMoment[]; episodes: HypoEpisode[] };

const loadPeriod = (range: MetricsRange, loaded?: LoadedPeriod) => useMetricsStore.getState().fetchRange(range, loaded);

const patientName = () => useSettingsStore.getState().settings.profile?.name;

/** Laudo PDF de um período. O completo traz as métricas da tab, as leituras e as puladas (com nota). */
export async function sharePeriodReport(
  { range, label, fileKey }: ExportPeriod,
  loaded?: LoadedPeriod,
  version: ExportVersion = 'complete',
): Promise<'shared' | 'empty'> {
  const input = await loadPeriod(range, loaded);
  const { readings, skips, episodes } = input;
  const pattern = usePatternsStore.getState().active;
  if (readings.length + skips.length + episodes.length === 0 || !pattern) return 'empty';
  // Papel é sempre claro, mesmo com o app no tema escuro.
  const colors = lightColors;
  if (version === 'summary') {
    const html = buildSummaryReportHtml({ patientName: patientName(), readings, skips, episodes, colors });
    await sharePdfReport(html, `mellitus-resumo-${fileKey}.pdf`);
    return 'shared';
  }
  const html = buildReportHtml({
    profile: useSettingsStore.getState().settings.profile,
    periodLabel: label,
    range,
    generatedAt: input.now,
    pattern,
    readings,
    metrics: buildMetrics(input),
    skips,
    colors,
  });
  await sharePdfReport(html, `mellitus-laudo-${fileKey}.pdf`);
  return 'shared';
}

/** Planilha XLSX de um período. A completa tem as leituras na primeira aba, depois as métricas e as puladas. */
export async function shareSpreadsheet(
  { range, label, fileKey }: ExportPeriod,
  loaded?: LoadedPeriod,
  version: ExportVersion = 'complete',
): Promise<'shared' | 'empty'> {
  const input = await loadPeriod(range, loaded);
  const { readings, skips, episodes } = input;
  if (readings.length + skips.length + episodes.length === 0) return 'empty';
  if (version === 'summary') {
    await shareSummarySpreadsheet(
      buildSummaryRows(readings, skips, patientName(), episodes),
      `Resumo ${label}`,
      `mellitus-resumo-${fileKey}.xlsx`,
    );
    return 'shared';
  }
  await shareReadingsSpreadsheet(
    {
      periodLabel: label,
      readings: buildReadingRows(readings),
      metrics: buildMetricsRows(buildMetrics(input)),
      skipped: buildSkippedRows(skips),
      episodes: buildEpisodeRows(episodes),
    },
    `mellitus-leituras-${fileKey}.xlsx`,
  );
  return 'shared';
}

export const monthPeriod = ({ year, month }: MonthRef): ExportPeriod => ({
  range: { kind: 'month', from: new Date(year, month - 1, 1), to: new Date(year, month, 1) },
  label: formatMonthYear(year, month),
  fileKey: `${year}-${pad(month)}`,
});

type ExportMessages = { empty: string; failed: string };

/** Roda uma exportação com mensagens calmas para período vazio e erros. */
export async function runExport(task: () => Promise<'shared' | 'empty'>, messages: ExportMessages): Promise<void> {
  try {
    if ((await task()) === 'empty') toast.error(messages.empty);
  } catch (error) {
    logError('export', error);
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
