import type { GlucoseStatus } from '@/shared/types/reading';

import { buildRetestReminders } from '.';

const at = (h: number, m = 0) => new Date(2024, 9, 24, h, m);
const reading = (status: GlucoseStatus, when = at(14)) => ({ id: 'r1', status, timestamp: when.toISOString() });

describe('buildRetestReminders', () => {
  it.each(['hypo', 'severe-hypo'] as const)('%s: um lembrete após 15 minutos', (status) => {
    const plan = buildRetestReminders(reading(status), at(14));
    expect(plan.map((p) => p.date)).toEqual([at(14, 15)]);
    expect(plan[0]).toMatchObject({ id: 'retest-r1-15', kind: 'hypo', readingId: 'r1' });
  });

  it('hiper: lembretes após 1 e 2 horas', () => {
    const plan = buildRetestReminders(reading('severe-hyper'), at(14));
    expect(plan.map((p) => p.date)).toEqual([at(15), at(16)]);
    expect(plan.map((p) => p.body.split(' da sua')[0])).toEqual(['Já se passou 1 hora', 'Já se passaram 2 horas']);
  });

  it.each(['in-range', 'below-target', 'above-target', 'no-target'] as const)('%s: nenhum lembrete', (status) => {
    expect(buildRetestReminders(reading(status), at(14))).toEqual([]);
  });

  it('sem leitura: nenhum lembrete', () => {
    expect(buildRetestReminders(undefined, at(14))).toEqual([]);
  });

  it('leitura registrada depois: conta do horário dela e ignora o que já passou', () => {
    expect(buildRetestReminders(reading('hypo'), at(14, 10)).map((p) => p.date)).toEqual([at(14, 15)]);
    expect(buildRetestReminders(reading('hypo'), at(14, 15))).toEqual([]);
    expect(buildRetestReminders(reading('severe-hyper'), at(15, 30)).map((p) => p.date)).toEqual([at(16)]);
  });

  it('atravessa a meia-noite', () => {
    const plan = buildRetestReminders(reading('hypo', at(23, 50)), at(23, 50));
    expect(plan[0].date).toEqual(new Date(2024, 9, 25, 0, 5));
  });

  it('hipo sem valor não fala em última medição', () => {
    const [reminder] = buildRetestReminders({ ...reading('hypo'), measured: false }, at(14));
    expect(reminder.body).toMatch(/do seu último registro/);
  });
});
