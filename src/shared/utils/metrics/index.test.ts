import type { MetricsInput } from '@/shared/types/metrics';
import type { GlucoseReading, GlucoseStatus, MealContext } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { getMetricsRange } from '@/shared/utils/comparison';

import { buildMetrics } from '.';
import { formatChange, formatLastEvent, formatMomentCounts, formatSample, formatSpread } from './format';

const now = new Date(2026, 11, 22, 15);
const range = getMetricsRange('last-30', now); // 23/11 a 22/12
const iso = (month: number, day: number, hour = 7) => new Date(2026, month - 1, day, hour).toISOString();

const reading = (context: MealContext, status: GlucoseStatus, timestamp = iso(12, 10), value = 100): GlucoseReading => ({
  id: `${context}-${timestamp}`,
  value,
  timestamp,
  context,
  status,
  source: 'manual',
});
const many = (n: number, context: MealContext, status: GlucoseStatus) =>
  Array.from({ length: n }, () => reading(context, status));
const skip = (dateKey: string, createdAt: string): SkippedMoment => ({
  id: `${dateKey}-${createdAt}`,
  dateKey,
  context: 'bedtime',
  note: 'Sem fitas',
  createdAt,
});

const build = (input: Partial<MetricsInput> = {}) =>
  buildMetrics({ range, readings: [], previousReadings: [], skips: [], episodes: [], firstReadingAt: iso(1, 1), now, ...input });

describe('período', () => {
  it('descarta o que está fora do período e calcula o anterior', () => {
    const metrics = build({
      readings: [reading('fasting', 'in-range', iso(11, 22, 23)), reading('fasting', 'in-range', iso(11, 23, 0))],
      previousReadings: [reading('fasting', 'in-range', iso(11, 22)), reading('fasting', 'in-range', iso(10, 1))],
    });
    expect(metrics.stats.count).toBe(1);
    expect(metrics.previousStats.count).toBe(1);
    expect(metrics.previousRange.to).toEqual(range.from);
  });

  it('mês em andamento para no fim de hoje', () => {
    const month = { kind: 'month', from: new Date(2026, 11, 1), to: new Date(2027, 0, 1) } as const;
    const metrics = build({ range: month, readings: [reading('fasting', 'in-range')] });
    expect(metrics.range.to).toEqual(new Date(2026, 11, 23));
    expect(metrics.regularity.totalDays).toBe(22);
  });
});

describe('hipos sem medição', () => {
  const episode = (id: string, timestamp: string) => ({ id, timestamp, symptoms: ['tremor' as const], neededHelp: false, meterLow: false });

  it('entram à parte, só as do período, sem mudar média nem % no alvo', () => {
    const readings = [reading('fasting', 'in-range')];
    const metrics = build({ readings, episodes: [episode('fora', iso(11, 1)), episode('a', iso(12, 1)), episode('b', iso(12, 9))] });
    expect(metrics.events.unmeasuredHypos.map((e) => e.id)).toEqual(['b', 'a']);
    expect(metrics.events).toMatchObject({ hypo: 0, severeHypo: 0, lastHypo: null });
    expect(metrics.stats).toEqual(build({ readings }).stats);
  });
});

describe('momentos', () => {
  it('ordena por % fora, com amostra pequena e sem meta no fim', () => {
    const { moments } = build({
      readings: [
        ...many(4, 'other', 'no-target'),
        ...many(2, 'overnight', 'hypo'),
        ...many(3, 'fasting', 'in-range'),
        ...many(2, 'pre-meal', 'above-target'), ...many(2, 'pre-meal', 'in-range'),
        ...many(3, 'post-dinner', 'above-target'), ...many(3, 'post-dinner', 'in-range'),
      ],
    });
    // Empate em 50%: o pós-jantar tem mais leituras fora e vem antes.
    expect(moments.map((m) => [m.context, m.outsideShare])).toEqual([
      ['post-dinner', 0.5],
      ['pre-meal', 0.5],
      ['fasting', 0],
      ['overnight', 1],
      ['other', null],
    ]);
  });

  it('só compara com o período anterior quando ele tem a amostra mínima', () => {
    const previous = (status: GlucoseStatus, n: number) =>
      Array.from({ length: n }, () => reading('fasting', status, iso(11, 10)));
    const share = (previousReadings: GlucoseReading[]) =>
      build({ readings: many(3, 'fasting', 'in-range'), previousReadings }).moments[0].previousOutsideShare;
    expect(share([...previous('hypo', 1), ...previous('in-range', 3)])).toBe(0.25);
    expect(share(previous('hypo', 2))).toBeNull();
    expect(share([])).toBeNull();
  });
});

describe('hipos e hipers', () => {
  it('conta por gravidade e por momento, com a última ocorrência de cada lado', () => {
    const { events } = build({
      readings: [
        reading('overnight', 'severe-hypo', iso(12, 20, 3), 50),
        reading('fasting', 'hypo', iso(12, 21), 65),
        reading('overnight', 'hypo', iso(12, 1, 3), 62),
        reading('post-dinner', 'severe-hyper', iso(12, 5, 21), 280),
        reading('post-dinner', 'above-target', iso(12, 6, 21), 200),
        reading('fasting', 'below-target', iso(12, 7), 75),
      ],
    });
    expect(events).toMatchObject({ severeHypo: 1, hypo: 2, severeHyper: 1 });
    expect(events.hypoMoments).toEqual([{ context: 'overnight', count: 2 }, { context: 'fasting', count: 1 }]);
    expect(events.hyperMoments).toEqual([{ context: 'post-dinner', count: 1 }]);
    expect(events.lastHypo?.value).toBe(65);
    expect(events.lastHyper?.value).toBe(280);
  });

  it('sem ocorrências no período', () => {
    expect(build({ readings: many(3, 'fasting', 'in-range') }).events).toEqual({
      severeHypo: 0, hypo: 0, severeHyper: 0, hypoMoments: [], hyperMoments: [], lastHypo: null, lastHyper: null,
      unmeasuredHypos: [],
    });
  });
});

describe('refeições', () => {
  it('forma pares só com leituras do período', () => {
    const post = reading('post-meal-2h', 'in-range', iso(11, 23, 1), 150);
    const pre = reading('pre-meal', 'in-range', iso(11, 22, 23), 100);
    expect(build({ readings: [pre, post] }).meals).toEqual([]);
    const inside = [reading('pre-meal', 'in-range', iso(12, 1, 12)), reading('post-meal-2h', 'in-range', iso(12, 1, 14), 140)];
    expect(build({ readings: inside }).meals).toEqual([{ group: 'two-hours', pairs: 1, mean: 40, min: 40, max: 40 }]);
  });
});

describe('regularidade', () => {
  it('conta dias com registro e a média por dia', () => {
    const { regularity } = build({
      readings: [
        reading('fasting', 'in-range', iso(12, 10, 7)),
        reading('bedtime', 'in-range', iso(12, 10, 22)),
        reading('fasting', 'in-range', iso(12, 11, 7)),
      ],
    });
    expect(regularity).toMatchObject({ daysWithReadings: 2, totalDays: 30, perDay: 0.1 });
  });

  it('para quem começou no meio do período, conta desde o primeiro registro', () => {
    const { regularity } = build({ readings: [reading('fasting', 'in-range', iso(12, 21))], firstReadingAt: iso(12, 21) });
    expect(regularity).toMatchObject({ daysWithReadings: 1, totalDays: 2, perDay: 0.5 });
  });

  it('puladas do período, da mais recente para a mais antiga, mesmo sem leituras', () => {
    const older = skip('2026-12-10', iso(12, 10, 22));
    const newer = skip('2026-12-20', iso(12, 20, 21));
    const newest = skip('2026-12-20', iso(12, 20, 22));
    const { regularity } = build({
      skips: [skip('2026-11-22', iso(11, 22)), older, newer, newest],
      firstReadingAt: null,
    });
    expect(regularity).toEqual({ daysWithReadings: 0, totalDays: 30, perDay: 0, skips: [newest, newer, older] });
  });

  it('período todo antes do primeiro registro não tem dias a contar', () => {
    const past = { kind: 'month', from: new Date(2026, 9, 1), to: new Date(2026, 10, 1) } as const;
    expect(build({ range: past, firstReadingAt: iso(12, 1) }).regularity).toMatchObject({ totalDays: 0, perDay: null });
  });
});

describe('formatação', () => {
  it('formatSample esconde o valor com amostra pequena', () => {
    expect(formatSample(100, 0, String)).toBe('—');
    expect(formatSample(null, 5, String)).toBe('—');
    expect(formatSample(100, 2, String)).toBe('poucas medições');
    expect(formatSample(100, 3, String)).toBe('100');
  });

  it('faixa de valores, momentos e última ocorrência', () => {
    const { stats } = build({
      readings: [reading('fasting', 'in-range', iso(12, 1), 80), reading('fasting', 'in-range', iso(12, 2), 140)],
    });
    expect(formatSpread(stats)).toBe('80–140');
    expect(formatSpread(build({ readings: many(2, 'fasting', 'in-range') }).stats)).toBe('100');
    expect(formatSpread(build().stats)).toBe('—');
    expect(formatMomentCounts([{ context: 'overnight', count: 2 }, { context: 'fasting', count: 1 }])).toBe(
      'Madrugada (2) · Jejum (1)',
    );
    expect(formatLastEvent(reading('fasting', 'hypo', iso(12, 21), 65), now)).toBe('Ontem às 07:00 · 65 mg/dL');
  });

  it('formatChange mostra o sinal do valor arredondado', () => {
    expect([41.6, -8, 0, 0.4, -0.4].map(formatChange)).toEqual(['+42', '−8', '0', '0', '0']);
  });
});
