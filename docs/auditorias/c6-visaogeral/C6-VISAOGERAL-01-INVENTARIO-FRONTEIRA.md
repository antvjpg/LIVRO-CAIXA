# C6-VISAOGERAL-01 — INVENTÁRIO FUNCIONAL E FRONTEIRA DE INTEGRAÇÃO

> **Nota histórica (2026-11-28/29, recorte C6 Visão Geral):** `Visão Geral`/`#viewDashboard`/`#viewDash` referem-se ao estado da época; confirmar nomenclatura/estrutura atual antes de reutilizar (AGENTS.md §2/§45).

> **Classificação:** inventário técnico e auditoria somente leitura. Não é redesign, não é aprovação independente e não autoriza implementação.
> **Data do recorte:** 2026-11-28.

## 1. Identificação

| Campo | Valor |
|---|---|
| Repositório | `LIVRO-CAIXA` |
| Branch examinada | `feat/app-layout-redesign` |
| Commit do código examinado | `8d1c788fccb275a81eccf02cbe293cf0e5aff8d9` (`docs(c6): corrige dossie final e metadados da run`) |
| Commit de publicação documental auditado | `ac363fd27063d42f8deef899e3592339b6d3a73c` (`docs(c6): inventaria Visao Geral e Dashboard`) |
| Working tree no início | limpo |
| Working tree ao final desta entrega | somente os documentos desta entrega |
| Unidade | C6 — Visão Geral + Dashboard |
| Indicador | C6-VISAOGERAL-01 |
| Escopo | `viewDashboard` (`#viewDashboard`) + `viewDash` (`#viewDash`) e suas fronteiras com `viewInicio` |
| Fora de escopo | redesign visual, regras financeiras, C.O.D.E., alteração da Início, merge, release, deploy, outra aba |
| Critério de aceite interno | inventário completo com evidências verificáveis; fronteira de preservação explicitada; nenhuma alteração funcional/visual |
| Estado | **ENTREGUE PARA REVISÃO INDEPENDENTE DO CHATGPT** |

### Decisões já aprovadas pelo usuário e preservadas

1. A aba **Início está encerrada**; nada desta etapa reabre o que foi aprovado.
2. **Visão Geral + Dashboard são uma única unidade**, mas sem refatoração gigantesca.
3. Responsabilidades: **OpenCode** executa implementação e documentação; **ChatGPT** executa auditoria técnica independente e emite parecer; **Usuário** decide a aprovação da etapa.
4. O próximo marco é C6-VISAOGERAL-02 — filtros e contexto de consulta — somente após aprovação desta entrega.

---

## 2. Resumo executivo

### Fatos observados

- `#viewDash` e `#viewDashboard` são **views distintas**, não aliases. `switchTab('dash')` ativa `#viewDash` e chama `renderDashboardTab()`; `switchTab('dashboard')` ativa `#viewDashboard` e chama `renderAdvancedDashboard()` (`js/99-init.js:441-454`).
- `renderAdvancedDashboard()` (`js/20-dashboard.js:81`) não pertence apenas à Visão Geral: ela escreve simultaneamente em `#advancedDashboard`, `#cashflowMiniSummary`, `#dashboardNextPayment` e em hosts da Início (`js/20-dashboard.js:82-87, 180-211`).
- `renderDashboardTab()` (`js/20-dashboard.js:1744`) compõe o dashboard analítico a partir de `buildDashboardSummary()` (`js/20-dashboard.js:1108`) e chama oito seções + `dashRenderFlowChart()` (`:1752-1761`).
- Não existe terceiro renderizador financeiro ativo. Há reuso intenso de helpers e fontes de verdade; a duplicação é de apresentação/escopo, não de cores financeiras centrais.
- O sistema de filtros não é unificado: `dashFilters` é o estado do dash, `viewPeriod` atende Livro-Caixa/Investimentos/Caixinhas, `#panelFiltros` atende o Caixa e `billTitularFilter`/`billsStatusFilter` atendem contas a pagar.
- **Estado no inventário:** `DASH_PERIODS` declara 7 dias, 30 dias, 3 meses, 6 meses e 1 ano (`js/99-init.js:765-771`), mas a barra do dash expõe apenas 7d, 30d, 6m, 1y e personalizado (`index.html:299-303`). O período `3m` existe no estado e é alcançável pelo seletor da Início (`index.html:251-255`), mas não tem botão na aba `dash`. **Superado na C6-VISAOGERAL-02:** o botão `3m` foi incluído na barra compartilhada.
- Existem dois scores de saúde 0–100, ambos usando `dashFinanceScore()` com componentes diferentes: o da Visão Geral/Início (`js/20-dashboard.js:113-117`) e o do dash (`js/20-dashboard.js:1152`, componentes em `:998-1026`).
- `s.insights` é calculado em `buildDashboardSummary()` (`js/20-dashboard.js:1210`) e não é consumido por nenhum renderizador; avisos são calculados novamente por `renderNotifications()` (`js/18-render-core.js:1034`).
- Quatro apresentações de orçamento leem as mesmas funções `budgetFor()`/`budgetSpent()` (`js/18-render-core.js:3354,3363`): Visão Geral, dash, Início e formulário de preferências.

### Interpretação

- A fronteira mais sensível não é a separação entre `viewDash` e `viewDashboard`, mas o acoplamento entre `renderAdvancedDashboard()` e a Início.
- A integração futura deve começar pelo **contexto de consulta** (período/conta), porque hoje há escopos diferentes convivendo na mesma tela e um estado de período escrito pela Início.
- Substituir `renderAdvancedDashboard()` sem contrato explícito quebraria a Início. A preservação deve ser por equivalência observável, não por reescrita.

---

## 3. Metodologia e evidências

### Procedimentos executados

- `git status --short`, `git branch --show-current` e `git rev-parse HEAD`.
- Inspeção estática de `index.html`, `js/00-bootstrap.js`, `js/18-render-core.js`, `js/20-dashboard.js`, `js/24-automation-render.js`, `js/99-init.js`, `js/legacy/patches.js`, `js/domain/card-engine-v3-combined.js`, `js/domain/financial-client.js`, `style/features.css` e `style/dashboard-chat.css`.
- Buscas com `grep -R -n` (as ferramentas `glob`/`grep` falharam com `ripgrep execution failed`; `rg` não está disponível no ambiente).
- Confronto com documentação vigente:
  - `docs/arquitetura/navegacao/ESPECIFICACAO-NAVEGACAO.md:22-27, 62-88`;
  - `AUDIT_DOCUMENTATION_REPORT.md:2743-2788, 2813-2834, 2979, 3003-3010`;
  - `tmp-c13/c6-3/RELATORIO-RESOLUCAO-C6-INICIO-03.md:28-49`;
  - `tmp-c13/c6-final/MATRIZ-INDICADORES-C6-INICIO.md:9-18`.

### Limitações metodológicas

- Nenhuma execução em navegador, CDP ou Playwright foi feita nesta etapa.
- O C.O.D.E. **não foi executado**; o resultado 83/83 citado é evidência histórica publicada em `tmp-c13/c6-final/`, preservada apenas como referência de regressão da Início.
- Valores numéricos de score, comportamento de canvas oculto, DST e `localStorage` real não foram medidos.
- A cópia histórica `.livro-caixa-main-check.js` e arquivos `*.backup-*` não foram tratados como implementação ativa.
- Toda conclusão abaixo é classificada como **fato observado**, **inferência**, **não validado**, **problema encontrado** ou **decisão aprovada**.

### Evidência verificável adicional

O índice desta entrega está em `docs/auditorias/c6-visaogeral/INDICE-EVIDENCIAS-C6-VISAOGERAL-01.md`.

---

## 4. Inventário funcional

Legenda de dependência da Início: **Direta** = o mesmo código/escrita de DOM atinge a Início; **Indireta** = helper/estado compartilhado; **Nenhuma** = escopo restrito ao dash/Visão Geral.

### 4.1 Resumo financeiro

| Item | Função / origem | DOM | Dados e estado | Eventos | Duplicidade / sobreposição | Início |
|---|---|---|---|---|---|---|
| Patrimônio atual (Visão Geral) | `renderAdvancedDashboard()` `js/20-dashboard.js:81,92-97` | `#advancedDashboard .dashboard-metrics` (`:233`) | `entries`, `banks`, `pockets`, `investments`, `currentMonthYM()`, `dashboardMonthSeries(6)` | nenhum | Mesmo rótulo do KPI do dash, mas escopo fixo de mês corrente vs período filtrável | Direta: o mesmo HTML é escrito em `#viewInicio .advanced-dashboard` (`:83-85,125-170`) |
| Entradas / Saídas / Resultado (Visão Geral) | `renderAdvancedDashboard()` `:92-96` | `#advancedDashboard .dashboard-metrics` | `entries` do mês corrente; `monthIncome`, `monthExpense`, `monthNet` | nenhum | Sobreposição parcial com `renderDashSummary()` `:1223-1251` | Direta |
| Saldo disponível | `renderDashSummary()` `:1223-1251` + `buildDashboardSummary()` `:1141` | `#dashContent .dash-kpis` | `bankBalance(dashFilters.account)` ou `totalBankBalance()`; respeita conta, não período | indireto via filtros | Existe só no dash; Visão Geral mostra patrimônio, Caixa mostra saldos | Nenhuma |
| Entradas / Saídas / Resultado (dash) | `buildDashboardSummary()` `:1108-1212` → `renderDashSummary()` `:1223` | `#dashContent .dash-kpis` | `dashBuildScope()` `:583-597`, `dashFilters.period/account/compare` | botões de período, conta e comparação (`js/99-init.js:791-824`) | Sobreposição parcial com a Visão Geral; escopo filtrável | Indireta: `dashFilters` é escrito pela Início (A-05) |
| Resumo do fluxo (mini) | inline em `renderAdvancedDashboard()` `:103-104` | `#cashflowMiniSummary` (`index.html:367`) e `#viewInicio .cashflow-mini-summary` | `monthIncome/Expense/Net` | `onclick="window.switchTab('dashboard')"` (`:103`) | Único caminho de UI encontrado para entrar na Visão Geral | Direta; host `#viewInicio .cashflow-mini-summary` não existe no HTML atual (escrita sem alvo) |

### 4.2 Saúde financeira

| Item | Função / origem | DOM | Dados e estado | Duplicidade / sobreposição | Início |
|---|---|---|---|---|---|
| Score/estado da Visão Geral | `renderAdvancedDashboard()` `:111-117`; `dashFinanceScore()` `:986` | `.dashboard-health-card` e `.inicio-health-score` | `monthNet`, `overdueBills`, `series`, `visaoScoreParts` | **Dois scores 0–100**; o do dash usa `dashScoreComponents()` `:998-1026` | Direta |
| Métricas de saúde exibidas | `dashHealthRows()` `:913-967`, `renderDashHealth()` `:1675-1698` | `.dash-health-section .dash-metrics` | taxa de poupança, despesas fixas/entradas, comprometimento financeiro, crescimento patrimonial, reserva financeira | são cinco métricas exibidas; não são, por si, a fórmula do score | Nenhuma |
| Componentes efetivos do score (dash) | `dashScoreComponents()` `:998-1026`, chamado em `:1152` | valor exibido em `.dashboard-health-card` | taxa de poupança, despesas fixas, comprometimento, evolução patrimonial, atrasos | a reserva financeira **não** compõe a fórmula atual; o quinto componente efetivo é atrasos | Nenhuma |
| Reserva financeira | `dashHealthRows()` `:956-964` | `.dash-metric` | patrimônio global + despesa média do fluxo filtrado | métrica de saúde exibida, não componente de `dashScoreComponents()`; não existe na Visão Geral | Nenhuma |
| Explicações/estados | `health.label/tone` em `renderAdvancedDashboard()` `:113`; footnote em `renderDashHealth()` `:1697` | cards de saúde | heurísticas locais | dois conjuntos de rótulos | Direta no card da Início |

**Distinção confirmada:** `dashHealthRows()` exibe cinco métricas de saúde, incluindo reserva financeira. `dashScoreComponents()` utiliza cinco componentes efetivos, nos quais a reserva financeira **não** aparece e o quinto componente é atrasos (`js/20-dashboard.js:998-1026`). Nenhuma fórmula, peso ou limite foi alterado nesta correção documental.

**Regras de score/limite inventariadas — não alteradas:** `dashClampPct()` `:978-984`, `dashFinanceScore()` `:986-996`, `dashScoreComponents()` `:998-1026`, limites de orçamento 80%/100% (`:175,217-229,756-774`, `js/18-render-core.js:3367-3409`) e limites de cartão 80%/100% (`js/20-dashboard.js:1548-1551`).

### 4.3 Evolução financeira

| Item | Função / origem | DOM | Dados e estado | Duplicidade / sobreposição | Início |
|---|---|---|---|---|---|
| Fluxo (Visão Geral) | `dashboardMonthSeries()` `:67-79` + `renderDashboardMonthlyFlowChart()` `:331-460` | `#dashMonthlyFlowChartBox`, `#dashMonthlyFlowChart`, fallback | 6 meses fixos, `balanceAtDate`, `pocketBalanceAtDate`, `investmentValueAtDate` | Sobreposição parcial com `dashRenderFlowChart()`; helpers compartilhados | Indireta: `renderBalances()` usa `dashboardMonthSeries(2)` em `js/18-render-core.js:820` |
| Fluxo (dash) | `renderDashFlow()` `:1309-1330` + `dashRenderFlowChart()` `:1362-1471` | `#dashFlowChartBox`, `#dashFlowChart`, `#dashFlowFallback` | `dashBuckets()` `:613-671`, `dashFilters.period` | Não é duplicação integral; é reuso deliberado de tema/fallback | Nenhuma |
| Evolução patrimonial | `renderDashPatrimony()` `:1612-1673`; `dashPatrimonyAt()` `:673-679` | `.dash-evolution-grid` | `dashHistoryAvailable()` `:969-974`, `dashPatrimonyAt()` | Fonte única `balanceAtDate`/`pocketBalanceAtDate`/`investmentValueAtDate`; apresentação repetida em `renderBalances()` | Indireta |
| Projeções | Visão Geral `:97-102` (`projectionMonths`, `monthlySavingsGoal`); dash `dashEndOfMonthProjection()` `:1028-1054` | `.dashboard-projection-card`, `.dash-kpi` | finalidades distintas: patrimônio vs saldo bancário até fim do mês | Não é duplicidade; risco de confusão conceitual | Indireta via `featureSettings` |
| Comparações | `dashPercentDelta()` `:689`, `dashMoneyDelta()` `:702`, `dashMonthComparison()` `:1058-1106`, `renderDashComparison()` `:1257-1306` | `.dash-delta`, seção 07 | toggle `compare` + mês corrente/anterior fixo | Duas comparações com bases diferentes na mesma tela | Indireta via `dashFilters.compare` |

### 4.4 Planejamento

| Item | Função / origem | DOM | Dados e estado | Duplicidade / sobreposição | Início |
|---|---|---|---|---|---|
| Gastos por categoria | `dashCategoryRanking()` `:710-754` → `renderDashSpending()` `:1473-1521` | `.dash-cat-row` | `entries` do escopo, `dashFilters.compare` | Complementar às entradas por categoria da Visão Geral (`:249-262`) | Indireta |
| Entradas por categoria (Visão Geral) | `categoryTypeTotals('in')` `:177`, `buildIncomeCatSectionHTML()` `:249-262`, `renderDashboardIncomeCatChart()` `:263-319` | `#dashIncomeCatChart` | `entries` do mês corrente | Não duplica saídas do dash | Nenhuma |
| Orçamentos (Visão Geral) | inline `:175`, bloco em `:233` | `.dashboard-budgets` | `budgetFor()`/`budgetSpent()`, ciclo atual | Quatro apresentações, mesma fonte de cálculo | Indireta |
| Orçamentos (dash) | `dashBudgetRows()` `:756-774` → `renderDashSpending()` `:1500-1517` | `.budget-summary-row` | ciclo financeiro; aviso explícito “não segue o filtro de período” em `:1516` | Mesma fonte das outras três apresentações | Direta: `renderInicioBudgets()` chama `dashBudgetRows()` (`js/18-render-core.js:3370`) |
| Metas | `dashGoalRows()` `:889-907` → `renderDashPatrimony()` `:1624-1636` | `.dash-goal-row`, `.dash-goal-bar` | `goals`, `goalPlanning()` (`js/19-goals.js:72`) | Visão Geral e Início não exibem metas; “meta de economia mensal” é conceito distinto | Nenhuma |

### 4.5 Compromissos

| Item | Função / origem | DOM | Dados e estado | Duplicidade / sobreposição | Início |
|---|---|---|---|---|---|
| Contas recorrentes | `renderAdvancedDashboard()` `:109-112` | `.dashboard-commitment-row`, `.dashboard-alert-row` | `recurringBills`, helpers de `js/25-bills-receivables.js` | dash usa as mesmas contas em buckets | Direta: avisos também aparecem no card da Início |
| Próximo pagamento | IIFE `updateNextPaymentCard()` `:180-211` | `#dashboardNextPayment` e `#viewInicio .next-pay-inner` | contas não pagas/geradas, vencimento ≥ hoje, `featureSettings.reminderAdvanceDays` | Dash inclui vencidas; aqui só o próximo futuro | Direta; Início usa `outerHTML` em `:210` |
| Cartões / faturas | `dashCardSummary()` `:776-790` → `renderDashCommitments()` `:1523-1610` | `.dash-card-line`, painel de vencimentos | `LivroCaixaCardAdapter.summarize()` (`js/domain/card-engine-v3-combined.js:1526`), `dashObligations()` `:854-887` | Visão Geral não mostra cartões/faturas; alertas de fatura usam o motor em `js/18-render-core.js:1003-1027` | Nenhuma |
| Vencimentos | `dashUpcomingBills()` `:793-823`, `dashObligations()` `:854-887` | buckets vencidas/hoje/7d/30d/depois | horizonte fixo de 30 dias; não segue `dashFilters.period` | Sobreposição parcial com o “Próximo pagamento” | Indireta |

### 4.6 Análises complementares

| Item | Função / origem | DOM | Dados e estado | Duplicidade / sobreposição | Início |
|---|---|---|---|---|---|
| Comparação entre períodos | `dashPercentDelta()`/`dashMoneyDelta()` + `#dashCompare` | deltas nos KPIs/categorias | `dashFilters.compare`, período ativo vs anterior | Separada do comparativo mensal fixo | Indireta |
| Comparativo mensal | `dashMonthComparison()` `:1058-1106` | seção 07 | mês corrente vs anterior, conta aplicada | Calculado mesmo com `compare=false` | Nenhuma |
| Composição patrimonial | `renderDashPatrimony()` `:1612-1666`; `renderBalances()` `js/18-render-core.js:803-835` | barras de bancos/caixinhas/investimentos | `totalBankBalance`/`totalPocketBalance`/`totalInvestBalance` | Apresentação duplicada; cálculo único | Indireta |
| Indicadores avançados | `renderDashIndicators()` `js/18-render-core.js:2920-2970` | seção 08 | `financialIndicatorsState()` `:2764-2776` → Worker `/financial`; Selic/CDI/IPCA/Tesouro | Somente no dash | Nenhuma |
| Insights | `getDashboardAlerts()` `js/18-render-core.js:978-1032` | badge/lista de notificações; `s.insights` não renderizado | avisos determinísticos; limite 8 | Dois sistemas de avisos com critérios parcialmente sobrepostos | Indireta: `getDashboardAlerts()` também é usado na Início/C6-03 |

**Fato verificado:** nenhuma função de `js/21-ai-features.js` é chamada por `renderAdvancedDashboard()` ou `renderDashboardTab()`. Anomalias, revisão mensal e juros compostos pertencem ao Perfil/diagnóstico, não a estas views.

---

## 5. Mapa de renderizadores

| Função | Definição | Chamadas principais | Guarda / efeito | Compartilhada com Início? |
|---|---|---|---|---|
| `renderDashboardTab()` | `js/20-dashboard.js:1744` | `js/24-automation-render.js:84,104`; `js/99-init.js:318,454,781,788,807,815,822,1433,2065` | `if (currentTab !== 'dash') return` (`:1745`); reconstrói `#dashContent`, destrói/recria Chart | Não diretamente; `dashFilters` é compartilhado |
| `renderAdvancedDashboard()` | `js/20-dashboard.js:81` | `js/24-automation-render.js:84,102`; `js/99-init.js:442,1432` | Sem guarda de aba; escreve em Visão Geral, Início e resumo do Caixa | **Sim — ponto crítico** |
| `renderDashSummary(s)` | `:1223` | `:1753` | string HTML; sem listeners | Não |
| `renderDashFlow(s)` | `:1309` | `:1754` | prepara canvas/fallback | Não |
| `renderDashSpending(s)` | `:1473` | `:1755` | usa `dashBudgetRows()`, reutilizado pela Início | Indireta |
| `renderDashCommitments(s)` | `:1523` | `:1756` | injeta `onclick="toggleDashCommitments()"` (`:1600`) | Não |
| `renderDashPatrimony(s)` | `:1612` | `:1757` | usa `goalPlanning()` | Não |
| `renderDashHealth(s)` | `:1675` | `:1758` | usa `dashScoreComponents()` | Não |
| `renderDashComparison(s)` | `:1257` | `:1759` | mês corrente vs anterior | Não |
| `dashRenderFlowChart(s)` | `:1362` | `:1761` | cria `dashFlowChartInstance`; destruição feita pelo chamador (`:1749`) | Não |
| `renderDashIndicators()` | `js/18-render-core.js:2920` | `js/20-dashboard.js:1760` | lê snapshot `/financial`; usa helpers de `20-dashboard.js` (`:909,1219`) | Não |

### Cadeia de navegação relevante

- Base: `window.switchTabOriginal` (`js/99-init.js:410-460`), com `dash` em `:454` e `dashboard`/`inicio` em `:441-443`.
- Patch: `js/legacy/patches.js:19-87` sobrescreve `window.switchTab` e delega ao original; trata `goals` à parte.
- Wrapper FAB: `js/99-init.js:3658-3665` atualiza `aria-label`.
- `updateNavIndicator()` (`js/00-bootstrap.js:51-75`) converte `dash → dashboard` apenas para lookup; a barra inferior tem `inicio`, `pockets`, `caixa`, `invest`, `profile` (`index.html:1681-1685`) — sem botão para `dash`/`dashboard`.

**Inferência:** alterar qualquer camada da cadeia pode mudar qual renderizador é disparado. A fronteira de integração não deve mexer nessa cadeia sem auditoria específica.

---

## 6. Mapa de filtros e estado

### 6.1 `dashFilters`

Definição/escopo: `js/20-dashboard.js:449-485` e inicialização em `js/99-init.js:762-776`.

```js
{
  period: '30d',       // '7d'|'30d'|'3m'|'6m'|'1y'|'custom'
  account: '',         // '' ou id de banco
  compare: true,
  customStart: '',
  customEnd: ''
}
```

Persistência: `localStorage['livrocaixa_dashboard_filters_v1']` (`js/99-init.js:762`).

| Escrita | Arquivo:linha | Persiste? |
|---|---|---|
| default inicial | `js/99-init.js:772` | não |
| hidratação | `js/20-dashboard.js:466` | leitura |
| botões `[data-dash-period]` | `js/99-init.js:805-806` | sim |
| `#dashAccountFilter` | `js/99-init.js:813-814` | sim |
| `#dashCompare` | `js/99-init.js:820-821` | sim |
| `applyCustomPeriod()` | `js/99-init.js:2060-2063` | sim |
| `#inicioPeriodSelect` | `js/18-render-core.js:968-969` | sim — A-05 |
| reset de conta inexistente | `js/20-dashboard.js:1114,1730` | não |

### 6.2 Cobertura de períodos

| Período | `DASH_PERIODS` | Botão no dash | Estado real |
|---|---|---|---|
| 7 dias | sim (`js/99-init.js:766`) | sim (`index.html:299`) | alcançável |
| 30 dias | sim (`:767`) | sim (`:300`) | default |
| 3 meses | sim (`:768`) | **não** | alcançável via `#inicioPeriodSelect` (`index.html:252`) ou estado persistido; A-05 |
| 6 meses | sim (`:769`) | sim (`:301`) | alcançável |
| 1 ano | sim (`:770`) | sim (`:302`) | alcançável |
| personalizado | tratamento especial em `dashPreset()` `:487-503` | sim (`:303`) | modal em `js/24-automation-render.js:319-352`, aplicação em `js/99-init.js:2046-2066` |

**Problema confirmado (visual, por código):** com `period='3m'`, `dashSyncPeriodPill()` (`js/20-dashboard.js:1700-1708`) calcula `findIndex = -1` e `Math.max(0,-1) = 0`, posicionando a pill em “7 dias”; nenhum botão recebe `is-active`. Isso confirma a dívida A-05 documentada em `tmp-c13/c6-3/RELATORIO-RESOLUCAO-C6-INICIO-03.md:33`.

### 6.3 Escopo dos indicadores

| Escopo | Indicadores |
|---|---|
| Período + conta | entradas, saídas, resultado, `previous`, transferências, contagem de lançamentos, ranking de categorias de saída, `period.entries` (`js/20-dashboard.js:1116-1134,1168-1180`) |
| Conta, mas não período | `balanceAvailable` (`:1141`), projeção fim de mês (`:1028-1054`), comparativo mensal (`:1058-1106`) |
| Período, mas não conta | `patrimony.atStart/delta`, bucket `patrimony`, despesas fixas (`:826-852`), `dashHistoryAvailable()`, crescimento patrimonial do score, reserva híbrida |
| Nem período nem conta | `patrimony.current/parts`, cartões, obrigações/próximos vencimentos, orçamentos, metas, indicadores externos, `insights`, `compare` (apenas deltas) |
| Híbrido — score do dash | fluxo: período + conta; despesas fixas: período, sem conta; compromissos, patrimônio e atrasos: escopo global (`js/20-dashboard.js:1116-1152`, `:998-1026`) |

**Score híbrido confirmado:** o score atual mistura escopos. O fluxo consumido por `dashScoreComponents()` vem de `dashBuildScope()` e respeita período e conta selecionada; `dashFixedExpenses()` respeita o período, mas não o filtro de conta; compromissos, patrimônio e atrasos são globais. Esse comportamento é incompatível com a decisão de produto já aprovada: **score global, independente do filtro de conta**. A correção funcional fica reservada à etapa específica de saúde financeira; nenhuma alteração é feita nesta entrega.

### 6.4 Outros sistemas de filtros

1. `#universalPeriodBar` / `viewPeriod` — `index.html:267-288`, `js/17-sync-persistence.js:463-519`, listeners em `js/99-init.js:375-407`. Independente.
2. `#inicioPeriodSelect` — compartilha `dashFilters.period` (A-05).
3. `#panelFiltros` (Livro-Caixa) — `index.html:844-873`, consumido em `js/18-render-core.js:2188-2192,2269,2306-2308`. Independente.
4. `billTitularFilter` / `billsStatusFilter` — `index.html:393-394`, `js/25-bills-receivables.js:358-365,417,435-436`. Independente.

**Conclusão confirmada:** não há filtro global unificado. Criar uma segunda estrutura de filtros exigiria autorização explícita; a etapa atual apenas documenta.

---

## 7. Matriz de integração

| Elemento | Origem atual | Destino proposto | Ação | Dependência da Início |
|---|---|---|---|---|
| Entradas | `renderAdvancedDashboard()` `:92-93` (mês corrente); `buildDashboardSummary()` `:1116` (período/conta) | Resumo integrado | Preservar as duas origens até C6-VISAOGERAL-02 definir contexto único | Direta na Visão Geral; indireta via `dashFilters` |
| Saídas | Mesmas origens acima | Resumo integrado | Consolidar apresentação, não cálculo | Direta/indireta |
| Resultado | `monthNet` `:94` e `s.result` `:1119` | Resumo integrado | Consolidar rótulo e escopo; não alterar fórmula | Direta/indireta |
| Patrimônio | `dashboardMonthSeries(6)` `:67-79`; `dashPatrimonyAt()` `:673-679`; `renderBalances()` `js/18-render-core.js:803-835` | Resumo integrado | Derivar das funções existentes; evitar novo cálculo | Indireta (sparkline da Início) |
| Saúde financeira | `visaoScoreParts` `:114-117`; `dashScoreComponents()` `:998-1026` | Bloco de saúde | Unificar **somente após** decisão aprovada sobre score; nada nesta etapa | Direta no card da Início |
| Fluxo | `renderDashboardMonthlyFlowChart()` `:331`; `dashRenderFlowChart()` `:1362` | Evolução financeira | Preservar e integrar por helpers comuns | Indireta |
| Evolução patrimonial | `dashboardMonthSeries()`, `dashPatrimonyAt()`, `dashHistoryAvailable()` | Evolução financeira | Preservar separadamente do fluxo | Indireta |
| Orçamentos | `renderAdvancedDashboard()` `:175`; `dashBudgetRows()` `:756-774`; `renderInicioBudgets()` `js/18-render-core.js:3367`; preferências `:1764` | Planejamento | Consolidar apresentação mantendo `budgetFor`/`budgetSpent` como fonte única | Direta |
| Metas | `dashGoalRows()` `:889-907`, `goalPlanning()` | Planejamento | Resumo; não confundir com “meta de economia mensal” | Nenhuma |
| Compromissos | `renderAdvancedDashboard()` `:109-112,180-211`; `renderDashCommitments()` `:1523-1610` | Compromissos | Consolidar buckets, próximo pagamento e faturas sem alterar o card engine | Direta |
| Comparações | `dashPercentDelta()`, `dashMoneyDelta()`, `dashMonthComparison()` | Análises complementares | Preservar; explicitar bases diferentes | Indireta |

---

## 8. Arquivos e impacto

### 8.1 Pontos que deverão permanecer intactos nesta etapa

| Arquivo | Pontos protegidos | Motivo |
|---|---|---|
| `index.html` | `#viewInicio` e hosts em `:477-495`; `#inicioPeriodSelect` `:251-255`; `#viewDash` `:293-318`; `#viewDashboard` `:323-325`; `#cashflowMiniSummary` `:367`; BNI `:1681-1685` | Início encerrada; shell da navegação já aprovado |
| `js/20-dashboard.js` | `renderAdvancedDashboard()` `:81-236`; `dashBudgetRows()` `:756-774`; `renderInicioBudgets()` consumer em `js/18-render-core.js:3370` | Mesma função atende Visão Geral e Início |
| `js/18-render-core.js` | listener `#inicioPeriodSelect` `:962-975`; `renderInicioBudgets()` `:3367-3410`; `renderBalances()` `:803-835`; `getDashboardAlerts()` `:978-1032` | Estado e renderização da Início/notificações |
| `js/99-init.js` | `switchTabOriginal()` `:410-460`, especialmente `:441-454`; `bindDashboardFilters()` `:791-824`; `applyCustomPeriod()` `:2046-2066` | Dispatcher e filtros atuais |
| `js/24-automation-render.js` | `render()` `:94-112` e `runFeatureAutomation()` `:78-85` | Ordem global de renderização; mudança pode duplicar ou perder atualização |
| `js/00-bootstrap.js` | `updateNavIndicator()` `:51-75` | Navegação inferior já aprovada |
| `js/legacy/patches.js` | `switchTab` wrapper `:19-87` | Camada real do dispatcher |
| `style/features.css` | `#viewDashboard` em `:5182-5198,5602-5613,7653-7660` | Isolamento visual da Visão Geral |
| `style/dashboard-chat.css` | `#viewDash .dash-kpis` `:252-259,852`, `#viewDashboard` `:930-944` | Layout vigente do dash/Visão Geral |

### 8.2 Arquivos provavelmente afetados em etapas futuras

Não são alterações autorizadas agora; apenas mapeamento de impacto.

| Arquivo | Impacto provável |
|---|---|
| `js/20-dashboard.js` | Contexto de consulta, `dashRange`, `dashBuildScope`, sincronização de filtros, composição das seções |
| `js/99-init.js` | Listeners de filtros, persistência `dashFilters`, eventual tratamento de `3m` |
| `index.html` | Barra de filtros do dash e rótulos de período; preserve `#viewInicio` |
| `js/18-render-core.js` | Apenas se A-05 for resolvida com contrato explícito; preserve `renderInicioBudgets()` e `renderBalances()` |
| `style/dashboard-chat.css` / `style/features.css` | Ajustes visuais somente em C6-VISAOGERAL-03+ |
| `e2e/smoke/inicio.spec.js`, `e2e/smoke/inicio-orcamentos.spec.js` | Regressão da Início; não modificar para esconder falha |
| Novos testes de filtros | Necessários se C6-VISAOGERAL-02 alterar contexto; ainda não autorizados |

### 8.3 Funções reutilizáveis

- `buildDashboardSummary()` — `js/20-dashboard.js:1108`.
- `dashPreset()`, `dashRange()`, `dashBuildScope()`, `dashBuckets()` — `:487-671`.
- `dashboardMonthSeries()` — `:67-79`.
- `balanceAtDate()`, `pocketBalanceAtDate()`, `investmentValueAtDate()` — `:49-66`.
- `dashBudgetRows()` — `:756-774`.
- `dashFinanceScore()`, `dashScoreComponents()`, `dashClampPct()` — `:978-1026`.
- `LivroCaixaCardAdapter.summarize()` — `js/domain/card-engine-v3-combined.js:1526`.
- `goalPlanning()` — `js/19-goals.js:72`.
- `financialIndicatorsState()` — `js/18-render-core.js:2764`.
- `getDashboardAlerts()` — `js/18-render-core.js:978`.

### 8.4 Funções que poderão exigir ajuste futuro

| Função | Condição |
|---|---|
| `dashSyncPeriodPill()` / `dashSyncFilterUI()` | Se `3m` passar a ter representação na barra do dash |
| `dashBuildScope()` | Se o contexto de conta passar a cobrir patrimônio/compromissos |
| `renderAdvancedDashboard()` | **Não substituir.** Somente tocar com contrato explícito que preserve equivalência da Início |
| `renderInicioBudgets()` | Se `dashBudgetRows()` mudar de assinatura/formato |
| `window.applyCustomPeriod()` | Se houver nova regra de validação/fallback |
| `window.LivroCaixaDashboard.refresh` | Se API pública precisar de novo contrato; hoje expõe só `schemaVersion`, `buildSummary`, `refresh` (`js/99-init.js:778-782`) |

### 8.5 Testes existentes que comprovam a preservação da Início

- `e2e/smoke/inicio.spec.js` — navegação Início ↔ Visão Geral, gráfico, FAB, hosts sem duplicação.
- `e2e/smoke/inicio-orcamentos.spec.js` — alertas da Visão Geral não consumidos por renders repetidos; alternância preserva bloco e listeners.
- Evidência histórica: `tmp-c13/c6-final/CODE-relatorio-2026-11-28.md` — 83/83 PASS, incluindo os testes acima.
- `tmp-c13/c6-3/RELATORIO-RESOLUCAO-C6-INICIO-03.md` — isolamento Início ↔ Visão Geral e dívidas A-05/A-06.

Esses testes **não foram reexecutados** nesta etapa.

---

## 9. Fronteira explícita de preservação da Início

### Proibido nesta unidade até nova autorização

1. Modificar `renderAdvancedDashboard()` ou mover sua lógica para outro arquivo.
2. Alterar `#viewInicio .advanced-dashboard`, `#viewInicio .next-pay-inner`, `#cashflowMiniSummary` ou o botão `onclick="window.switchTab('dashboard')"` gerado em `:103`.
3. Alterar `renderInicioBudgets()` ou a chamada `dashBudgetRows()` em `js/18-render-core.js:3370`.
4. Alterar `renderBalances()` e o uso de `dashboardMonthSeries(2)` em `js/18-render-core.js:820`.
5. Alterar `#inicioPeriodSelect` (`index.html:251-255`) ou seu listener (`js/18-render-core.js:962-975`).
6. Introduzir terceiro renderizador ou segunda estrutura de filtros.
7. Alterar fórmulas, pesos ou limites de score/orçamento/cartão.
8. Alterar `switchTab`, patches ou indicador da barra inferior.

### Contrato de equivalência exigido para qualquer etapa futura

Antes e depois de qualquer mudança que toque código compartilhado, a Início deve preservar:

- `#viewInicio .advanced-dashboard` presente, único e com o mesmo texto funcional;
- `#viewInicio .next-pay-inner` presente, sem duplicação após alternância de abas;
- `#inicioBudgets` único, com barras e resumo por ciclo;
- gráfico patrimonial com ARIA/estado vazio equivalentes;
- navegação Início ↔ Visão Geral ↔ Início sem duplicar listeners ou hosts;
- `patrimonySparkVisible` continuando como preferência global somente entre Início e Livro-Caixa (A-06), sem alteração nesta unidade.

---

## 10. Problemas encontrados e riscos

| ID | Classificação | Problema | Localização | Impacto | Estado |
|---|---|---|---|---|---|
| F-01 | Fato / risco alto | Dois scores 0–100 com componentes diferentes para a mesma ideia “Saúde financeira” | `js/20-dashboard.js:114-117` vs `:1152` + `:998-1026` | Valores divergentes entre Visão Geral/Início e dash | Documentado; sem alteração |
| F-02 | Fato / risco médio | `3m` existe no estado, mas não na barra do dash; pill cai em “7 dias” | `js/99-init.js:768`, `index.html:299-303`, `js/20-dashboard.js:1700-1708` | A-05; inconsistência entre período aplicado e UI | Documentado; sem alteração |
| F-03 | Fato / risco alto | Score do dash é híbrido: fluxo respeita período + conta; despesas fixas respeitam período, sem conta; compromissos, patrimônio e atrasos são globais. Isso contradiz a decisão aprovada de score global | `js/20-dashboard.js:1116-1152`, `:998-1026` | O mesmo score pode mudar com o filtro de conta apesar da decisão de produto | Documentado; correção reservada à etapa de saúde financeira; sem implementação nesta entrega |
| F-04 | Fato / risco médio | `s.insights` é calculado e descartado; avisos recomputados em `renderNotifications()` | `js/20-dashboard.js:1210`, `js/18-render-core.js:1034` | Cálculo duplicado, saída morta | Documentado; sem alteração |
| F-05 | Fato / risco médio | `renderAdvancedDashboard()` escreve em quatro destinos, incluindo a Início | `js/20-dashboard.js:82-87,180-211` | Mudança local afeta telas aprovadas | Protegido pela fronteira |
| F-06 | Fato / risco baixo | `#viewInicio .cashflow-mini-summary` não existe no HTML atual | `js/20-dashboard.js:87,105`; `index.html:477-495` | Escrita silenciosa sem alvo | Documentado; sem alteração |
| F-07 | Fato / risco baixo | `aria-labelledby="dashSec1..dashSec6"` não possui elementos correspondentes | `js/20-dashboard.js:1238,1313,1508,1591,1657,1692` | Acessibilidade declarada sem alvo | Documentado; sem alteração |
| F-08 | Fato / risco baixo | Resets de `dashFilters.account` não persistem | `js/20-dashboard.js:1114,1730` | Valor obsoleto pode retornar após reload | Documentado; sem alteração |
| F-09 | Fato / risco baixo | Fallback de `custom` inválido volta para 30d sem aviso | `js/20-dashboard.js:500` | UI pode marcar “personalizado” com período efetivo 30d | Documentado; sem alteração |
| F-10 | Inferência | `render()` redesenha `viewDashboard` e Início mesmo ocultos | `js/24-automation-render.js:102-104` | Custo/efeito em canvas oculto não medido | Não validado |
| F-11 | Inferência | Chart.js em canvas oculto pode manter cores antigas após troca de tema | documentado em `tmp-c13/c6-3/RELATORIO-RESOLUCAO-C6-INICIO-03.md:41` | Não reproduzido nesta etapa | Não validado |
| F-12 | Inferência | Restauração de aba via `sessionStorage` pode renderizar `dash` antes do carregamento de dados | `js/99-init.js:471-479` | Render com estado vazio; não medido | Não validado |

### Duplicidades demonstradas

1. **Apresentação de orçamentos** — quatro renderizações, mesma fonte `budgetFor`/`budgetSpent`.
2. **Gráficos de fluxo** — `renderDashboardMonthlyFlowChart()` e `dashRenderFlowChart()` com datasets/tema/fallback semelhantes, escopos diferentes; reuso deliberado, não duplicação integral.
3. **Avisos** — `getDashboardAlerts()` e `.dashboard-alerts` da Visão Geral com critérios parcialmente sobrepostos.
4. **Scores** — mesmo núcleo `dashFinanceScore()`, componentes diferentes.
5. **Composição patrimonial** — `renderDashPatrimony()` e `renderBalances()` repetem apresentação sobre funções de saldo únicas.

### Não consideradas duplicidades

- Metas vs “meta de economia mensal”.
- Projeção de patrimônio vs projeção de saldo até fim do mês.
- Entradas por categoria (Visão Geral) vs saídas por categoria (dash).
- Comparação por toggle vs comparativo mensal fixo.

---

## 11. Testes e verificações desta etapa

| ID | Objetivo | Procedimento | Resultado observado | Status |
|---|---|---|---|---|
| V-01 | Confirmar branch/base | `git status --short`, `git branch --show-current`, `git rev-parse HEAD` | `feat/app-layout-redesign`, `8d1c788`, árvore limpa no início | PASS |
| V-02 | Localizar renderizadores ativos | `grep -R -n` em `js/` e `index.html`; leitura direta | 11 funções mapeadas; nenhuma terceira implementação ativa | PASS |
| V-03 | Confirmar compartilhamento com Início | leitura de `js/20-dashboard.js:81-236` e `js/18-render-core.js:3367-3410` | 5 pontos de dependência direta documentados | PASS |
| V-04 | Confirmar períodos e botões | leitura de `js/99-init.js:765-771` e `index.html:299-303` | **Recorte histórico (`8d1c788`):** 6 períodos declarados/tratados, 5 botões; `3m` órfão. **Superado na C6-VISAOGERAL-02:** botão `3m` incorporado à barra compartilhada. | PASS — histórico/superado |
| V-05 | Confirmar ausência de filtro global | busca por `dashFilters`, `viewPeriod`, `#panelFiltros`, `billTitularFilter` | 4 sistemas independentes/parcialmente acoplados | PASS |
| V-06 | Executar aplicação em navegador | não executado | — | NOT RUN |
| V-07 | Executar C.O.D.E. | não executado por restrição explícita | — | NOT RUN |
| V-08 | Segunda revisão independente após as correções | primeira revisão executada pelo ChatGPT sobre `ac363fd`; integridade aprovada e quatro achados documentais apontados; nova revisão pendente | parecer final ainda não emitido | NOT RUN |

---

## 12. Consistência e integridade

- Contagens desta etapa derivam das verificações V-01..V-08: **5 PASS, 0 FAIL, 0 BLOCKED, 3 NOT RUN**.
- A primeira revisão independente do ChatGPT foi executada sobre `ac363fd`: integridade do commit aprovada e quatro achados documentais apontados; as correções estão registradas nesta entrega, sem aprovação antecipada.
- O resultado 83/83 do C.O.D.E. pertence à entrega C6-INICIO publicada; não é contado como teste desta etapa.
- Nenhum manifesto/hash foi gerado; não há divergência entre JSON, log e relatório nesta entrega.
- `docs/README.md` foi atualizado para indexar os dois documentos desta entrega.
- Nenhum arquivo de código foi modificado.

---

## 13. Limitações e incertezas

- Não foi medido o valor real dos dois scores em execução.
- Não foi validado runtime de `outerHTML` no próximo pagamento da Início.
- Não foi validado o efeito visual da pill em `3m`.
- Não foram executados testes E2E, CDP, C.O.D.E. ou leitor de tela.
- Não foi verificado comportamento de ranges personalizados muito longos face aos guards de `dashBuckets()`.
- Não foi verificada influência de DST entre `todayISO()` e `dashParseISO()`.
- Documentação histórica (`AUDIT_DOCUMENTATION_REPORT.md`, `NOTION_PHASE_B_CONTENT.md`) foi usada apenas como referência; onde divergia do código, o código atual prevaleceu.

---

## 14. Veredito

- **Status interno:** INVENTÁRIO COMPLETO; correções da primeira revisão independente aplicadas.
- **Status de aprovação:** INCONCLUSIVA — aguardando parecer independente do ChatGPT sobre as correções e decisão de aprovação do usuário.
- **Fundamentação:** todos os componentes solicitados foram localizados no código atual; duplicidades e escopos foram demonstrados com `file:line`; a fronteira de preservação da Início está explicitada; nenhuma alteração funcional/visual foi feita.
- **Critérios atendidos:** inventário funcional, mapa de renderizadores, mapa de filtros/estado, matriz de integração, relação de arquivos, fronteira da Início, riscos, sequência proposta.
- **Critérios não atendidos:** validação runtime e aprovação independente (fora do escopo desta etapa).

---

## 15. Próximos passos — proposta para C6-VISAOGERAL-02

A próxima etapa deve tratar **filtros e contexto de consulta**, sem redesign e sem tocar a Início.

Sequência proposta:

1. **Fixar fonte de verdade do período**: decidir se `dashFilters` continua como único estado de período e como `3m` será representado na barra do dash sem alterar `#inicioPeriodSelect`.
2. **Definir semântica do filtro de conta**: especificar quais indicadores devem respeitar conta e quais permanecerão globais, com texto explicativo quando escopos forem mistos.
3. **Tratar custom**: validar datas,falta de datas e fallback 30d de forma explícita.
4. **Resolver A-05 sem reabrir a Início**: qualquer mudança no listener de `#inicioPeriodSelect` exige prova de equivalência da Início e aprovação separada.
5. **Não criar novo estado global**: preferir derivação a partir de `dashFilters`, `viewPeriod` e coleções existentes.
6. **Antes de qualquer código**: produzir matriz período × indicador × conta com veredito aprovado.
7. **Somente depois**: implementar ajustes mínimos em `js/20-dashboard.js`/`js/99-init.js`, com testes de filtro e regressão da Início.

**Esta proposta não autoriza implementação. C6-VISAOGERAL-02 começa após revisão independente e aprovação explícita desta entrega.**
