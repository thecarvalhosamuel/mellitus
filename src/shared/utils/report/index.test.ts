import { DEFAULT_PATTERNS } from '@/shared/constants/defaultPatterns';
import { lightColors } from '@/shared/theme/colors';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import { buildMetrics } from '@/shared/utils/metrics';
import { buildReading } from '@/shared/utils/reading';

import { buildReportHtml, escapeHtml } from '.';

const pattern = {
  ...DEFAULT_PATTERNS[0],
  medicalTeam: { name: 'Drª Helena Campos', crm: 'CRM/SP 148.920', specialty: 'Endocrinologia' },
};
const at = (day: number, h: number) => new Date(2024, 9, day, h, 30).toISOString();
const readings = [
  buildReading('a', { value: 104, context: 'fasting', timestamp: at(24, 7), note: 'Café <com> leite & pão' }, pattern),
  buildReading('b', { value: 188, context: 'post-meal-2h', timestamp: at(22, 20), insulinUnits: 1, isCorrection: true }, pattern),
  buildReading('c', { value: 68, context: 'fasting', timestamp: at(21, 7) }, pattern),
];

const metricsOf = (list: GlucoseReading[], month = 10, skips: SkippedMoment[] = [], episodes: HypoEpisode[] = []) =>
  buildMetrics({
    range: { kind: 'month', from: new Date(2024, month - 1, 1), to: new Date(2024, month, 1) },
    readings: list,
    previousReadings: [],
    skips,
    episodes,
    firstReadingAt: at(1, 7),
    now: new Date(2024, 10, 5),
  });

const html = buildReportHtml({
  patientName: 'Carlos',
  periodLabel: 'Outubro 2024',
  range: { from: new Date(2024, 9, 1), to: new Date(2024, 10, 1) },
  generatedAt: new Date(2024, 9, 24, 12, 0),
  pattern,
  readings,
  metrics: metricsOf(readings),
  colors: lightColors,
});

describe('medições puladas no laudo', () => {
  const skips: SkippedMoment[] = [
    { id: 's1', dateKey: '2024-10-23', context: 'bedtime', note: 'Sem fitas <em casa>', createdAt: new Date(2024, 9, 23, 21, 40).toISOString() },
  ];
  const withSkips = buildReportHtml({
    periodLabel: 'Outubro 2024',
    range: { from: new Date(2024, 9, 1), to: new Date(2024, 10, 1) },
    generatedAt: new Date(2024, 9, 24, 12, 0),
    pattern,
    readings,
    metrics: metricsOf(readings, 10, skips),
    skips,
    colors: lightColors,
  });

  it('lista a pulada com dia, horário, momento e a nota escapada', () => {
    expect(withSkips).toContain('<h2>Medições puladas</h2>');
    expect(withSkips).toContain('23 de Outubro');
    expect(withSkips).toContain('21:40');
    expect(withSkips).toContain('Sem fitas &lt;em casa&gt;');
    expect(withSkips).toMatch(/Medições puladas<\/span><strong>1</);
  });

  it('sem puladas, não mostra a seção', () => {
    expect(html).not.toContain('<h2>Medições puladas</h2>');
  });
});

describe('hipos sem medição no laudo', () => {
  it('lista os sinais com a nota escapada, mesmo sem leituras', () => {
    const episode: HypoEpisode = { id: 'h', timestamp: at(23, 21), symptoms: ['tremor'], neededHelp: false, meterLow: true, note: '<b>rua</b>' };
    const report = buildReportHtml({
      periodLabel: 'Outubro 2024',
      range: { from: new Date(2024, 9, 1), to: new Date(2024, 10, 1) },
      generatedAt: new Date(2024, 9, 24, 12, 0),
      pattern,
      readings: [],
      metrics: metricsOf([], 10, [], [episode]),
      colors: lightColors,
    });
    expect(report).toContain('<h2>Hipos sem medição</h2>');
    expect(report).toContain('Tremor · Aparelho mostrou “Lo”');
    expect(report).toContain('&lt;b&gt;rua&lt;/b&gt;');
    expect(html).not.toContain('<h2>Hipos sem medição</h2>');
  });
});

describe('escapeHtml', () => {
  it('neutraliza HTML vindo do usuário', () => {
    expect(escapeHtml(`<script>"x" & 'y'</script>`)).toBe('&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;');
  });
});

describe('buildReportHtml', () => {
  it('tem cabeçalho, resumo, padrão, médico, curva e tabela', () => {
    expect(html).toContain('Relatório de Glicemia');
    expect(html).toContain('<strong>Carlos</strong> · Outubro 2024');
    expect(html).toContain('Diabetes Comum');
    expect(html).toContain('Drª Helena Campos · CRM/SP 148.920 · Endocrinologia');
    expect(html).toContain('<svg');
    expect(html.split('<h2>Leituras</h2>')[1].match(/<tr>/g)).toHaveLength(4); // cabeçalho + 3 leituras
  });

  it('mostra as leituras em ordem de data, com status, meta e insulina', () => {
    const order = ['21 de Outubro', '22 de Outubro', '24 de Outubro'].map((d) => html.indexOf(d));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).toContain('Hipo Leve');
    expect(html).toContain('Acima da Meta');
    expect(html).toContain('Correção +1 UI');
    expect(html).toContain('máx 180');
  });

  it('escapa a nota do usuário', () => {
    expect(html).toContain('Café &lt;com&gt; leite &amp; pão');
    expect(html).not.toContain('<com>');
  });

  it('métricas ficam entre o padrão e a curva', () => {
    const order = ['Padrão de acompanhamento', 'Métricas', 'Curva glicêmica', 'Leituras'].map((t) => html.indexOf(`<h2>${t}</h2>`));
    expect(order[0]).toBeGreaterThan(0);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('chama de "Leituras no alvo", sem a sigla dos sensores contínuos', () => {
    expect(html).toContain('Leituras no alvo');
    expect(html).not.toMatch(/\bTIR\b/);
  });

  it('não vaza números inválidos', () => {
    expect(html).not.toMatch(/NaN|undefined|Infinity/);
  });

  it('período vazio gera um laudo válido sem tabela', () => {
    const empty = buildReportHtml({
      periodLabel: 'Setembro 2024',
      range: { from: new Date(2024, 8, 1), to: new Date(2024, 9, 1) },
      generatedAt: new Date(2024, 9, 24),
      pattern: DEFAULT_PATTERNS[0],
      readings: [],
      metrics: metricsOf([], 9),
      colors: lightColors,
    });
    expect(empty).toContain('Sem medições no período.');
    expect(empty).not.toContain('<h2>Métricas</h2>');
    expect(empty).not.toContain('<table>');
    expect(empty).not.toMatch(/NaN|undefined/);
  });
});
