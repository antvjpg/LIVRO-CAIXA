# Metodologia — C6-VISAOGERAL-02

**Classificação:** metodologia de implementação e verificação.
**Data:** 2026-11-28.
**Branch:** `feat/app-layout-redesign`.
**Código-base:** `13e06b4`.
**Escopo:** contexto único de período, conta e comparação entre `viewDashboard` e `viewDash`.

## 1. Princípios aplicados

1. O inventário aprovado em `C6-VISAOGERAL-01` foi lido antes de qualquer alteração.
2. A estratégia foi apresentada antes da implementação.
3. Nenhuma alteração foi feita na aba Início, em regras de score, em merge, release ou deploy.
4. O C.O.D.E. consolidado da unidade não foi executado.
5. A infraestrutura existente foi reutilizada: `dashFilters`, `dashRange()`, `dashBuildScope()`, `buildDashboardSummary()`, `renderDashboardTab()` e `renderAdvancedDashboard()`.
6. Nenhum terceiro renderizador financeiro, segundo estado de filtro ou novo harness de teste foi criado.

## 2. Sequência metodológica

### Fase 1 — Confirmação do estado

- `git status --short`, `git branch --show-current` e `git rev-parse HEAD`.
- Verificação de que não havia commits posteriores ao inventário.
- Leitura de `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md` e do índice de evidências.
- Inspeção estática de `index.html`, `js/20-dashboard.js`, `js/99-init.js`, `js/18-render-core.js`, `js/24-automation-render.js` e `style/dashboard-chat.css`.

### Fase 2 — Definição da fronteira

- A barra `#dashFilterBar` foi mantida como **uma única** estrutura de filtros.
- Ela foi movida para `#dashFilterShell`, visível somente quando `body[data-tab]` é `dash` ou `dashboard`.
- Os ids `#dashPeriodLabel`, `#dashAccountFilter`, `#dashCompare`, `#dashRangeLabel` e `#dashCustomPeriodBtn` foram preservados.
- O seletor `#inicioPeriodSelect` e os hosts da Início não foram alterados.

### Fase 3 — Implementação por contrato explícito

- `dashBuildScope(range, account)` passou a aceitar override de conta sem alterar chamadas existentes.
- `buildDashboardSummary(options)` passou a aceitar `{ account }` para cálculos globais sem mutar `dashFilters`.
- O score do dash passou a consumir `globalFlow`, calculado com `dashBuildScope(range, '')`.
- `dashHealthRows()` passou a receber `globalFlow` para manter a reserva financeira global.
- `renderAdvancedDashboard()` continuou com as variáveis legadas para Início, mini-resumo e próximo pagamento; apenas os hosts da Visão Geral passaram a derivar de `buildDashboardSummary()`.

### Fase 4 — Re-render coordenado

- `renderDashboardViews()` centraliza `renderAdvancedDashboard()` + `renderDashboardTab()`.
- Filtros, período personalizado e `switchTab('dash'|'dashboard')` passaram a usar essa função.
- Em `dashboard`, onde `renderDashboardTab()` tem guarda de aba, `dashSyncFilterUI()` é chamado diretamente.
- `window.LivroCaixaDashboard.refreshAll` foi exposto para verificação automatizada sem criar novo renderer.

### Fase 5 — Verificação

- Fixtures financeiras foram injetadas **somente em memória** dentro do contexto da página.
- `afterEach` restaura `entries`, `banks`, `categories` e `dashFilters`, além de salvar os filtros originais.
- Nenhum dado financeiro real foi usado.
- A conta QA foi efêmera, criada e excluída pelo C.O.D.E.
- Os testes foram executados pelo runner existente, via projeto `smoke`, com `CODE_CHROMIUM_PATH` e `PLAYWRIGHT_BROWSERS_PATH`.

### Fase 6 — Correção de asserções

- As primeiras execuções falharam por expectativas de formato, não por defeito de implementação:
  - `#dashRangeLabel` exibe datas (`dd/mm a dd/mm/aaaa`), não rótulos como “7 dias”.
  - O intervalo anterior de 7 dias começa em `hoje-13` e termina em `hoje-7`.
  - A conta `banco_a` no período de 30 dias inclui o lançamento do período anterior.
  - O rótulo “Entradas no mês” foi preservado para compatibilidade com o teste aprovado da Início.
- As asserções foram ajustadas ao comportamento real e a suíte final passou integralmente.

## 3. Classificação das evidências

| Tipo | Como foi tratado |
|---|---|
| Fato observado | Código lido, diff revisado, teste executado com resultado registrado |
| Inferência | Identificada explicitamente quando não houve execução direta |
| Não validado | Declarado como `NOT RUN` ou limitação |
| Resultado esperado | Nunca apresentado como resultado observado |
| Aprovação independente | Não declarada; depende de auditoria posterior |

## 4. Limitações metodológicas

- Não foi executado o C.O.D.E. consolidado de toda a unidade.
- Não foram usados dados Firebase reais.
- Não foi feito teste de leitor de tela real.
- Não foi medido o comportamento de Chart.js em canvas oculto.
- A execução completa teve `CLEANUP_WARNING` por aviso de identidade de uma run interrompida anteriormente; a conta QA da run final foi excluída e o lock órfão foi removido manualmente antes da execução final.
- O rótulo “Entradas no mês” foi preservado por compatibilidade, embora os valores acompanhem o período selecionado.

## 5. Rastreabilidade

| Etapa | Evidência |
|---|---|
| Inventário aprovado | `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md` |
| Estratégia pré-implementação | Registro da sessão e documentação de implementação |
| Contexto compartilhado | `index.html`, `js/99-init.js`, `js/20-dashboard.js` |
| Escopo global | `buildDashboardSummary()`, `dashBuildScope()`, `dashHealthRows()` |
| Testes | `e2e/smoke/visao-geral-contexto.spec.js`, `e2e/reports/results.json` |
| Regressão da Início | `e2e/smoke/inicio.spec.js`, `e2e/smoke/inicio-orcamentos.spec.js` |
| Resultado final | `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-02-IMPLEMENTACAO.md` |
