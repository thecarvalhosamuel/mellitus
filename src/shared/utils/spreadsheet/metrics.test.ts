import { DEFAULT_PATTERNS } from '@/shared/constants/defaultPatterns';
import { lightColors } from '@/shared/theme/colors';
import type { MealContext } from '@/shared/types/reading';
import { buildMetrics } from '@/shared/utils/metrics';
import { buildReading } from '@/shared/utils/reading';
import { buildMetricsSection, buildSummarySection } from '@/shared/utils/report/metrics';

import type { SpreadsheetCell } from '.';
import { buildMetricsRows } from './metrics';

const now = new Date(2026, 11, 22, 15);
const range = { kind: 'month', from: new Date(2026, 10, 1), to: new Date(2026, 11, 1) } as const;
const read = (value: number, context: MealContext, month: number, day: number, hour: number) =>
  buildReading(`${context}-${month}-${day}`, { value, context, timestamp: new Date(2026, month - 1, day, hour).toISOString() }, DEFAULT_PATTERNS[0]);

const metrics = buildMetrics({
  range,
  readings: [
    read(100, 'fasting', 11, 1, 7), read(150, 'fasting', 11, 2, 7), read(65, 'fasting', 11, 3, 7),
    read(160, 'post-meal-2h', 11, 1, 9), read(170, 'post-meal-2h', 11, 2, 9), read(140, 'post-meal-2h', 11, 3, 9),
    read(280, 'post-dinner', 11, 4, 21), read(50, 'overnight', 11, 5, 3),
  ],
  previousReadings: [read(90, 'fasting', 10, 1, 7), read(95, 'fasting', 10, 2, 7), read(150, 'fasting', 10, 3, 7)],
  skips: [{ id: 's', dateKey: '2026-11-20', context: 'bedtime', note: 'Sem fitas', createdAt: new Date(2026, 10, 20, 22).toISOString() }],
  episodes: [{ id: 'h', timestamp: new Date(2026, 10, 8, 4).toISOString(), symptoms: ['tremor'], neededHelp: true, meterLow: false }],
  firstReadingAt: new Date(2026, 9, 1).toISOString(),
  now,
});
const rows = buildMetricsRows(metrics);
const row = (label: string): SpreadsheetCell[] => rows.find((r) => r[0] === label)?.slice(1) ?? [];

describe('buildMetricsRows', () => {
  it('mostra os períodos com o último dia incluído', () => {
    expect(row('Período')).toEqual(['01/11/2026 a 30/11/2026']);
    expect(row('Período anterior')).toEqual(['01/10/2026 a 31/10/2026']);
  });

  it('números vão como número; sem amostra, o aviso; sem dados, célula vazia', () => {
    expect(row('Leituras no alvo (%)')).toEqual([50, 67]);
    expect(row('Média (mg/dL)')).toEqual([139, 112]);
    expect(row('Jejum')).toEqual([3, 105, 65, 150, 33, 33, 33, 33]);
    expect(row('Pós-jantar')).toEqual([1, 'poucas medições', 280, 280, 'poucas medições', 'poucas medições', 'poucas medições', null]);
    expect(row('2h após a refeição')).toEqual([3, 52, 20, 75]);
    expect(row('Medições por dia')).toEqual([0.3]);
    expect(row('Medições puladas')).toEqual([1]);
  });

  it('hipos e hipers com data completa', () => {
    expect([row('Hipo Severa'), row('Hipo Leve'), row('Hiper Severa')]).toEqual([[1], [1], [1]]);
    expect(row('Última hipo (data, mg/dL)')).toEqual(['05/11/2026 03:00', 50]);
    expect(row('Hipos sem medição')).toEqual(['1 (1 severa)']);
    expect(row('Momentos com hiper')).toEqual(['Pós-jantar (1)']);
  });

  it('o PDF traz os mesmos números', () => {
    const html = buildSummarySection(metrics, lightColors) + buildMetricsSection(metrics, lightColors);
    const cells = (label: string) =>
      [...(html.split(`<td class="num">${label}</td>`)[1]?.split('</tr>')[0] ?? '').matchAll(/<td class="num">(.*?)<\/td>/g)].map((m) =>
        m[1].replace(/<[^>]+>/g, ''),
      );
    expect(cells('No alvo')).toEqual(['50%', '67%', '−17 p.p.']);
    expect(cells('Média (mg/dL)')).toEqual(['139', '112', '+27']);
    expect(cells('Jejum')).toEqual(['3', '105', '65–150', '33%', '33%', '33%', '33%']);
    expect(cells('Pós-jantar')).toEqual(['1', 'poucas medições', '280', '—', 'poucas medições', '—', '—']);
    expect(cells('2h após a refeição')).toEqual(['3', '+52', '+20', '+75']);
    expect(html).toContain('Última: 5 de Novembro às 03:00 · 50 mg/dL');
    expect(html).toContain('<span>Medições por dia</span><strong>0,3</strong>');
  });
});

describe('sem medições', () => {
  const only = (skips: typeof metrics.regularity.skips) =>
    buildMetrics({ range, readings: [], previousReadings: [], skips, episodes: [], firstReadingAt: null, now });

  it('só puladas: o PDF mostra apenas a regularidade', () => {
    const html = buildMetricsSection(only(metrics.regularity.skips), lightColors);
    expect(html).toContain('Regularidade');
    expect(html).not.toContain('<table>');
  });

  it('nada no período: sem seção no PDF e sem números inventados na planilha', () => {
    expect(buildMetricsSection(only([]), lightColors)).toBe('');
    expect(buildMetricsRows(only([])).find((r) => r[0] === 'Média (mg/dL)')).toEqual(['Média (mg/dL)', null, null]);
  });
});
