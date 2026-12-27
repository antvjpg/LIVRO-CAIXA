# C6-VISAOGERAL-02 — IMPLEMENTAÇÃO DO CONTEXTO ÚNICO

> **Nota histórica (2026-11-28/29, recorte C6 Visão Geral):** `Visão Geral`/`#viewDashboard`/`#viewDash` referem-se ao estado da época; confirmar nomenclatura/estrutura atual antes de reutilizar (AGENTS.md §2/§45).

**Classificação:** relatório de implementação. Não é aprovação final da etapa.
**Data da consolidação final:** 2026-11-29.
**Branch:** `feat/app-layout-redesign`.
**Código-base original:** `13e06b4`.
**Implementação auditada:** `3462208`.
**Correções da primeira auditoria:** `3b408bd`.
**Correções da segunda auditoria:** `1b4af7c`.
**Correções finais auditadas:** `f481a784`.
**Documentação anterior:** `90e9b97`.
**Metodologia aplicada:** [`METODOLOGIA-C6-VISAOGERAL-02.md`](METODOLOGIA-C6-VISAOGERAL-02.md).
**Evidências:** [`EVIDENCIAS-C6-VISAOGERAL-02.md`](EVIDENCIAS-C6-VISAOGERAL-02.md).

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

## 1.1 Explicação em linguagem simples

Antes desta entrega, a Visão Geral mostrava sempre o mês atual, enquanto o Dashboard seguia os filtros escolhidos pelo usuário. Se a pessoa mudava o período no Dashboard, a Visão Geral não mudava. Se escolhia uma conta, cada tela podia mostrar um número diferente.

Agora existe uma única barra de filtros. Ela aparece tanto na Visão Geral quanto no Dashboard. Quando o usuário escolhe “7 dias”, “3 meses” ou uma conta, as duas telas leem o mesmo estado e voltam a mostrar números coerentes.

Alguns números continuam globais de propósito: patrimônio, reserva, cartões, faturas, metas, orçamentos e score. Isso significa que eles não mudam só porque o usuário escolheu outra conta. O que muda com a conta são entradas, saídas, resultado e fluxo — as movimentações que realmente pertencem à conta escolhida.

A comparação também tem dois significados distintos:

- **Comparação de período:** compara o intervalo escolhido com o intervalo imediatamente anterior de mesmo tamanho.
- **Comparativo mensal:** continua comparando este mês com o mês passado, como um bloco separado e identificado.

A Início não foi mexida. Ela continua lendo os mesmos componentes de antes.

## 1.2 Correções da auditoria independente

A primeira implementação (`3462208`) foi auditada e recebeu quatro achados. Todos foram corrigidos nesta rodada:

| ID | Achado | Correção aplicada |
|---|---|---|
| AUD-01 | A Visão Geral mostrava um score de dois componentes, diferente do score global do Dashboard. | A Visão Geral passou a exibir `overviewSummary.score`, o mesmo score global de cinco componentes. O score legado da Início foi preservado. |
| AUD-02 | Taxa de poupança e despesas fixas ainda usavam o fluxo filtrado pela conta. | `dashHealthRows()` passou a receber o fluxo global para todas as cinco métricas de saúde. |
| AUD-03 | O período anterior em meses usava meses-calendário completos e podia ter duração diferente. | `dashRange(previous)` passou a calcular o intervalo anterior com a mesma duração efetiva, imediatamente antes do intervalo atual. |
| AUD-04 | A Visão Geral chamava “no mês” valores que agora representam o período escolhido. | Rótulos passaram a dizer “no período”; a descrição de entradas por categoria também foi ajustada. Nenhum texto da Início foi alterado. |

Além disso, o score passa a ficar indisponível quando não há entradas nem patrimônio suficientes. Isso foi feito sem mudar pesos ou limites: apenas o componente de atrasados deixa de ser contado quando não existe base financeira.

## 1.3 Correções finais da auditoria

A segunda auditoria, sobre `3b408bd`, aprovou os quatro achados anteriores e encontrou dois pontos restantes:

| ID | Achado | Correção aplicada |
|---|---|---|
| AUD-05 | A ajuda do score no Dashboard descrevia apenas quatro componentes. | O texto passou a listar os cinco componentes efetivos: taxa de poupança, despesas fixas, comprometimento financeiro, evolução patrimonial e atrasos. A reserva financeira não é apresentada como componente. |
| AUD-06 | O cartão de saúde da Visão Geral ainda usava `overviewNet` (filtrado por conta) para classificar o estado, enquanto o score era global. | A classificação agora vem do próprio score global (`overviewScore.label`). O alerta de fluxo negativo da conta selecionada foi mantido como texto separado, identificado como “período e conta selecionada” e com aviso de que não altera a classificação global. |

Nenhuma dessas mudanças alterou fórmula, pesos, limites ou a Início. O score legado e os componentes da Início permanecem intactos.

## 1.4 Últimos ajustes — AUD-07 e AUD-08

A auditoria de `1b4af7c` aprovou AUD-05 e a parte principal de AUD-06, mas encontrou dois pontos de apresentação:

| ID | Achado | Correção aplicada |
|---|---|---|
| AUD-07 | Com score indisponível, a Visão Geral informava o estado, mas o Dashboard omitia o cartão. | `renderDashHealth()` passou a exibir, no mesmo cartão de saúde, o estado “Score de saúde · indisponível”, com a mensagem “Sem dados suficientes para calcular o score. Registre movimentações para ver sua saúde financeira.” Nenhuma nota numérica ou classificação foi inventada. |
| AUD-08 | O alerta de fluxo dizia “conta selecionada” mesmo quando o filtro era “Todas as contas”. | O texto agora distingue os escopos: “No período, na conta [nome]...” ou “No período, considerando todas as contas...”. O cálculo do fluxo não foi alterado. |

Essas mudanças não tocaram a fórmula do score, os cinco componentes, os pesos, os limites, os filtros nem a Início.

## 2. Arquivos alterados

| Arquivo | Tipo | Finalidade |
|---|---|---|
| `index.html` | produção | Move `#dashFilterBar` para `#dashFilterShell`; adiciona botão `3m`; mantém `#viewDash` e `#viewDashboard` separados. |
| `style/dashboard-chat.css` | produção | Visibilidade do shell por aba; seletores do filtro ajustados; grade de 6 colunas; deltas na Visão Geral. |
| `js/20-dashboard.js` | produção | Override de conta em `dashBuildScope()`; `buildDashboardSummary(options)`; score/reserva globais; Visão Geral contextual. |
| `js/99-init.js` | produção | `renderDashboardViews()`, `refreshAll`, filtros e `switchTab` coordenados. |
| `e2e/smoke/visao-geral-contexto.spec.js` | teste | 25 casos funcionais, incluindo as verificações obrigatórias originais, AUD-05/06 e AUD-07/08. |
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
| Score | Global quanto a conta; período preservado; mesmo valor nas duas telas | `globalFlow` em `dashScoreComponents()`; `overviewSummary.score` na Visão Geral |
| Patrimônio atual | Global | `dashPatrimonyAt(today)` |
| Compromissos globais | Global | `dashObligations()` inalterado |
| Metas e orçamentos | Escopo próprio preservado | `dashGoalRows()`, `dashBudgetRows()` inalterados |
| Reserva financeira | Global | `dashHealthRows(..., globalFlow)` |

**Nota:** os rótulos da Visão Geral foram corrigidos para “Entradas no período” e “Saídas no período”. O teste `inicio.spec.js` teve apenas a expectativa desses rótulos atualizada; nenhum componente, texto ou comportamento da Início foi alterado.

## 6. Comparações

### Comparação de período

- Usa `dashRange(false)` e `dashRange(true)`.
- Para `7d`: atual `[hoje-6, hoje]`, anterior `[hoje-13, hoje-7]`.
- Para meses: anterior alinhado ao primeiro dia do mês.
- Para `custom`: anterior com a mesma duração imediatamente antes de `customStart`.
- A regra é a mesma para todos os períodos: calcular a duração do intervalo atual, terminar o intervalo anterior um dia antes do início atual e voltar essa mesma quantidade de dias.
- Exemplos com data atual `28/11/2026`:
  - `3m`: atual `01/09/2026–28/11/2026` (89 dias); anterior `04/06/2026–31/08/2026` (89 dias).
  - `6m`: atual `01/06/2026–28/11/2026` (181 dias); anterior `02/12/2025–31/05/2026` (181 dias).
  - `1y`: atual `01/12/2025–28/11/2026` (363 dias); anterior `03/12/2024–30/11/2025` (363 dias).
- Não há lacuna nem sobreposição: o fim do período anterior é sempre o dia imediatamente anterior ao início do atual.
- Deltas exibidos nos KPIs do dash e nos KPIs da Visão Geral quando `dashFilters.compare` está ativo.

### Comparativo mensal

- Permanece em `dashMonthComparison()`.
- Compara mês corrente com mês anterior, independentemente de `dashFilters.period`.
- Continua identificado na seção 07 do dash como comparativo mensal.
- Não foi fundido com a comparação de período.

## 7. Testes executados

### Suíte nova — C6-VISAOGERAL-02

Run isolado da implementação original: `local-d7f19ea3-d22f-4064-bd11-cdb43a7a86ff` — 11 passed.
Run isolado das primeiras correções: `local-8a3bfe0f-886a-4831-89b9-82d26d24f39c` — 18 passed, 1 failed por fixture vazia aplicada depois do render.
Run direcionado corrigido: `local-f8ff6ea7-a939-457b-a1b9-647c7554daab` — 2 passed.
Run da primeira rodada corrigida: `local-b2e3fa91-2f9e-4b19-91e3-700ea1aa7b2a` — 32 passed.
Run da suíte nova com AUD-05/06: `local-da069254-b10b-4f0c-b154-aaff7fe6e7ae` — 23 passed, 1 failed por texto “conta selecionados” no alerta contextual.
Run direcionado do texto corrigido: `local-17c17257-ed93-48b2-a563-043fd463f83f` — 2 passed.
Run da suíte completa anterior: `local-82a82cf0-1e15-4a30-9f24-038343348c45` — 37 passed.
Run focado de AUD-07/AUD-08: `local-58153a92-6c6f-4b7e-8b08-6e280dc493c2` — 6 passed.
Run do spec novo após AUD-07/08: `local-ffc2f430-3bba-4052-9404-9a77ddc47750` — 26 passed.
Run final da suíte completa: `local-234f4808-bbe6-42d1-8d77-d4ccc98575de` — **39 passed, 0 failed, 0 blocked**.

| # | Verificação | Resultado |
|---:|---|---|
| 1 | Período alterado na Visão Geral refletido no Dashboard | PASS |
| 2 | Período alterado no Dashboard refletido na Visão Geral | PASS |
| 3 | Conta alterada em uma experiência refletida na outra; entradas, saídas e resultado filtrados | PASS |
| 4 | Período personalizado mantém datas corretas | PASS |
| 5 | Comparação de 7 dias usa intervalo anterior equivalente | PASS |
| 6 | Comparação de 3 meses com duração equivalente | PASS |
| 7 | Comparação de 6 meses com duração equivalente | PASS |
| 8 | Comparação de 1 ano com duração equivalente | PASS |
| 9 | Comparação personalizada com duração equivalente | PASS |
| 10 | Ausência de lacuna e sobreposição entre intervalos | PASS |
| 11 | Comparativo mensal independente do período | PASS |
| 12 | Rótulos coerentes com o período selecionado | PASS |
| 13 | Score exibido na Visão Geral igual ao do Dashboard | PASS |
| 14 | Score global inalterado ao trocar conta | PASS |
| 15 | Score indisponível é comunicado nas duas telas, sem nota fictícia | PASS |
| 16 | Cinco métricas de saúde inalteradas ao trocar conta | PASS |
| 17 | Alternância não perde estado dos filtros | PASS |
| 18 | Início permanece funcional e sem regressões | PASS |
| 19 | Ajuda do score lista os cinco componentes e não cita reserva | PASS |
| 20 | Classificação global da Visão Geral não muda ao trocar conta | PASS |
| 21 | Score e classificação coerentes entre Visão Geral e Dashboard | PASS |
| 22 | Fluxo negativo de uma conta não altera a classificação global | PASS |
| 23 | Alerta contextual de fluxo muda com a conta e está identificado | PASS |
| 24 | Score disponível continua normal nas duas telas | PASS |
| 25 | Fluxo negativo com todas as contas é identificado como agregado | PASS |
| — | Setup QA | PASS |

### Suíte smoke completa

Run final: `local-234f4808-bbe6-42d1-8d77-d4ccc98575de` — **39 passed**.

- Inclui `inicio.spec.js`, `inicio-orcamentos.spec.js`, `smoke.spec.js`, `auth-diagnostic.spec.js` e os 25 testes funcionais do spec novo.
- A expectativa de rótulos em `inicio.spec.js` foi atualizada para “Entradas no período” e “Saídas no período”; nenhum código da Início foi alterado.
- QA efêmera criada; 11 documentos Firestore limpos; conta Auth excluída.

### Validações adicionais

| Validação | Resultado |
|---|---|
| `node --check js/20-dashboard.js` | PASS |
| `node --check js/99-init.js` | PASS |
| `node --check e2e/smoke/visao-geral-contexto.spec.js` | PASS |
| C.O.D.E. consolidado da unidade | NOT RUN |
| Firebase com dados reais | NOT RUN |
| Leitor de tela real | NOT RUN |
| Nova auditoria independente das correções finais | NOT RUN |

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

- Nomenclatura da Visão Geral reconciliada: os rótulos passaram a usar “no período”.
- `3m` ainda é escrito pelo seletor da Início em `dashFilters` (A-05); comportamento preservado para não reabrir a Início.
- Comparativo mensal ainda respeita o filtro de conta por comportamento pré-existente; o período não o altera.
- Chart.js em canvas oculto não foi instrumentado.
- Dados Firebase reais e leitor de tela real não foram testados.
- C.O.D.E. consolidado da unidade fica reservado ao encerramento da C6-Visão Geral.

## 11. Veredito interno

- **Implementação:** concluída.
- **Testes locais:** PASS (39/39 smoke; run `local-234f4808-bbe6-42d1-8d77-d4ccc98575de`).
- **Aprovação:** INCONCLUSIVA — aguardando auditoria independente final da documentação reconciliada e decisão do usuário.
- **Próxima etapa:** nenhuma. C6-VISAOGERAL-03 não foi iniciada.

---

## 12. Serviços usados na execução

| Serviço | Papel em linguagem simples | O que foi feito nesta etapa |
|---|---|---|
| Servidor HTTP local | Entrega os arquivos da aplicação para o navegador em `127.0.0.1:8000`. | Iniciado com `python3 -m http.server`; resposta `200`. |
| Chromium headless | Navegador aberto sem tela, necessário no Termux. | Usado pelo Playwright via `CODE_CHROMIUM_PATH`. |
| Playwright/CDP | Playwright automatiza o navegador; CDP é um protocolo separado. | Não foi aberta sessão CDP própria nem usado `connectOverCDP`. O Playwright foi executado com Chromium explícito via `CODE_CHROMIUM_PATH`. |
| Playwright | Ferramenta que clica, preenche e lê a página automaticamente. | Executou os 39 testes da fatia smoke. |
| C.O.D.E. runner | Organiza a execução: lock, identidade QA, testes e relatório. | Executado por `npm run code:smoke`. |
| Firebase Auth / Firestore | Login e dados persistentes do app. | Conta QA efêmera; fixtures em memória; limpeza no final. |
| localStorage | Guarda os filtros entre recarregamentos. | `dashFilters` continua sendo salvo em `livrocaixa_dashboard_filters_v1`. |
| Chart.js | Desenha os gráficos. | Não foi alterado; apenas recebe os novos buckets do período. |
| Worker `/financial` | Busca indicadores de mercado. | Não foi usado nos testes desta etapa e não foi modificado. |
| Service Worker | Cache da aplicação. | Não foi modificado. |
| Git / GitHub | Histórico e publicação. | Sequência `3462208` → `3b408bd` → `1b4af7c` → `f481a784` na branch correta. |

## 13. Antes e depois do comportamento

| Situação | Antes | Depois |
|---|---|---|
| Escolher período no Dashboard | Só o Dashboard mudava. | As duas telas mudam. |
| Escolher período na Visão Geral | Não havia controle de período nela. | A barra compartilhada permite escolher e as duas telas mudam. |
| Escolher conta | O Dashboard filtrava; a Visão Geral não. | As duas telas usam a mesma conta. |
| Período `3m` | Existia no estado, mas sem botão no Dashboard. | Botão `3 meses` presente na barra compartilhada. |
| Score ao trocar conta | Mudava porque usava fluxo da conta. | Não muda: usa fluxo global. |
| Reserva ao trocar conta | Podia mudar com o fluxo da conta. | Não muda: usa fluxo global. |
| Comparação de período | Só no Dashboard. | Deltas aparecem no Dashboard e na Visão Geral. |
| Comparativo mensal | Já existia na seção 07. | Permanece separado e com o mesmo cálculo. |
| Início | Funcionava com componentes compartilhados. | Continua funcionando com os mesmos componentes e variáveis legadas. |

## 14. Como validar manualmente

1. Abra `http://127.0.0.1:8000/index.html`.
2. Entre com a conta de teste.
3. Vá para **Visão Geral** pelo menu.
4. Confirme que a barra de filtros aparece acima do conteúdo.
5. Clique em **7 dias**. Os números de entradas, saídas e fluxo devem mudar.
6. Vá para **Dashboard**. O rótulo de intervalo deve mostrar os últimos 7 dias.
7. Escolha uma conta específica. As duas telas devem mostrar o mesmo escopo de conta.
8. Marque **Comparar com período anterior**. Devem aparecer deltas nas duas telas.
9. Abra o calendário e escolha um período personalizado. As duas telas devem mostrar as mesmas datas.
10. Vá para **Início**. Os cards de saúde, próximo pagamento e orçamentos devem permanecer como antes.

Se algum passo discordar, verifique `e2e/smoke/visao-geral-contexto.spec.js`: cada passo acima tem um teste equivalente.

## 15. Onde ver as evidências

- Resumo executado e explicado em [`EVIDENCIAS-C6-VISAOGERAL-02.md`](EVIDENCIAS-C6-VISAOGERAL-02.md).
- Metodologia e serviços em [`METODOLOGIA-C6-VISAOGERAL-02.md`](METODOLOGIA-C6-VISAOGERAL-02.md).
- Resultado estruturado: `e2e/reports/results.json`.
- Relatório HTML: `e2e/reports/html/`.
- Teste novo: `e2e/smoke/visao-geral-contexto.spec.js`.
- Código alterado: `index.html`, `style/dashboard-chat.css`, `js/20-dashboard.js`, `js/99-init.js`.

Não foi produzida captura de tela porque a mudança não foi visual. A evidência foi comportamental: valores do DOM, atributos `data-period-key` e `data-account-id`, e resultado dos testes.
