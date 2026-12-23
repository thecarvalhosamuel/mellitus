import { read, utils } from 'xlsx';

import { readSpreadsheet } from '@/services/import/workbook';
import { DEFAULT_PATTERNS } from '@/shared/constants/defaultPatterns';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import { buildMetrics } from '@/shared/utils/metrics';
import { buildReading } from '@/shared/utils/reading';
import { buildEpisodeRows, buildReadingRows, buildSkippedRows, READING_COLUMNS } from '@/shared/utils/spreadsheet';
import { buildMetricsRows } from '@/shared/utils/spreadsheet/metrics';

import { buildReadingsWorkbookBytes, buildSheetsWorkbookBytes } from './workbook';

describe('buildSheetsWorkbookBytes', () => {
  const rows = [
    ['Data', 'Glicemia (mg/dL)', 'Nota'],
    ['24/10/2024', 104, null],
    ['25/10/2024', 188, 'Café'],
  ];
  const book = read(buildSheetsWorkbookBytes([{ name: 'Leituras: Out/2024', rows, widths: [12, 16, 40] }]), { type: 'array' });

  it('gera um .xlsx que reabre com os mesmos dados', () => {
    const sheet = book.Sheets[book.SheetNames[0]];
    expect(utils.sheet_to_json(sheet, { header: 1, defval: null })).toEqual(rows);
  });

  it('mantém glicemia como número', () => {
    const sheet = book.Sheets[book.SheetNames[0]];
    expect(sheet.B2.t).toBe('n');
  });

  it('limpa o nome da aba', () => {
    expect(book.SheetNames).toEqual(['Leituras  Out 2024']);
  });
});

describe('buildReadingsWorkbookBytes', () => {
  const range = { kind: 'month', from: new Date(2024, 9, 1), to: new Date(2024, 10, 1) } as const;
  const timestamp = new Date(2024, 9, 24, 7, 30).toISOString();
  const readings = [buildReading('a', { value: 104, context: 'fasting', timestamp }, DEFAULT_PATTERNS[0])];
  const skips = [{ id: 's', dateKey: '2024-10-23', context: 'bedtime' as const, note: 'Sem fitas', createdAt: timestamp }];
  const build = (skipped: typeof skips, periodLabel = 'Outubro 2024', episodes: HypoEpisode[] = []) =>
    buildReadingsWorkbookBytes({
      periodLabel,
      readings: buildReadingRows(readings),
      metrics: buildMetricsRows(
        buildMetrics({ range, readings, previousReadings: [], skips: skipped, episodes: [], firstReadingAt: timestamp, now: new Date(2024, 10, 5) }),
      ),
      skipped: buildSkippedRows(skipped),
      episodes: buildEpisodeRows(episodes),
    });

  it('leituras na primeira aba, depois métricas e puladas', () => {
    expect(read(build(skips), { type: 'array' }).SheetNames).toEqual(['Leituras Outubro 2024', 'Métricas', 'Medições puladas']);
    expect(read(build([]), { type: 'array' }).SheetNames).toEqual(['Leituras Outubro 2024', 'Métricas']);
  });

  it('hipos sem medição ganham uma aba própria', () => {
    const episode: HypoEpisode = { id: 'h', timestamp, symptoms: ['tremor', 'hunger'], neededHelp: true, meterLow: false, note: 'No ônibus' };
    const book = read(build([], undefined, [episode]), { type: 'array' });
    expect(book.SheetNames).toEqual(['Leituras Outubro 2024', 'Métricas', 'Hipos sem medição']);
    expect(utils.sheet_to_json(book.Sheets['Hipos sem medição'], { header: 1 })[1]).toEqual([
      '24/10/2024', '07:30', 'Hipo Severa', 'Tremor, Fome intensa', 'Sim', 'Não', 'No ônibus',
    ]);
  });

  it('período longo não corta a data no nome da aba', () => {
    const name = (label: string) => read(build([], label), { type: 'array' }).SheetNames[0];
    expect(name('9 Dez a 22 Dez 2026')).toBe('Leituras 9 Dez a 22 Dez 2026');
    expect(name('23 Dez 2026 a 5 Jan 2027')).toBe('Leituras');
  });

  it('a importação continua lendo as leituras', () => {
    const { matrix } = readSpreadsheet({ kind: 'binary', bytes: build(skips) });
    expect(matrix[0]).toEqual(READING_COLUMNS.map((c) => c.header));
    expect(matrix[1].slice(0, 4)).toEqual(['24/10/2024', '07:30', 'Jejum', 104]);
  });
});
