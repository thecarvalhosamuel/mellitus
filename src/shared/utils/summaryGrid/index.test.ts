import { DEFAULT_PATTERNS } from '@/shared/constants/defaultPatterns';
import { lightColors } from '@/shared/theme/colors';
import { buildReading } from '@/shared/utils/reading';
import { buildSummaryReportHtml } from '@/shared/utils/report/summary';
import { buildSummaryRows } from '@/shared/utils/spreadsheet';

import { buildSummaryGrid, formatSummaryDay } from '.';

const pattern = DEFAULT_PATTERNS[0];
const at = (day: number, h: number) => new Date(2024, 9, day, h, 30).toISOString();
const readings = [
  buildReading('a', { value: 188, context: 'post-meal-2h', timestamp: at(22, 13) }, pattern),
  buildReading('b', { value: 104, context: 'fasting', timestamp: at(22, 7) }, pattern),
  buildReading('c', { value: 110, context: 'fasting', timestamp: at(21, 7) }, pattern),
  buildReading('d', { value: 120, context: 'fasting', timestamp: at(21, 9) }, pattern),
];
const skips = [
  { id: 's1', dateKey: '2024-10-21', context: 'bedtime' as const, note: 'Sem fitas', createdAt: at(21, 21) },
];

describe('buildSummaryGrid', () => {
  const grid = buildSummaryGrid(readings, skips);

  it('usa só os momentos do período, na ordem do dia', () => {
    expect(grid.columns).toEqual(['fasting', 'post-meal-2h', 'bedtime']);
  });

  it('um dia por linha, em ordem cronológica', () => {
    expect(grid.rows).toHaveLength(2);
    expect(grid.rows.map((r) => r.day)).toEqual(['seg 21/10', 'ter 22/10']);
    expect(grid.rows[0].cells[0].readings.map((r) => r.value)).toEqual([110, 120]);
    expect(grid.rows[0].cells[2]).toEqual({ readings: [], skipped: true });
    expect(grid.rows[1].cells[1].readings.map((r) => r.value)).toEqual([188]);
  });
});

describe('versão resumida exportada', () => {
  it('planilha: título, nome, dia da semana com data e um momento por coluna', () => {
    const rows = buildSummaryRows(readings, skips, 'Carlos');
    expect(rows[0]).toEqual(['Mellitus · Relatório de Glicemia']);
    expect(rows[1]).toEqual(['Carlos']);
    expect(rows[3]).toEqual(['Dia', 'Jejum', '2h pós-refeição', 'Ao deitar']);
    expect(rows[4]).toEqual(['seg 21/10', '110 / 120', null, 'Pulada']);
    expect(rows[5]).toEqual(['ter 22/10', 104, 188, null]);
  });

  it('PDF: nome escapado, dia com data, momentos como colunas e seta no valor fora da meta', () => {
    const html = buildSummaryReportHtml({ patientName: 'Ana <b>', readings, skips, colors: lightColors });
    expect(html).toContain('Ana &lt;b&gt;');
    expect(html).toContain('<th>Dia</th><th>Jejum</th><th>2h pós-refeição</th><th>Ao deitar</th>');
    expect(html).toContain('<td class="day">seg 21/10</td>');
    expect(html).toContain('188↑');
    expect(html).not.toContain('Outubro');
  });
});

describe('formatSummaryDay', () => {
  it('dia da semana abreviado com dia/mês', () => {
    expect(formatSummaryDay('2026-11-01')).toBe('dom 01/11');
    expect(formatSummaryDay('2026-11-02')).toBe('seg 02/11');
    expect(formatSummaryDay('2026-11-07')).toBe('sáb 07/11');
  });
});
