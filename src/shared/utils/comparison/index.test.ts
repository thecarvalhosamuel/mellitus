import type { GlucoseReading, GlucoseStatus, MealContext } from '@/shared/types/reading';
import { computeStats } from '@/shared/utils/stats';

import {
  buildComparisonRows,
  clampRange,
  formatDateRange,
  getComparisonRanges,
  getMetricsRange,
  getPreviousRange,
  rankMoments,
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

describe('getComparisonRanges', () => {
  const now = new Date(2026, 11, 22, 15);

  it('últimos N dias contra os N dias imediatamente antes', () => {
    expect(getComparisonRanges('last-7', now)).toEqual({
      current: { from: new Date(2026, 11, 16), to: new Date(2026, 11, 23) },
      previous: { from: new Date(2026, 11, 9), to: new Date(2026, 11, 16) },
    });
    expect(getComparisonRanges('last-30', now)).toEqual({
      current: { from: new Date(2026, 10, 23), to: new Date(2026, 11, 23) },
      previous: { from: new Date(2026, 9, 24), to: new Date(2026, 10, 23) },
    });
  });

  it('mês até hoje contra os mesmos dias do mês passado', () => {
    expect(getComparisonRanges('current-month', now)).toEqual({
      current: { from: new Date(2026, 11, 1), to: new Date(2026, 11, 23) },
      previous: { from: new Date(2026, 10, 1), to: new Date(2026, 10, 23) },
    });
  });

  it('mês passado mais curto não invade o mês atual; janeiro volta para dezembro', () => {
    expect(getComparisonRanges('current-month', new Date(2026, 2, 31)).previous).toEqual({
      from: new Date(2026, 1, 1),
      to: new Date(2026, 2, 1),
    });
    expect(getComparisonRanges('current-month', new Date(2026, 0, 5)).previous).toEqual({
      from: new Date(2025, 11, 1),
      to: new Date(2025, 11, 6),
    });
  });

  it('rótulo mostra o último dia incluído', () => {
    expect(formatDateRange(getComparisonRanges('last-7', now).current)).toBe('16 Dez a 22 Dez');
    expect(formatDateRange(getComparisonRanges('current-month', new Date(2026, 11, 1)).current)).toBe('1 Dez');
  });
});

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

describe('rankMoments', () => {
  it('ordena pela porcentagem fora da meta e compara com o período anterior', () => {
    const current = [
      ...many(3, 'fasting', 'in-range'),
      ...many(1, 'fasting', 'above-target'),
      ...many(1, 'post-dinner', 'in-range'),
      ...many(1, 'post-dinner', 'above-target'),
      ...many(1, 'post-dinner', 'severe-hyper'),
      ...many(1, 'post-dinner', 'hypo'),
    ];
    const previous = [...many(1, 'post-dinner', 'in-range'), ...many(1, 'post-dinner', 'above-target')];
    expect(rankMoments(current, previous)).toEqual([
      { context: 'post-dinner', total: 4, outside: 3, above: 2, below: 1, share: 0.75, previousShare: 0.5, fewReadings: false },
      { context: 'fasting', total: 4, outside: 1, above: 1, below: 0, share: 0.25, previousShare: null, fewReadings: false },
    ]);
  });

  it('poucas medições vão para o fim, mesmo com 100% fora', () => {
    const ranks = rankMoments([...many(1, 'overnight', 'hypo'), ...many(2, 'fasting', 'in-range'), ...many(1, 'fasting', 'hypo')], []);
    expect(ranks.map((r) => [r.context, r.fewReadings])).toEqual([['fasting', false], ['overnight', true]]);
  });

  it('empate na porcentagem: mais leituras fora vem antes', () => {
    const ranks = rankMoments([...many(3, 'fasting', 'hypo'), ...many(5, 'bedtime', 'above-target')], []);
    expect(ranks.map((r) => r.context)).toEqual(['bedtime', 'fasting']);
  });

  it('ignora leituras sem meta e momentos sempre no alvo', () => {
    const current = [...many(4, 'bedtime', 'no-target'), ...many(3, 'fasting', 'in-range')];
    expect(rankMoments(current, [])).toEqual([]);
    const mixed = rankMoments([...many(3, 'bedtime', 'hypo'), ...many(4, 'bedtime', 'no-target')], many(2, 'bedtime', 'no-target'));
    expect(mixed[0]).toMatchObject({ total: 3, share: 1, previousShare: null });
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
