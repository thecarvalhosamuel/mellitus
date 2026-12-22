import type { GlucoseReading, GlucoseStatus, MealContext } from '@/shared/types/reading';
import { computeStats } from '@/shared/utils/stats';

import {
  buildComparisonRows,
  clampRange,
  formatDateRange,
  getMetricsRange,
  getPreviousRange,
  getRangeExportPeriod,
} from '.';

const reading = (context: MealContext, status: GlucoseStatus, value = 100): GlucoseReading => ({
  id: 'r',
  value,
  timestamp: '2026-12-10T10:00:00.000Z',
  context,
  status,
  source: 'manual',
});
const many = (n: number, context: MealContext, status: GlucoseStatus, value?: number) =>
  Array.from({ length: n }, () => reading(context, status, value));

describe('períodos da tab Métricas', () => {
  const now = new Date(2026, 11, 22, 15);

  it.each([
    ['last-7', new Date(2026, 11, 16), new Date(2026, 11, 9)],
    ['last-14', new Date(2026, 11, 9), new Date(2026, 10, 25)],
    ['last-30', new Date(2026, 10, 23), new Date(2026, 9, 24)],
    ['last-90', new Date(2026, 8, 24), new Date(2026, 5, 26)],
  ] as const)('%s termina hoje e é comparado com os dias imediatamente antes', (period, from, previousFrom) => {
    const range = getMetricsRange(period, now);
    expect(range).toEqual({ kind: 'rolling', from, to: new Date(2026, 11, 23) });
    expect(getPreviousRange(range, now)).toEqual({ kind: 'rolling', from: previousFrom, to: from });
  });

  it('dias corridos atravessam a virada do ano', () => {
    const january = new Date(2027, 0, 5);
    const range = getMetricsRange('last-14', january);
    expect(range.from).toEqual(new Date(2026, 11, 23));
    expect(getPreviousRange(range, january).from).toEqual(new Date(2026, 11, 9));
  });

  it.each([
    ['mesmos dias do mês passado', new Date(2026, 11, 22), new Date(2026, 10, 1), new Date(2026, 10, 23)],
    ['janeiro volta para dezembro', new Date(2026, 0, 5), new Date(2025, 11, 1), new Date(2025, 11, 6)],
    ['mês passado mais curto vale inteiro', new Date(2026, 2, 31), new Date(2026, 1, 1), new Date(2026, 2, 1)],
    ['último dia de fevereiro ainda é mês em andamento', new Date(2026, 1, 28), new Date(2026, 0, 1), new Date(2026, 0, 29)],
  ])('mês em andamento: %s', (_name, today, from, to) => {
    expect(getPreviousRange(getMetricsRange('current-month', today), today)).toEqual({ kind: 'month', from, to });
  });

  it('mês encerrado é comparado com o mês anterior inteiro, mesmo se for mais longo', () => {
    const february = { kind: 'month', from: new Date(2026, 1, 1), to: new Date(2026, 2, 1) } as const;
    const january = { kind: 'month', from: new Date(2026, 0, 1), to: new Date(2026, 1, 1) };
    expect(getPreviousRange(february, now)).toEqual(january);
    // No dia 1º o mês que acabou ontem já está encerrado.
    expect(getPreviousRange(february, new Date(2026, 2, 1, 8))).toEqual(january);
  });

  it('com as mesmas datas, "14 dias" e "Este mês" têm períodos anteriores diferentes', () => {
    const day14 = new Date(2026, 11, 14);
    const rolling = getMetricsRange('last-14', day14);
    const month = getMetricsRange('current-month', day14);
    expect([rolling.from, rolling.to]).toEqual([month.from, month.to]);
    expect(getPreviousRange(rolling, day14).from).toEqual(new Date(2026, 10, 17));
    expect(getPreviousRange(month, day14)).toMatchObject({ from: new Date(2026, 10, 1), to: new Date(2026, 10, 15) });
  });

  it('corta o que passa de hoje, sem mexer em período já encerrado', () => {
    const wholeMonth = { kind: 'month', from: new Date(2026, 11, 1), to: new Date(2027, 0, 1) } as const;
    expect(clampRange(wholeMonth, now)).toEqual({ ...wholeMonth, to: new Date(2026, 11, 23) });
    expect(getPreviousRange(wholeMonth, now).to).toEqual(new Date(2026, 10, 23));
    const closed = { kind: 'rolling', from: new Date(2026, 11, 1), to: new Date(2026, 11, 8) } as const;
    expect(clampRange(closed, now)).toEqual(closed);
  });
});

it('formatDateRange mostra o último dia incluído', () => {
  expect(formatDateRange(getMetricsRange('last-7', new Date(2026, 11, 22)))).toBe('16 Dez a 22 Dez');
  expect(formatDateRange(getMetricsRange('current-month', new Date(2026, 11, 1)))).toBe('1 Dez');
});

describe('getRangeExportPeriod', () => {
  it('rótulo e arquivo com o último dia incluído', () => {
    const range = getMetricsRange('last-14', new Date(2026, 11, 22));
    expect(getRangeExportPeriod(range)).toEqual({ range, label: '9 Dez a 22 Dez 2026', fileKey: '2026-12-09_2026-12-22' });
  });

  it('na virada do ano, mostra os dois anos', () => {
    const range = getMetricsRange('last-14', new Date(2027, 0, 5));
    expect(getRangeExportPeriod(range)).toMatchObject({
      label: '23 Dez 2026 a 5 Jan 2027',
      fileKey: '2026-12-23_2027-01-05',
    });
  });

  it('um dia só', () => {
    const range = getMetricsRange('current-month', new Date(2026, 11, 1));
    expect(getRangeExportPeriod(range)).toMatchObject({ label: '1 Dez 2026', fileKey: '2026-12-01_2026-12-01' });
  });
});

describe('buildComparisonRows', () => {
  const rows = (a: GlucoseReading[], b: GlucoseReading[]) =>
    Object.fromEntries(buildComparisonRows(computeStats(a), computeStats(b)).map((r) => [r.key, r]));

  it('mostra os dois lados e a diferença; só a % no alvo tem lado melhor', () => {
    const result = rows(
      [reading('fasting', 'in-range', 90), reading('fasting', 'in-range', 110), reading('fasting', 'in-range', 130)],
      [reading('fasting', 'hypo', 60), reading('fasting', 'in-range', 80), reading('fasting', 'in-range', 100)],
    );
    expect(Object.keys(result)).toEqual(['tir', 'mean', 'sd', 'cv', 'min', 'max', 'hypos', 'count']);
    expect(result.tir).toMatchObject({ current: '100%', previous: '67%', delta: '+33 p.p.', tone: 'better' });
    expect(result.mean).toMatchObject({ current: '110', previous: '80', delta: '+30', tone: 'neutral' });
    expect(result.sd).toMatchObject({ current: '±16', previous: '±16', delta: 'igual', tone: 'neutral' });
    expect(result.cv).toMatchObject({ current: '15%', previous: '20%', delta: '−5 p.p.', tone: 'neutral' });
    expect(result.min).toMatchObject({ current: '90', previous: '60', delta: '+30', tone: 'neutral' });
    expect(result.max).toMatchObject({ current: '130', previous: '100', delta: '+30', tone: 'neutral' });
    expect(result.hypos).toMatchObject({ current: '0', previous: '1', delta: '−1', tone: 'neutral' });
    expect(result.count).toMatchObject({ delta: 'igual', tone: 'neutral' });
  });

  it('piora na % no alvo', () => {
    expect(rows(many(3, 'fasting', 'hypo'), many(3, 'fasting', 'in-range')).tir.tone).toBe('worse');
  });

  it('com menos de 3 medições, médias e porcentagens não aparecem nem são comparadas', () => {
    const result = rows(many(2, 'fasting', 'in-range'), many(3, 'fasting', 'in-range'));
    for (const key of ['tir', 'mean', 'sd', 'cv']) {
      expect(result[key]).toMatchObject({ current: 'poucas medições', delta: null, tone: 'neutral' });
      expect(result[key].previous).not.toBe('poucas medições');
    }
    expect(result.min).toMatchObject({ current: '100', delta: 'igual' });
    expect(result.count).toMatchObject({ current: '2', delta: '−1' });
  });

  it('a base da % no alvo são só as leituras com meta', () => {
    const result = rows([...many(2, 'fasting', 'in-range'), ...many(1, 'bedtime', 'no-target')], []);
    expect(result.tir.current).toBe('poucas medições');
    expect(result.mean.current).toBe('100');
    expect(rows(many(3, 'bedtime', 'no-target'), []).tir.current).toBe('—');
  });

  it('período anterior vazio fica sem valor e sem diferença', () => {
    const result = rows(many(3, 'fasting', 'in-range'), []);
    for (const row of Object.values(result)) expect(row).toMatchObject({ previous: '—', delta: null, tone: 'neutral' });
  });
});
