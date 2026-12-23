import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading, GlucoseStatus } from '@/shared/types/reading';

import { buildGuidance, episodeToEvent, getLatestEvent, type GlucoseEvent } from '.';

const at = (h: number, m = 0, day = 24) => new Date(2024, 9, day, h, m);
const event = (status: GlucoseStatus, when = at(14), measured = true): GlucoseEvent => ({
  id: `${status}-${when.getTime()}`,
  status,
  timestamp: when.toISOString(),
  measured,
});
const guide = (e: GlucoseEvent, history: GlucoseEvent[] = [], now = new Date(e.timestamp)) => buildGuidance(e, history, now);
const steps = (e: GlucoseEvent, now?: Date) => guide(e, [], now)?.steps.join(' ');

describe('buildGuidance', () => {
  it.each(['in-range', 'below-target', 'above-target', 'no-target'] as const)('%s: sem orientação', (status) => {
    expect(guide(event(status))).toBeUndefined();
  });

  it('hipo leve pede nova medição, sem oferecer o SAMU', () => {
    expect(guide(event('hypo'))).toMatchObject({ kind: 'hypo', emergency: false });
    expect(steps(event('hypo'))).toMatch(/às 14:15/);
    expect(guide(event('hypo'))?.doctorAdvice).toBeUndefined();
  });

  it('hipo severa: não dirigir, SAMU e conversa com o médico', () => {
    const result = guide(event('severe-hypo'));
    expect(result).toMatchObject({ kind: 'severe-hypo', emergency: true });
    expect(result?.steps.join(' ')).toMatch(/não dirija/);
    expect(result?.warning).toMatch(/SAMU \(192\)/);
    expect(result?.doctorAdvice).toMatch(/hipo severa/);
  });

  it('hiper severa: nova medição em 1 a 2 horas e sinais de alerta', () => {
    expect(guide(event('severe-hyper'))).toMatchObject({ kind: 'severe-hyper', emergency: true });
    expect(steps(event('severe-hyper'))).toMatch(/entre 15:00 e 16:00/);
    expect(steps(event('severe-hyper'), at(15, 30))).toMatch(/até 16:00/);
  });

  it('continua baixa só se a medição anterior também foi hipo, há até 1 hora', () => {
    const now = event('hypo', at(14, 15));
    expect(guide(now, [event('hypo')])?.kind).toBe('persistent-hypo');
    expect(guide(now, [event('hypo', at(14), false)])?.kind).toBe('persistent-hypo');
    expect(guide(now, [event('hypo'), event('in-range', at(14, 10))])?.kind).toBe('hypo');
    expect(guide(now, [event('hypo', at(13, 10))])?.kind).toBe('hypo');
  });

  it('a versão antiga da própria leitura e registros posteriores não contam', () => {
    const now = event('hypo');
    expect(guide(now, [now, event('hypo', at(14, 5))])?.kind).toBe('hypo');
  });

  it('registro atrasado: até 2 horas orienta e pede para medir agora', () => {
    expect(steps(event('hypo'), at(14, 40))).toMatch(/de novo agora/);
    expect(guide(event('hypo'), [], at(16, 1))).toBeUndefined();
  });

  it('3 hipos em 7 dias sugerem o médico; medições seguidas contam uma vez', () => {
    const now = event('hypo');
    expect(guide(now, [event('hypo', at(8, 0, 20)), event('hypo', at(8, 0, 22))])?.doctorAdvice).toMatch(/3 hipos/);
    expect(guide(now, [event('hypo', at(8, 0, 22)), event('hypo', at(8, 15, 22))])?.doctorAdvice).toBeUndefined();
    expect(guide(now, [event('hypo', at(8, 0, 16)), event('hypo', at(8, 0, 22))])?.doctorAdvice).toBeUndefined();
  });

  it('sem valor medido: pede para medir assim que conseguir', () => {
    expect(steps(event('hypo', at(14), false))).toMatch(/assim que conseguir/);
    expect(guide(event('severe-hypo', at(14), false))?.title).toBe('Essa hipo pede atenção');
  });
});

describe('getLatestEvent', () => {
  const reading = { id: 'r', status: 'in-range', timestamp: at(14).toISOString() } as GlucoseReading;
  const episode = (when: Date): HypoEpisode => ({
    id: 'e', timestamp: when.toISOString(), symptoms: ['tremor'], neededHelp: false, meterLow: false,
  });

  it('escolhe o mais recente e prefere a leitura no empate', () => {
    expect(getLatestEvent(reading, episode(at(14, 1)))?.id).toBe('e');
    expect(getLatestEvent(reading, episode(at(14)))?.id).toBe('r');
    expect(getLatestEvent(undefined, episode(at(14)))?.id).toBe('e');
    expect(getLatestEvent(undefined, null)).toBeUndefined();
  });

  it('hipo com desmaio, ajuda ou "Lo" é severa', () => {
    const base = episode(at(14));
    expect(episodeToEvent(base).status).toBe('hypo');
    for (const patch of [{ neededHelp: true }, { meterLow: true }, { symptoms: ['fainting' as const] }]) {
      expect(episodeToEvent({ ...base, ...patch }).status).toBe('severe-hypo');
    }
  });
});
