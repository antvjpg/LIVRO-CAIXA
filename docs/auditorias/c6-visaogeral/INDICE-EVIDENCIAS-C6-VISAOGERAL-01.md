# Índice de evidências — C6-VISAOGERAL-01

> **Nota histórica (2026-11-28/29, recorte C6 Visão Geral):** `Visão Geral`/`#viewDashboard`/`#viewDash` referem-se ao estado da época; confirmar nomenclatura/estrutura atual antes de reutilizar (AGENTS.md §2/§45).

**Data do recorte:** 2026-11-28.
**Objeto:** inventário funcional e fronteira de integração de `viewDashboard` + `viewDash`.
**Commit do código examinado:** `8d1c788fccb275a81eccf02cbe293cf0e5aff8d9`.
**Commit de publicação documental auditado:** `ac363fd27063d42f8deef899e3592339b6d3a73c`.
**Relatório principal:** [`C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md`](C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md).

## 1. Estado da execução

| Item | Valor observado |
|---|---|
| Branch | `feat/app-layout-redesign` |
| HEAD do código examinado | `8d1c788fccb275a81eccf02cbe293cf0e5aff8d9` |
| Commit de publicação documental auditado | `ac363fd27063d42f8deef899e3592339b6d3a73c` |
| `git status --short` no início | vazio |
| C.O.D.E. nesta etapa | NOT RUN (restrição explícita) |
| Execução em navegador/CDP nesta etapa | NOT RUN |
| Primeira revisão independente (ChatGPT) | Executada sobre `ac363fd`; integridade aprovada; quatro achados documentais |
| Segunda revisão independente | NOT RUN (após estas correções) |
| Arquivos de código alterados | nenhum |

## 2. Comandos de verificação executados

```bash
git status --short
git branch --show-current
git rev-parse HEAD
git status -sb | head -1
```

```bash
grep -R -n -i --include='*.md' --exclude-dir=.git \
  -e 'VISAOGERAL' -e 'Visão Geral' -e 'viewDashboard' -e 'viewDash' .
```

```bash
grep -n -e 'id="viewDash"' -e 'id="viewDashboard"' \
  -e 'id="dashFilterBar"' -e 'id="dashContent"' \
  -e 'id="advancedDashboard"' -e 'id="dashboardNextPayment"' \
  -e 'id="cashflowMiniSummary"' -e 'id="viewInicio"' \
  -e 'id="inicioPeriodSelect"' -e 'id="inicioBudgets"' index.html
```

```bash
grep -n -e 'data-dash-period' -e 'data-destination' index.html
```

```bash
grep -n -e 'function renderDashboardTab' -e 'function renderAdvancedDashboard' \
  -e 'function renderDashSummary' -e 'function renderDashFlow' \
  -e 'function renderDashSpending' -e 'function renderDashCommitments' \
  -e 'function renderDashPatrimony' -e 'function renderDashHealth' \
  -e 'function renderDashComparison' -e 'function dashRenderFlowChart' \
  -e 'function renderDashIndicators' -e 'function buildDashboardSummary' \
  -e 'function dashRange' -e 'function dashBuildScope' \
  -e 'function dashPreset' -e 'function dashSyncFilterUI' \
  -e 'function dashLoadFilters' -e 'function dashSaveFilters' \
  js/20-dashboard.js js/18-render-core.js js/99-init.js js/24-automation-render.js
```

```bash
grep -n -e 'DASH_FILTERS_KEY' -e 'DASH_PERIODS' -e 'dashFilters' \
  js/20-dashboard.js js/99-init.js js/24-automation-render.js js/18-render-core.js
```

```bash
grep -n -e 'renderAdvancedDashboard()' -e 'renderInicioBudgets()' \
  -e 'renderDashboardTab()' js/24-automation-render.js js/99-init.js
```

```bash
grep -n -e 'viewDashboard' -e 'dash-kpis' style/features.css style/dashboard-chat.css
```

## 3. Evidências por afirmação

| Afirmação | Evidência direta | Classificação |
|---|---|---|
| `dash` e `dashboard` são views distintas | `index.html:293`, `index.html:323`, `js/99-init.js:441-454`; `docs/arquitetura/navegacao/ESPECIFICACAO-NAVEGACAO.md:22-27,62-88` | Fato observado |
| `renderAdvancedDashboard()` atende também a Início | `js/20-dashboard.js:82-87,118-173,180-211`; `tmp-c13/c6-3/RELATORIO-RESOLUCAO-C6-INICIO-03.md:28-49` | Fato observado |
| `renderDashboardTab()` compõe oito seções | `js/20-dashboard.js:1752-1761` | Fato observado |
| Existem 11 renderizadores mapeados | tabela do relatório principal, seção 5 | Fato observado |
| `3m` não tem botão no dash | `js/99-init.js:765-771`; `index.html:299-303`; `js/20-dashboard.js:1700-1708` | Fato observado |
| `#inicioPeriodSelect` escreve `dashFilters.period` | `js/18-render-core.js:962-975`; `index.html:251-255` | Fato observado |
| Existem dois scores 0–100 | `js/20-dashboard.js:114-117` e `:1152` + `:998-1026` | Fato observado |
| Reserva não compõe o score; atrasos é o quinto componente | `js/20-dashboard.js:998-1026` | Fato observado |
| Score do dash é híbrido | `js/20-dashboard.js:1116-1152` e `:998-1026` | Fato observado |
| `s.insights` não é consumido | `js/20-dashboard.js:1210`; busca por `.insights` sem outro consumo nos arquivos ativos | Fato observado |
| Quatro apresentações de orçamento | `js/20-dashboard.js:175,756-774,1764`; `js/18-render-core.js:3367-3410` | Fato observado |
| Filtro de conta tem cobertura parcial | `js/20-dashboard.js:1138-1212` | Fato observado |
| Cadeia `switchTab` tem três camadas | `js/99-init.js:410-460,3658-3665`; `js/legacy/patches.js:19-87` | Fato observado |
| Wrapper de renderização chama ambos os renderizadores | `js/24-automation-render.js:84,102-104` | Fato observado |
| Chart.js é CDN com fallback | `index.html:24`; `js/20-dashboard.js:321,1333-1361` | Fato observado |
| Canvas oculto pode atrasar tema | `tmp-c13/c6-3/RELATORIO-RESOLUCAO-C6-INICIO-03.md:41` | Inferência / não reproduzida |
| Restauração de aba pode renderizar antes do dado | `js/99-init.js:471-479` | Inferência / não validada |

## 4. Evidências de preservação da Início (históricas, não reexecutadas)

| Artefato | Finalidade | Estado |
|---|---|---|
| `tmp-c13/c6-final/CODE-relatorio-2026-11-28.md` | Run C.O.D.E. consolidada da Início | 83/83 PASS na entrega anterior |
| `tmp-c13/c6-final/MATRIZ-INDICADORES-C6-INICIO.md` | Matriz dos 9 indicadores C6-INÍCIO | Fechamento documental em `84ede85`/`8d1c788` |
| `e2e/smoke/inicio.spec.js` | Navegação, gráfico e FAB da Início | preservado; não executado nesta etapa |
| `e2e/smoke/inicio-orcamentos.spec.js` | Isolamento de orçamentos e alertas da Visão Geral | preservado; não executado nesta etapa |
| `tmp-c13/c6-3/RELATORIO-RESOLUCAO-C6-INICIO-03.md` | Isolamento Início ↔ Visão Geral; A-05/A-06 | registrado; sem alteração nesta etapa |

## 5. Limitações deste índice

- Não há screenshots, logs de console ou JSON gerados nesta etapa.
- Não há hash de execução própria; o único SHA relevante é o commit examinado.
- Buscas com `rg`/`glob`/`grep` integrados falharam no ambiente; foi usado `grep -R -n` via Bash.
- Nenhum resultado `NOT RUN` é apresentado como aprovação.
