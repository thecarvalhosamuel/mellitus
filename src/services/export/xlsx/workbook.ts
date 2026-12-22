import { utils, write } from 'xlsx';

import { READING_COLUMNS, SKIPPED_COLUMNS, type SpreadsheetCell } from '@/shared/utils/spreadsheet';
import { METRICS_WIDTHS } from '@/shared/utils/spreadsheet/metrics';

export type WorkbookSheet = { name: string; rows: SpreadsheetCell[][]; widths?: number[]; filter?: boolean };

/** Nome de aba: até 31 caracteres e sem : \ / ? * [ ]. */
const sheetName = (name: string) => name.replace(/[:\\/?*[\]]/g, ' ').slice(0, 31);

/** Pasta de trabalho .xlsx com uma ou mais abas, em bytes. */
export function buildSheetsWorkbookBytes(sheets: WorkbookSheet[]): Uint8Array {
  const book = utils.book_new();
  for (const { name, rows, widths = [], filter = false } of sheets) {
    const sheet = utils.aoa_to_sheet(rows);
    sheet['!cols'] = widths.map((wch) => ({ wch }));
    // Filtro no cabeçalho, para ordenar/filtrar no Excel/Sheets.
    if (filter && rows.length > 0) sheet['!autofilter'] = { ref: sheet['!ref'] ?? 'A1' };
    utils.book_append_sheet(book, sheet, sheetName(name));
  }
  const buffer: ArrayBuffer = write(book, { bookType: 'xlsx', type: 'array', compression: true });
  return new Uint8Array(buffer);
}

export type ReadingsWorkbook = {
  sheetName: string;
  readings: SpreadsheetCell[][];
  metrics: SpreadsheetCell[][];
  /** Com o cabeçalho; só ele = nenhuma pulada, e a aba não é criada. */
  skipped: SpreadsheetCell[][];
};

/** Planilha completa. As leituras ficam na primeira aba, a única lida na importação. */
export function buildReadingsWorkbookBytes({ sheetName: name, readings, metrics, skipped }: ReadingsWorkbook): Uint8Array {
  return buildSheetsWorkbookBytes([
    { name, rows: readings, widths: READING_COLUMNS.map((c) => c.width), filter: true },
    { name: 'Métricas', rows: metrics, widths: METRICS_WIDTHS },
    ...(skipped.length > 1
      ? [{ name: 'Medições puladas', rows: skipped, widths: SKIPPED_COLUMNS.map((c) => c.width), filter: true }]
      : []),
  ]);
}
