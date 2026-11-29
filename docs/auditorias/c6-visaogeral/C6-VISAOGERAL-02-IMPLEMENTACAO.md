# C6-VISAOGERAL-02 — IMPLEMENTAÇÃO DO CONTEXTO ÚNICO

**Classificação:** relatório de implementação. Não é auditoria independente nem aprovação da etapa.
**Data:** 2026-11-28.
**Branch:** `feat/app-layout-redesign`.
**Código-base:** `13e06b4`.
**Metodologia aplicada:** [`METODOLOGIA-C6-VISAOGERAL-02.md`](METODOLOGIA-C6-VISAOGERAL-02.md).

## 1. Objetivo e escopo

Integrar Visão Geral (`viewDashboard`) e Dashboard (`viewDash`) em uma única experiência analítica com contexto compartilhado de período, conta e comparação.

### Implementado

- Uma única barra de filtros, visível nas duas experiências.
- Período `3m` disponível na barra compartilhada.
- Mesmo estado `dashFilters` para as duas views.
- Visão Geral com métricas, gráfico de fluxo e entradas por categoria derivados do contexto selecionado.
- Score global, independente da conta selecionada, com pesos e limites preservados.
- Reserva financeira global.
- Comparação de período com intervalo anterior equivalente.
- Comparativo mensal mantido como bloco complementar.

### Fora de escopo e não alterado

- Início, `#inicioPeriodSelect`, `#inicioBudgets`, `renderInicioBudgets()` e hosts da Início.
- Pesos e limites de score.
- Terceiro renderizador financeiro.
- Segunda estrutura de filtros.
- C.O.D.E. consolidado da unidade.
- Merge, release, deploy e `main`.
- C6-VISAOGERAL-03.

## 2. Arquivos alterados

| Arquivo | Tipo | Finalidade |
|---|---|---|
| `index.html` | produção | Move `#dashFilterBar` para `#dashFilterShell`; adiciona botão `3m`; mantém `#viewDash` e `#viewDashboard` separados. |
| `style/dashboard-chat.css` | produção | Visibilidade do shell por aba; seletores do filtro ajustados; grade de 6 colunas; deltas na Visão Geral. |
| `js/20-dashboard.js` | produção | Override de conta em `dashBuildScope()`; `buildDashboardSummary(options)`; score/reserva globais; Visão Geral contextual. |
| `js/99-init.js` | produção | `renderDashboardViews()`, `refreshAll`, filtros e `switchTab` coordenados. |
| `e2e/smoke/visao-geral-contexto.spec.js` | teste | Dez verificações obrigatórias da C6-VISAOGERAL-02. |
| `docs/auditorias/c6-visaogeral/METODOLOGIA-C6-VISAOGERAL-02.md` | documento | Metodologia utilizada no processo. |
| `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-02-IMPLEMENTACAO.md` | documento | Este relatório. |
| `docs/README.md` | documento | Indexação dos novos documentos. |

## 3. Funções reaproveitadas e alteradas

| Função | Ação | Observação |
|---|---|---|
| `dashFilters` | reutilizada | Única fonte de verdade de período, conta e comparação. |
| `dashRange()` | reutilizada | Intervalo atual e anterior, inclusive personalizado. |
| `dashBuildScope(range, account)` | alterada | Parâmetro opcional de conta; chamadas antigas mantidas. |
| `buildDashboardSummary(options)` | alterada | Aceita `{ account }`; expõe `account.id` efetivo; score usa `globalFlow`. |
| `dashHealthRows(..., globalFlow)` | alterada | Reserva financeira calculada com fluxo global. |
| `renderDashboardTab()` | reutilizada | Continua responsável pelo `#dashContent`. |
| `renderAdvancedDashboard()` | alterada com fronteira | Apenas os hosts da Visão Geral passaram a usar o contexto compartilhado; Início e mini-resumo preservados. |
| `dashSyncFilterUI()` | reutilizada | Agora também sincronizada quando a aba ativa é `dashboard`. |
| `renderDashboardViews()` | criada | Coordena as duas renderizações sem novo renderer. |
| `window.LivroCaixaDashboard.refreshAll` | criado | API de verificação; `refresh` permanece como `renderDashboardTab`. |

## 4. Contexto compartilhado

- `#dashFilterShell` é exibido somente em `body[data-tab="dash"]` e `body[data-tab="dashboard"]`.
- `#dashFilterBar` continua com o mesmo id e os mesmos ids internos; listeners existentes foram mantidos.
- Botões de período: `7d`, `30d`, `3m`, `6m`, `1y` e personalizado.
- Alterar período, conta ou comparação chama `dashSaveFilters()` e `renderDashboardViews()`.
- Em `dash`, `renderDashboardTab()` atualiza `#dashContent` e sincroniza a barra.
- Em `dashboard`, `renderDashboardViews()` atualiza `#advancedDashboard` e chama `dashSyncFilterUI()` diretamente.
- `switchTab('dash')` e `switchTab('dashboard')` usam a mesma função de re-render.
- `#inicioPeriodSelect` não foi alterado; permanece como dívida técnica A-05 documentada.

## 5. Regras de escopo implementadas

| Indicador | Escopo implementado | Evidência |
|---|---|---|
| Entradas e saídas | Período + conta | `dashBuildScope(range, accountFilter)`, testes de conta |
| Resultado e fluxo | Período + conta | `buildDashboardSummary()` |
| Comparação de período | Intervalo anterior equivalente | `dashRange(true)`; teste com 7d e custom |
| Comparativo mensal | Mês corrente × anterior, complementar | `dashMonthComparison()` inalterado |
| Score | Global quanto a conta; período preservado | `globalFlow` em `dashScoreComponents()` |
| Patrimônio atual | Global | `dashPatrimonyAt(today)` |
| Compromissos globais | Global | `dashObligations()` inalterado |
| Metas e orçamentos | Escopo próprio preservado | `dashGoalRows()`, `dashBudgetRows()` inalterados |
| Reserva financeira | Global | `dashHealthRows(..., globalFlow)` |

**Nota:** os rótulos “Entradas no mês” e “Saídas no mês” foram preservados para compatibilidade com o teste aprovado da Início; os valores acompanham o contexto selecionado. Essa é uma limitação de nomenclatura registrada, não uma mudança visual.

## 6. Comparações

### Comparação de período

- Usa `dashRange(false)` e `dashRange(true)`.
- Para `7d`: atual `[hoje-6, hoje]`, anterior `[hoje-13, hoje-7]`.
- Para meses: anterior alinhado ao primeiro dia do mês.
- Para `custom`: anterior com a mesma duração imediatamente antes de `customStart`.
- Deltas exibidos nos KPIs do dash e nos KPIs da Visão Geral quando `dashFilters.compare` está ativo.

### Comparativo mensal

- Permanece em `dashMonthComparison()`.
- Compara mês corrente com mês anterior, independentemente de `dashFilters.period`.
- Continua identificado na seção 07 do dash como comparativo mensal.
- Não foi fundido com a comparação de período.

## 7. Testes executados

### Suíte nova — C6-VISAOGERAL-02

Run isolado: `local-d7f19ea3-d22f-4064-bd11-cdb43a7a86ff` — **11 passed**.

| # | Verificação | Resultado |
|---:|---|---|
| 1 | Período alterado na Visão Geral refletido no Dashboard | PASS |
| 2 | Período alterado no Dashboard refletido na Visão Geral | PASS |
| 3 | Conta alterada em uma experiência refletida na outra | PASS |
| 4 | Período personalizado mantém datas corretas | PASS |
| 5 | Comparação usa intervalo anterior equivalente | PASS |
| 6 | Comparativo mensal independente do período | PASS |
| 7 | Score não muda ao selecionar outra conta | PASS |
| 8 | Patrimônio e reserva permanecem globais | PASS |
| 9 | Alternância não perde estado dos filtros | PASS |
| 10 | Início permanece funcional e sem regressões | PASS |
| — | Setup QA | PASS |

### Suíte smoke completa

Run final: `local-299056d9-b355-4564-8c1f-b42fef412d18` — **24 passed, 0 failed**.

- Inclui `inicio.spec.js`, `inicio-orcamentos.spec.js`, `smoke.spec.js`, `auth-diagnostic.spec.js` e o spec novo.
- QA efêmera criada; 11 documentos Firestore limpos; conta Auth excluída.
- `CLEANUP_WARNING` registrado por aviso de identidade de run interrompida anteriormente; não há falha de teste.

### Validações adicionais

| Validação | Resultado |
|---|---|
| `node --check js/20-dashboard.js` | PASS |
| `node --check js/99-init.js` | PASS |
| `node --check e2e/smoke/visao-geral-contexto.spec.js` | PASS |
| C.O.D.E. consolidado da unidade | NOT RUN |
| Firebase com dados reais | NOT RUN |
| Leitor de tela real | NOT RUN |
| Auditoria independente | NOT RUN |

## 8. Evidências

- `e2e/smoke/visao-geral-contexto.spec.js` — testes e fixtures em memória.
- `e2e/reports/results.json` — resultados da suíte final.
- `e2e/reports/html/` — relatório HTML do Playwright.
- `e2e/.artifacts/` — traces e capturas apenas em falha; a run final não gerou falhas.
- `docs/auditorias/c6-visaogeral/METODOLOGIA-C6-VISAOGERAL-02.md` — metodologia.
- Diff de produção em `index.html`, `style/dashboard-chat.css`, `js/20-dashboard.js` e `js/99-init.js`.

Não houve mudança visual ampla; por isso não foram produzidas evidências visuais antes/depois.

## 9. Preservação da Início

- Nenhum arquivo exclusivo da Início foi alterado.
- `#viewInicio`, `#inicioPeriodSelect`, `#inicioBudgets`, `.inicio-health-content` e `.next-pay-inner` permaneceram sem mudança estrutural.
- `renderAdvancedDashboard()` continua escrevendo os hosts da Início com as variáveis legadas.
- A suíte completa de Início passou na run final: `inicio.spec.js` e `inicio-orcamentos.spec.js`.
- O teste novo de Início também passou.

## 10. Limitações e pendências

- Rótulo dos KPIs da Visão Geral ainda diz “no mês”, embora os valores sigam o período selecionado.
- `3m` ainda é escrito pelo seletor da Início em `dashFilters` (A-05); comportamento preservado para não reabrir a Início.
- Comparativo mensal ainda respeita o filtro de conta por comportamento pré-existente; o período não o altera.
- Chart.js em canvas oculto não foi instrumentado.
- Dados Firebase reais e leitor de tela real não foram testados.
- C.O.D.E. consolidado da unidade fica reservado ao encerramento da C6-Visão Geral.

## 11. Veredito interno

- **Implementação:** concluída.
- **Testes locais:** PASS (24/24 smoke).
- **Aprovação:** INCONCLUSIVA — aguardando auditoria independente do ChatGPT e decisão do usuário.
- **Próxima etapa:** nenhuma. C6-VISAOGERAL-03 não foi iniciada.
