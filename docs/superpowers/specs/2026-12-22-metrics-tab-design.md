# Tab Métricas — especificação

Data: 22/12/2026 · Situação: desenho aprovado, aguardando revisão deste texto

## 1. Objetivo

Reunir numa tab as métricas que ajudam a pessoa a entender a própria glicemia e o médico a ler o período. Os mesmos números saem no PDF e na planilha.

**Pronto quando:**

- a tab mostra os 5 blocos para o período escolhido;
- o PDF e a planilha completos trazem as mesmas métricas, com os mesmos valores da tela para o mesmo período;
- a tela "Comparar períodos" foi incorporada e removida;
- `npx tsc --noEmit` e os testes passam.

**Não muda:** esquema do banco, dependências, valores clínicos padrão e versões resumidas do PDF e da planilha.

## 2. Navegação

- Ordem das abas: Início · Histórico · **Métricas** · Metas · Ajustes.
- Rota `/metrics` em `src/app/(tabs)/metrics/index.tsx`, que só reexporta `MetricsScreen`.
- Saem a rota `/comparePeriods`, o seu registro em `src/app/_layout.tsx` e a pasta `src/screens/comparePeriods`.
- No card Curva Glicêmica do Início, "Comparar períodos" vira **"Ver métricas"** e abre a tab.
- Conferir as 5 abas em tela de 320 px e com fonte do sistema ampliada: rótulos sem corte e alvos de toque ≥ 44.

## 3. Período

Opções: 7 dias · 14 dias · **30 dias (inicial)** · 90 dias · Este mês. Todas terminam hoje e usam o horário local, em intervalos `[from, to)`.

O período anterior serve de comparação:

| Período atual | Período anterior |
|---|---|
| Últimos N dias | Os N dias imediatamente antes |
| Mês em andamento | Mesmos dias do mês passado (1 a 22 contra 1 a 22); se ele for mais curto, vale inteiro |
| Mês encerrado (exportação do Histórico) | Mês anterior inteiro |
| Semana do lembrete de planilha | Os 7 dias imediatamente antes |

Quando o intervalo vai além de hoje, os cálculos param no fim de hoje.

## 4. Blocos e regras

### Regras gerais

- **Status gravado:** vale o status de cada leitura, sem reclassificar pela meta atual.
- **% no alvo:** leituras `in-range` / leituras com meta. As `no-target` ficam fora da porcentagem, mas entram em média, desvio, CV, mínima e máxima.
- **Amostra mínima: 3.** Abaixo disso, médias, desvio, CV e porcentagens dão lugar a "poucas medições". A base é a de cada conta: leituras com meta para % no alvo, todas as leituras para média, desvio e CV, e pares para a variação das refeições. Contagens, mínima e máxima sempre aparecem.
- **Tom:** o texto descreve o que aconteceu e nunca sugere conduta. Só a diferença da % no alvo recebe cor de melhora ou piora.
- **Direção:** abaixo e acima sempre com texto ou seta, nunca só com cor.

### 4.1 Resumo

- % no alvo em destaque, meta de `TIR_GOAL`, `TimeInRangeBar` e total de medições.
- Tabela Atual × Anterior, com as datas de cada lado: No alvo, Média, Variabilidade (desvio), CV, Mínima, Máxima, Hipos e Medições.
- CV = desvio ÷ média, em porcentagem e sem faixa de referência.
- Sem leituras no período anterior, a coluna mostra "—" e não há diferença.

### 4.2 Por momento do dia

Uma linha para cada momento com leitura no período: média, mín–máx, % abaixo/no alvo/acima, nº de medições e % fora da meta no período anterior.

Ordem:

1. momentos com 3 ou mais leituras com meta, da maior para a menor % fora; no empate, mais leituras fora primeiro;
2. momentos com 1 ou 2 leituras com meta;
3. momentos só com leituras sem meta, com o texto "Sem meta" no lugar da barra.

Esta lista substitui o ranking atual e inclui também os momentos com 100% no alvo.

### 4.3 Hipos e hipers

- Contagem de `severe-hypo`, `hypo` e `severe-hyper`, com os rótulos de `GLUCOSE_STATUS`.
- Momentos em que ocorreram, do mais ao menos frequente, separados entre hipo e hiper.
- Data, hora e valor da última hipo e da última hiper **do período**.
- Conta **leituras, não episódios**; a tela e os arquivos dizem isso.
- Sem ocorrências: "Nenhuma hipo ou hiper registrada neste período."

### 4.4 Efeito das refeições

Variação = pós − pré, em mg/dL.

| Grupo | Leitura pós | Pré aceito |
|---|---|---|
| 1h após | `post-meal-1h` | `fasting`, `pre-meal`, `pre-dinner` |
| 2h após | `post-meal-2h` | `fasting`, `pre-meal`, `pre-dinner` |
| Jantar | `post-dinner` | `pre-meal`, `pre-dinner` |

- O pré é a leitura aceita **mais próxima antes** do pós, com intervalo de 30 min a 3 h, incluindo os dois limites.
- O mesmo pré pode formar par com o pós de 1h e o de 2h. Cada pós forma no máximo um par.
- As duas leituras precisam estar no período; sem pré na janela, o pós fica fora.
- Cada grupo mostra variação média com sinal, menor e maior variação e nº de pares. Grupos sem par não aparecem.
- Texto fixo: "Pares formados pelo horário das medições, de 30 min a 3 h entre o pré e o pós."
- Sem nenhum par: explicar que é preciso medir antes e depois da refeição.

### 4.5 Regularidade

- **Dias com registro:** "18 de 30 dias". O total começa no primeiro dia do período ou no dia da leitura mais antiga do app, o que for mais recente, e termina hoje ou no fim do período.
- **Medições por dia:** medições ÷ esse mesmo total de dias, com uma casa decimal.
- **Puladas:** total e até 3 anotações mais recentes, com data e momento. No PDF e na planilha completos, a lista inteira continua na seção que já existe.
- Não há % da rotina cumprida, porque o app só guarda a rotina atual.

## 5. Tela

De cima para baixo: seletor de período (`FilterChips`), botão Exportar e um card por bloco.

| Estado | O que aparece |
|---|---|
| Carregando | Indicador de atividade |
| Erro | "Não foi possível carregar", com "Tentar de novo" |
| Sem leituras, com puladas | Aviso de período sem medições, bloco Regularidade e Exportar |
| Sem leituras nem puladas | Aviso de período sem medições; sem Exportar |

Trocar de período durante a carga descarta a resposta antiga. A tab recarrega ao ganhar foco.

## 6. Exportação

- **Na tab:** o botão abre as opções PDF e Planilha, sempre na versão completa e no período escolhido.
- **No Histórico e nos lembretes:** as versões completas passam a incluir as métricas.
- **PDF:** a seção "Métricas" entra depois de "Padrão de acompanhamento" e antes de "Curva glicêmica", com os blocos 4.2 a 4.5. O "Resumo do período" existente passa a conter o bloco 4.1.
- **Planilha:** a aba "Métricas" vem **depois** da aba de leituras, que segue em primeiro lugar e reimportável. Números vão como número; "poucas medições" vai como texto.
- **Notas metodológicas:** amostra mínima, contagem por leitura e formação dos pares aparecem nos dois arquivos.
- **Rótulo:** "No alvo (TIR)" vira **"Leituras no alvo"** no PDF. No menu Exportar, "Com curva, médias e TIR" vira "Com métricas, curva e leituras". A barra passa a ser lida como "Leituras no alvo". A simulação em Metas não muda.
- **Arquivos da tab:** `mellitus-laudo-AAAA-MM-DD_AAAA-MM-DD.pdf` e `mellitus-leituras-AAAA-MM-DD_AAAA-MM-DD.xlsx`, com o primeiro e o último dia incluídos.
- **Segurança:** as anotações continuam passando por `escapeHtml`, e os arquivos temporários continuam apagados depois do compartilhamento.

## 7. Código

```
MetricsScreen → useMetrics → store metrics → repositórios → SQLite
                     ↓
              buildMetrics (puro) → tela · PDF · planilha
```

| Unidade | Responsabilidade |
|---|---|
| `shared/utils/metrics` | `buildMetrics(input)`: recebe leituras atuais e anteriores, puladas, intervalos, data da primeira leitura e `now`; devolve os 5 blocos em números, sem texto formatado |
| `shared/utils/mealEffect` | Formação dos pares e variação por grupo |
| `shared/utils/comparison` | Intervalos e linhas Atual × Anterior; ganha os novos períodos, CV, mínima, máxima e amostra mínima. `rankMoments` sai |
| `shared/utils/report/metrics` | HTML da seção Métricas |
| `shared/utils/spreadsheet` | `buildMetricsRows` |
| `stores/metrics` | Substitui `stores/comparison`; carrega os dois períodos, as puladas e a data da primeira leitura |
| `readingsRepository.getFirstTimestamp` | Data da leitura mais antiga, ou `null` |
| `useExportFlow` | `shareMonthlyReport` vira `sharePeriodReport`, que aceita qualquer intervalo; carrega o que falta para as métricas |
| `screens/metrics` | Tela, `useMetrics` e um componente por bloco em `components/` |

- `reloadAppData` limpa o novo store depois de restaurar um backup ou apagar os dados.
- Os componentes de comparação que continuam em uso mudam para `screens/metrics/components`.
- 90 dias com o período anterior carregam 180 dias sob demanda, só enquanto a tab precisa deles.

## 8. Testes

- **Pares:** limites de 30 min e 3 h, pré mais próximo, um pré com pós de 1h e 2h, jejum como pré, jantar e pós sem pré.
- **Amostra:** 2 e 3 leituras, e 2 e 3 pares.
- **Momentos:** ordem, empate, sem meta e 100% no alvo.
- **Hipos e hipers:** contagem por gravidade, última ocorrência e hipo em momento sem meta.
- **Regularidade:** início do uso no meio do período, dia sem registro, mês em andamento e só puladas.
- **Períodos:** 14 e 90 dias, virada de mês e de ano, mês passado mais curto e mês encerrado.
- **Arquivos:** valores do PDF e da planilha iguais aos de `buildMetrics`; anotação com HTML escapada; leituras na primeira aba e arquivo reimportável.
- **Store:** troca de período durante a carga, erro e limpeza.
- **Manual:** temas claro e escuro, 320 px, fonte ampliada, leitor de tela e abertura do PDF e da planilha no aparelho.

## 9. Documentação

Atualizar `DESIGN.md` (rotas, abas, seção 5.7, regras em 6.1 e exportação em 13.7) e `ROADMAP.md` (a comparação no laudo sai da lista de sugestões).

## 10. Fora do escopo

- HbA1c estimada ou de laboratório
- Totais de insulina
- % da rotina cumprida
- Nota única de controle
- Período personalizado
- Mapa de calor

## 11. Validação profissional pendente

- Janela de 30 min a 3 h entre pré e pós
- Jejum aceito como pré-refeição
- Mínimo de 3 medições ou pares
- Meta de 70% aplicada a leituras de ponta de dedo (já existe no app)
