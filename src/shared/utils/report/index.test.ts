import { DEFAULT_PATTERNS } from '@/shared/constants/defaultPatterns';
import { lightColors } from '@/shared/theme/colors';
import type { HypoEpisode } from '@/shared/types/hypoEpisode';
import type { GlucoseReading } from '@/shared/types/reading';
import type { SkippedMoment } from '@/shared/types/schedule';
import type { Profile } from '@/shared/types/settings';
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
  profile: { name: 'Carlos' },
  periodLabel: 'Outubro 2024',
  range: { from: new Date(2024, 9, 1), to: new Date(2024, 10, 1) },
  generatedAt: new Date(2024, 9, 24, 12, 0),
  pattern,
  readings,
  metrics: metricsOf(readings),
  colors: lightColors,
});

it('mostra o ano nos dias quando o período passa de um ano para o outro', () => {
  const list = [
    ...readings,
    buildReading('z', { value: 99, context: 'fasting', timestamp: new Date(2023, 9, 24, 7, 30).toISOString() }, pattern),
  ];
  const twoYears = buildReportHtml({
    periodLabel: '1 Out 2023 a 31 Out 2024',
    range: { from: new Date(2023, 9, 1), to: new Date(2024, 10, 1) },
    generatedAt: new Date(2024, 10, 5),
    pattern,
    readings: list,
    metrics: metricsOf(list),
    colors: lightColors,
  });
  expect(twoYears).toContain('<td>24/10/2023</td>');
  expect(twoYears).toContain('<td>24/10/2024</td>');
  expect(html).toContain('<td>24 de Outubro</td>');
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

describe('gestação no laudo', () => {
  const profile: Profile = {
    name: 'Ana',
    sex: 'female',
    diabetesType: 'gestational',
    pregnancy: { dueDate: '2025-02-10' },
  };
  const report = (of: Profile, generatedAt = new Date(2024, 9, 24, 12, 0)) =>
    buildReportHtml({
      profile: of,
      periodLabel: 'Outubro 2024',
      range: { from: new Date(2024, 9, 1), to: new Date(2024, 10, 1) },
      generatedAt,
      pattern,
      readings,
      metrics: metricsOf(readings),
      colors: lightColors,
    });

  it('com o período em andamento, usa o dia em que o laudo foi gerado', () => {
    expect(report(profile)).toContain('<strong>Gestação:</strong> 24 semanas e 3 dias em 24/10/2024 · DPP 10/02/2025</p>');
  });

  it('com o período encerrado, usa o último dia dele, mesmo depois do parto', () => {
    expect(report(profile, new Date(2025, 5, 1))).toContain('25 semanas e 3 dias em 31/10/2024');
  });

  it('avisa quando a DPP é estimada pelas semanas', () => {
    const estimated = { ...profile, pregnancy: { weeks: { count: 24, informedOn: '2024-10-24' } } };
    expect(report(estimated)).toContain('24 semanas em 24/10/2024 · DPP estimada 13/02/2025');
  });

  it('não aparece sem gestação, com outro tipo de diabetes ou antes de ela começar', () => {
    expect(html).not.toContain('Gestação:');
    expect(report({ ...profile, diabetesType: 'type-2' })).not.toContain('Gestação:');
    expect(report({ ...profile, pregnancy: { dueDate: '2026-02-10' } })).not.toContain('Gestação:');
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
