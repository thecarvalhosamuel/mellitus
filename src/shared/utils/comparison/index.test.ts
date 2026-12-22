import type { GlucoseReading, GlucoseStatus, MealContext } from '@/shared/types/reading';
import { computeStats } from '@/shared/utils/stats';

import { buildComparisonRows, formatDateRange, getComparisonRanges, rankMoments } from '.';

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
      [reading('fasting', 'in-range', 100), reading('fasting', 'in-range', 120)],
      [reading('fasting', 'in-range', 100), reading('fasting', 'hypo', 60)],
    );
    expect(result.tir).toMatchObject({ current: '100%', previous: '50%', delta: '+50 p.p.', tone: 'better' });
    expect(result.mean).toMatchObject({ current: '110', previous: '80', delta: '+30', tone: 'neutral' });
    expect(result.sd).toMatchObject({ current: '±10', previous: '±20', delta: '−10', tone: 'neutral' });
    expect(result.hypos).toMatchObject({ current: '0', previous: '1', delta: '−1', tone: 'neutral' });
    expect(result.count).toMatchObject({ delta: 'igual', tone: 'neutral' });
  });

  it('piora na % no alvo', () => {
    expect(rows(many(1, 'fasting', 'hypo'), many(1, 'fasting', 'in-range')).tir.tone).toBe('worse');
  });

  it('período anterior vazio fica sem valor e sem diferença', () => {
    const result = rows(many(1, 'fasting', 'in-range'), []);
    for (const row of Object.values(result)) expect(row).toMatchObject({ previous: '—', delta: null, tone: 'neutral' });
  });
});
