import {
  buildImportTemplateCsv,
  buildImportTemplateSheets,
  TEMPLATE_FILE_NAMES,
  type TemplateFormat,
} from '@/shared/utils/importTemplate';
import type { SpreadsheetCell } from '@/shared/utils/spreadsheet';

import { assertSharingAvailable, cacheFile, shareAndCleanUp } from '../share';
import { buildReadingsWorkbookBytes, buildSheetsWorkbookBytes, type ReadingsWorkbook } from './workbook';

export { SharingUnavailableError } from '../share';

const XLSX_SHARE = {
  mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  UTI: 'org.openxmlformats.spreadsheetml.sheet',
};

const CSV_SHARE = { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' };

async function shareBytes(bytes: Uint8Array, fileName: string, dialogTitle: string): Promise<void> {
  const file = cacheFile(fileName);
  await file.write(bytes);
  await shareAndCleanUp(file, { ...XLSX_SHARE, dialogTitle });
}

async function shareText(text: string, fileName: string, dialogTitle: string): Promise<void> {
  const file = cacheFile(fileName);
  await file.write(text);
  await shareAndCleanUp(file, { ...CSV_SHARE, dialogTitle });
}

/** Grava a planilha completa (leituras, métricas e puladas) no cache, compartilha e apaga o arquivo. */
export async function shareReadingsSpreadsheet(workbook: ReadingsWorkbook, fileName: string): Promise<void> {
  await assertSharingAvailable();
  await shareBytes(buildReadingsWorkbookBytes(workbook), fileName, 'Compartilhar planilha');
}

/** Versão resumida da planilha: uma aba, um dia por linha e um momento por coluna. */
export async function shareSummarySpreadsheet(rows: SpreadsheetCell[][], sheetName: string, fileName: string): Promise<void> {
  await assertSharingAvailable();
  const columns = Math.max(...rows.map((r) => r.length));
  const bytes = buildSheetsWorkbookBytes([{ name: sheetName, rows, widths: Array(columns).fill(16) }]);
  await shareBytes(bytes, fileName, 'Compartilhar planilha');
}

/** Modelo de planilha para importação: o usuário salva ou envia para preencher no computador. */
export async function shareImportTemplate(format: TemplateFormat): Promise<void> {
  await assertSharingAvailable();
  const title = 'Salvar modelo de planilha';
  if (format === 'csv') {
    await shareText(buildImportTemplateCsv(), TEMPLATE_FILE_NAMES.csv, title);
  } else {
    await shareBytes(buildSheetsWorkbookBytes(buildImportTemplateSheets()), TEMPLATE_FILE_NAMES.xlsx, title);
  }
}
