# Tab Métricas — plano de implementação

**Objetivo:** criar a tab Métricas com 5 blocos e levar os mesmos números ao PDF e à planilha completos.

**Especificação:** [`2026-12-22-metrics-tab-design.md`](../specs/2026-12-22-metrics-tab-design.md)

**Arquitetura:** `buildMetrics` (função pura) recebe leituras e puladas e devolve números. A tela, o PDF e a planilha só formatam esse resultado. O store carrega os dados pelos repositórios.

**Branch:** `feat/metricas`, a partir de `feat/inicio-em-grupos`.

## Regras para todas as etapas

- Nas etapas de lógica: escrever o teste, ver falhar, implementar, ver passar.
- Ao fim de cada etapa: `npx tsc --noEmit`, `npx jest` e `npx eslint src` sem erros.
- Um commit por etapa, com a mensagem indicada.
- Seguir o `CLAUDE.md`: pasta com `index.tsx`, componentes sem store, sem hex, textos em pt-BR.
- Sem bibliotecas novas e sem migration.

## Mapa de arquivos

| Ação | Arquivo |
|---|---|
| Criar | `src/shared/constants/metrics/index.ts` |
| Criar | `src/shared/types/metrics/index.ts` |
| Criar | `src/shared/utils/mealEffect/index.ts` e teste |
| Criar | `src/shared/utils/metrics/index.ts`, `format.ts` e teste |
| Criar | `src/shared/utils/report/metrics.ts` e `escapeHtml.ts` |
| Criar | `src/stores/metrics/index.ts` |
| Criar | `src/screens/metrics/…` e `src/app/(tabs)/metrics/index.tsx` |
| Alterar | `src/shared/utils/comparison`, `report`, `spreadsheet` e testes |
| Alterar | `src/services/export/xlsx/index.ts` e `workbook.test.ts` |
| Alterar | `src/shared/hooks/useExportFlow`, `useReminderSync`, `reloadAppData` |
| Alterar | `src/database/repositories/readings/index.ts` e `src/database/index.test.ts` |
| Alterar | `src/app/(tabs)/_layout.tsx`, `src/app/_layout.tsx` |
| Alterar | `src/screens/home/index.tsx`, `glucoseCurveSection`, `exportMenuSheet`, `timeInRangeBar` |
| Remover | `src/stores/comparison`, `src/screens/comparePeriods`, `src/app/comparePeriods` |

---

## Etapa 1 — Períodos e comparação

**Arquivos:** `types/metrics`, `constants/metrics`, `utils/comparison` e teste.

O intervalo precisa dizer se é um **mês** ou **dias corridos**. No dia 14, "14 dias" e "Este mês" têm as mesmas datas, mas períodos anteriores diferentes.

```ts
// types/metrics
export type MetricsPeriod = 'last-7' | 'last-14' | 'last-30' | 'last-90' | 'current-month';
/** Intervalo local [from, to). */
export type DateRange = { from: Date; to: Date };
export type MetricsRange = DateRange & { kind: 'rolling' | 'month' };

// constants/metrics
/** Abaixo disso, médias e porcentagens viram "poucas medições". */
export const MIN_SAMPLE = 3;
/** Intervalo aceito entre o pré e o pós, em minutos (limites incluídos). */
export const MEAL_PAIR_MINUTES = { min: 30, max: 180 } as const;
```

```ts
// utils/comparison
const DAYS: Record<Exclude<MetricsPeriod, 'current-month'>, number> = {
  'last-7': 7, 'last-14': 14, 'last-30': 30, 'last-90': 90,
};
const tomorrowOf = (now: Date) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

export function getMetricsRange(period: MetricsPeriod, now = new Date()): MetricsRange {
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const to = tomorrowOf(now);
  if (period === 'current-month') return { kind: 'month', from: new Date(y, m, 1), to };
  return { kind: 'rolling', from: new Date(y, m, d + 1 - DAYS[period]), to };
}

/** Corta o que passa de hoje. */
export function clampRange(range: MetricsRange, now = new Date()): MetricsRange {
  const tomorrow = tomorrowOf(now);
  return range.to > tomorrow ? { ...range, to: tomorrow } : range;
}

export function getPreviousRange(range: MetricsRange, now = new Date()): MetricsRange {
  const { from, to } = clampRange(range, now);
  const [y, m] = [from.getFullYear(), from.getMonth()];
  if (range.kind === 'month') {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const closed = new Date(y, m + 1, 1) <= today;
    const days = daysBetween(toDateKey(from), toDateKey(to));
    const lastDay = new Date(y, m, 0).getDate();
    const previousTo = closed ? from : new Date(y, m - 1, Math.min(days, lastDay) + 1);
    return { kind: 'month', from: new Date(y, m - 1, 1), to: previousTo };
  }
  const days = daysBetween(toDateKey(from), toDateKey(to));
  return { kind: 'rolling', from: new Date(y, m, from.getDate() - days), to: from };
}
```

`buildComparisonRows` ganha as linhas `cv`, `min` e `max`, nesta ordem: `tir`, `mean`, `sd`, `cv`, `min`, `max`, `hypos`, `count`. Com amostra menor que `MIN_SAMPLE`, `tir` (base `tirCount`), `mean`, `sd` e `cv` (base `count`) mostram "poucas medições", sem diferença. Período vazio continua "—".

**Testes:**

- [x] 7, 14, 30 e 90 dias, com virada de ano
- [x] mês em andamento, janeiro → dezembro e 31 de março → fevereiro inteiro
- [x] fevereiro encerrado → janeiro inteiro
- [x] dia 14: "14 dias" e "Este mês" com anteriores diferentes
- [x] intervalo que passa de hoje é cortado
- [x] comparação com 2 e 3 leituras, e com 3 leituras das quais 2 têm meta
- [x] ajustar os testes atuais, que usam 1 ou 2 leituras

`getComparisonRanges`, `COMPARISON_PERIODS` e `rankMoments` ficam até a Etapa 5, para o app continuar compilando.

**Commit:** `feat: períodos e comparação da tab Métricas`

---

## Etapa 2 — Efeito das refeições

**Arquivos:** `utils/mealEffect` e teste.

```ts
// types/metrics
export type MealGroup = 'one-hour' | 'two-hours' | 'dinner';
export type MealEffect = { group: MealGroup; pairs: number; mean: number; min: number; max: number };
```

```ts
const RULES: { group: MealGroup; post: MealContext; pre: MealContext[] }[] = [
  { group: 'one-hour', post: 'post-meal-1h', pre: ['fasting', 'pre-meal', 'pre-dinner'] },
  { group: 'two-hours', post: 'post-meal-2h', pre: ['fasting', 'pre-meal', 'pre-dinner'] },
  { group: 'dinner', post: 'post-dinner', pre: ['pre-meal', 'pre-dinner'] },
];

export function computeMealEffects(readings: GlucoseReading[]): MealEffect[] {
  const sorted = [...readings].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  return RULES.flatMap(({ group, post, pre }) => {
    const deltas = sorted
      .filter((r) => r.context === post)
      .flatMap((after) => {
        const before = sorted.findLast((r) => {
          const minutes = (Date.parse(after.timestamp) - Date.parse(r.timestamp)) / 60_000;
          return pre.includes(r.context) && minutes >= MEAL_PAIR_MINUTES.min && minutes <= MEAL_PAIR_MINUTES.max;
        });
        return before ? [after.value - before.value] : [];
      });
    if (deltas.length === 0) return [];
    const mean = deltas.reduce((sum, d) => sum + d, 0) / deltas.length;
    return [{ group, pairs: deltas.length, mean, min: Math.min(...deltas), max: Math.max(...deltas) }];
  });
}
```

Se o TypeScript não reconhecer `findLast`, usar `filter(...).at(-1)`, sem mudar o `tsconfig`.

**Testes:**

- [x] 29, 30, 180 e 181 minutos
- [x] dois pré na janela: vale o mais próximo
- [x] um pré com pós de 1h e de 2h
- [x] jejum vale para 1h e 2h, mas não para o jantar
- [x] pós sem pré e lista vazia
- [x] variação negativa
- [x] par que atravessa a meia-noite

**Commit:** `feat: variação da glicemia entre antes e depois da refeição`

---

## Etapa 3 — `buildMetrics`

**Arquivos:** `types/metrics`, `utils/metrics/index.ts`, `utils/metrics/format.ts` e teste.

```ts
export type MomentMetric = {
  context: MealContext;
  stats: PeriodStats;
  /** Fração fora da meta; null sem leituras com meta. */
  outsideShare: number | null;
  /** null quando o período anterior não tem a amostra mínima. */
  previousOutsideShare: number | null;
};
export type MomentCount = { context: MealContext; count: number };
export type MetricsInput = {
  range: MetricsRange;
  readings: GlucoseReading[];
  previousReadings: GlucoseReading[];
  skips: SkippedMoment[];
  /** Leitura mais antiga do app (ISO). */
  firstReadingAt: string | null;
  now: Date;
};
export type Metrics = {
  range: MetricsRange;
  previousRange: MetricsRange;
  stats: PeriodStats;
  previousStats: PeriodStats;
  moments: MomentMetric[];
  events: {
    severeHypo: number; hypo: number; severeHyper: number;
    hypoMoments: MomentCount[]; hyperMoments: MomentCount[];
    lastHypo: GlucoseReading | null; lastHyper: GlucoseReading | null;
  };
  meals: MealEffect[];
  regularity: {
    daysWithReadings: number; totalDays: number;
    perDay: number | null;
    /** Da mais recente para a mais antiga. */
    skips: SkippedMoment[];
  };
};
export function buildMetrics(input: MetricsInput): Metrics;
```

Regras de implementação:

- `range = clampRange(input.range, now)`; descartar leituras fora de `[from, to)`.
- **Momentos:** percorrer `MEAL_CONTEXTS` e manter os que têm leitura. Ordenar por faixa (`tirCount >= 3` → `1–2` → `0`), depois por `outsideShare` decrescente e por quantidade fora da meta decrescente.
- **Eventos:** hipo = `severe-hypo` + `hypo`; hiper = `severe-hyper`. Momentos em ordem decrescente de contagem.
- **Regularidade:** início = o mais recente entre `range.from` e o dia de `firstReadingAt`. `totalDays = max(0, daysBetween(início, to))`. `perDay` é `null` com zero dias.

`format.ts` centraliza os textos usados na tela, no PDF e na planilha:

```ts
export const FEW_READINGS = 'poucas medições';
export const formatSample = (value: number | null, sample: number, format: (n: number) => string) =>
  value === null || sample === 0 ? '—' : sample < MIN_SAMPLE ? FEW_READINGS : format(value);
/** 42 → "+42"; −8 → "−8"; 0 → "0". */
export function formatChange(value: number): string {
  const n = Math.round(value);
  return n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0';
}
export const MEAL_GROUP_LABELS: Record<MealGroup, string> = {
  'one-hour': '1h após a refeição', 'two-hours': '2h após a refeição', dinner: 'Após o jantar',
};
export const METRICS_NOTES = [
  'Médias e porcentagens aparecem a partir de 3 medições.',
  'Hipos e hipers contam medições, não episódios: medir de novo na mesma ocorrência conta outra vez.',
  'Pares formados pelo horário das medições, de 30 min a 3 h entre o pré e o pós.',
];
```

**Testes:**

- [x] ordem dos momentos: % fora, empate, amostra pequena, sem meta e 100% no alvo
- [x] hipo em momento sem meta entra nos eventos
- [x] última hipo e última hiper; período sem ocorrências
- [x] uso iniciado no meio do período
- [x] duas leituras no mesmo dia contam um dia
- [x] só puladas, sem nenhuma leitura no app
- [x] mês em andamento não conta dias futuros
- [x] `formatSample` com 0, 2 e 3; `formatChange` com os três sinais

**Commit:** `feat: cálculo das métricas do período`

---

## Etapa 4 — Repositório e store

**Arquivos:** `repositories/readings`, `stores/metrics` e testes de banco e stores.

```ts
/** Data da leitura mais antiga (ISO), ou null sem leituras. */
async getFirstTimestamp(): Promise<string | null> {
  const row = await getDatabase().getFirstAsync<{ first: string | null }>(
    'SELECT MIN(measured_at) AS first FROM readings', []);
  return row?.first ?? null;
}
```

```ts
type MetricsState = {
  period: MetricsPeriod;            // inicial: 'last-30'
  data: MetricsInput | null;
  failed: boolean;
  setPeriod(period: MetricsPeriod): Promise<void>;
  reload(): Promise<void>;
  clear(): void;
  /** Entrada das métricas de qualquer intervalo, sem mexer no estado (exportação). */
  fetchRange(range: MetricsRange, loaded?: { readings: GlucoseReading[]; skips: SkippedMoment[] }): Promise<MetricsInput>;
};
```

- `fetchRange` usa um único `now`, lê em paralelo o período atual (se não veio em `loaded`), o anterior, as puladas e `getFirstTimestamp`.
- `reload` mantém a proteção atual: resposta de período antigo é descartada.
- Trocar de período limpa `data`; recarregar por foco mantém os dados na tela.

**Testes:**

- [x] primeira leitura com o banco vazio e com leituras fora de ordem
- [x] atual e anterior separados; puladas só do período
- [x] erro marca `failed` e limpa `data`
- [x] troca de período durante a carga
- [x] `fetchRange` não altera o estado e aproveita `loaded`

O store antigo continua até a Etapa 5.

**Commit:** `feat: carregar os dados da tab Métricas`

---

## Etapa 5 — Tela e navegação

```
src/screens/metrics/
├── index.tsx
├── useMetrics.ts
└── components/
    ├── metricsHeader/          # título, FilterChips, Exportar (Etapa 7)
    ├── summaryCard/            # % no alvo, meta, TimeInRangeBar, total
    ├── comparisonCard/         # movido de comparePeriods
    ├── momentsCard/
    │   └── components/momentMetricRow/
    ├── eventsCard/
    ├── mealEffectCard/
    └── regularityCard/
```

- [x] `useMetrics`: recarrega no foco e devolve `buildMetrics(data)` com `useMemo`, as linhas da comparação e os rótulos de data. Erro mostra toast.
- [x] `MetricsScreen`: só compõe os cards e trata os quatro estados da seção 5 da especificação.
- [x] `summaryCard`: abaixo da amostra mínima, mostra "poucas medições" e esconde a barra.
- [x] `momentMetricRow`: ícone, momento, média, mín–máx, barra, nº de medições e % fora no período anterior. "Sem meta" no lugar da barra quando `tirCount` é 0.
- [x] `eventsCard`: crimson só nas contagens maiores que zero. Com zero nas três, mostra o texto de sem ocorrências.
- [x] `mealEffectCard`: a variação usa cor neutra; mostra o texto fixo sobre os pares.
- [x] `regularityCard`: "18 de 30 dias", medições por dia, total de puladas e as 3 anotações mais recentes.
- [x] Cada linha é lida como um único elemento, com `accessibilityLabel` completo.
- [x] Aba `metrics/index` (`title: 'Métricas'`, `subtitle: 'Métricas E Tendências'`, ícone `insights`) entre Histórico e Metas.
- [x] Início: `onCompare` vira `onSeeMetrics`; botão "Ver métricas", que chama `router.navigate('/metrics')`.
- [x] `TimeInRangeBar`: "Tempo no alvo" vira "Leituras no alvo" no rótulo de acessibilidade.
- [x] `reloadAppData` usa o novo store.
- [x] Remover `screens/comparePeriods`, `app/comparePeriods`, o `Stack.Screen`, `stores/comparison`, `getComparisonRanges`, `COMPARISON_PERIODS`, `rankMoments` e seus testes.
- [x] `grep -rn "comparePeriods\|useComparisonStore\|rankMoments" src` sem resultados.

**Commit:** `feat: tab Métricas no lugar de Comparar períodos`

---

## Etapa 6 — PDF e planilha

**PDF**

- [x] `escapeHtml` continua em `report/index.ts`: a seção nova só tem números e rótulos fixos, sem texto do usuário.
- [x] `ReportInput` recebe `metrics: Metrics`. O resumo usa `metrics.stats`, para respeitar o mesmo corte de datas da tela.
- [x] Resumo: "Leituras no alvo", CV, amostra mínima e a tabela Atual × Anterior de `buildComparisonRows`.
- [x] `buildMetricsSection(metrics, colors)`: momentos, hipos e hipers, refeições, regularidade e `METRICS_NOTES`, entre "Padrão de acompanhamento" e "Curva glicêmica".

**Planilha**

- [x] `buildMetricsRows(metrics): SpreadsheetCell[][]`, com um título por bloco. Médias arredondadas para inteiro e porcentagens como número inteiro, com "%" no cabeçalho.
- [x] `shareReadingsSpreadsheet` recebe `metricsRows`. Ordem das abas: Leituras · Métricas · Medições puladas (se houver).

**Exportação**

- [x] `shareMonthlyReport` vira `sharePeriodReport(period, loaded?, version?)`, com `period: { range: MetricsRange; label; fileKey }`. `shareSpreadsheet` recebe o mesmo tipo.
- [x] `monthPeriod(ref)` usa `kind: 'month'`; a semana do lembrete usa `kind: 'rolling'`. Os nomes dos arquivos atuais não mudam.
- [x] Atualizar `useReportExport` e `useReminderSync`.
- [x] Menu Exportar: "Com métricas, curva e leituras".

**Testes:**

- [x] a mesma `Metrics` gera os mesmos valores no PDF e na planilha
- [x] a seção vem antes da curva
- [x] "TIR" não aparece no HTML
- [x] anotação de pulada escapada na seção de puladas; a seção nova só mostra o total
- [x] amostra pequena nos dois arquivos
- [x] leituras na primeira aba; `readSpreadsheet` lê o arquivo exportado
- [x] versões resumidas sem mudança

**Commit:** `feat: métricas no laudo PDF e na planilha`

---

## Etapa 7 — Exportar pela tab

- [x] Mover `sheetOption` de `screens/history/components` para `src/components/ui`, porque passa a ser usado em duas telas.
- [x] `metricsExportSheet`: PDF e Planilha do período escolhido, só na versão completa.
- [x] `useMetricsExport`: usa `useExportFlow` e as leituras já carregadas. Rótulo de `formatDateRange` e chave `AAAA-MM-DD_AAAA-MM-DD`, com o último dia incluído.
- [x] Botão com estado de carregamento; oculto sem leituras nem puladas.
- [x] Teste da chave do arquivo na virada de ano.

**Commit:** `feat: exportar o período escolhido na tab Métricas`

---

## Etapa 8 — Verificação e documentação

- [x] `npx tsc --noEmit`, `npx jest` e `npx eslint src`.
- [x] Navegador, com dados fictícios: 30 e 7 dias, período vazio, só puladas, poucas medições e erro.
- [x] Navegador: temas claro e escuro, 375 e 320 px, 5 abas sem corte.
- [x] PDF e planilha com os mesmos números (teste automatizado) e planilha reimportável (teste automatizado).
- [x] `DESIGN.md` e `ROADMAP.md`.

**Pendente, no celular:**

- [ ] Tab Métricas nos 5 períodos, com os dados reais.
- [ ] Menu Exportar com fundo e cores do tema (na web aparece sem cor, também no Histórico).
- [ ] Gerar e compartilhar PDF e planilha pela tab e pelo Histórico; conferir quebras de página e abrir no Excel ou Google Planilhas.
- [ ] Importar de volta a planilha exportada: tudo deve aparecer como duplicado.
- [ ] Tocar num lembrete de exportação semanal e num mensal.
- [ ] Fonte do sistema no máximo: abas, comparação e contagem de hipos legíveis.
- [ ] TalkBack ou VoiceOver: cada linha lida como um item só.

**Commit:** `docs: registrar a tab Métricas`

## Riscos

| Risco | Como tratar |
|---|---|
| Cinco abas apertadas em tela pequena | Conferir já na Etapa 5, antes dos arquivos |
| PDF de 90 dias longo | As métricas vêm antes da tabela de leituras |
| Tabelas largas no PDF | Conferir em A4 com todos os momentos preenchidos |
| Regras clínicas ainda não validadas | Valores isolados em `constants/metrics` e em `mealEffect` |
