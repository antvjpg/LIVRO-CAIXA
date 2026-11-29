# Evidências — C6-VISAOGERAL-02

**Objeto:** provar, de forma reproduzível, o que foi implementado e testado na integração entre Visão Geral e Dashboard.
**Implementação auditada:** `3462208b49c744defb47dfcc3f6b10fa15b31a54`.
**Documentação anterior:** `90e9b9701996b759063ddaaabc1d28a5fdf7137e`.
**Código-base original:** `13e06b4bca4574b33a18b734edc728974bda4e62`.
**Data:** 2026-11-28.

## 1. Como ler este arquivo

Este documento usa três níveis de afirmação:

| Nível | Significado |
|---|---|
| **Fato observado** | Comando executado ou código lido diretamente. |
| **Inferência** | Conclusão tirada a partir do código; não foi medida em execução. |
| **Não validado** | Algo que não foi executado nesta entrega. |

Nenhum teste não executado é contado como aprovado.

## 2. Ambiente usado

| Item | Valor / caminho | Finalidade |
|---|---|---|
| Branch | `feat/app-layout-redesign` | Única branch de trabalho. |
| Commit-base | `13e06b4` | Código examinado pelo inventário. |
| Commit final | `3462208` | Publicação da implementação e documentação. |
| Servidor local | `http://127.0.0.1:8000/index.html` | Entrega dos arquivos da aplicação ao navegador. |
| Navegador | `/data/data/com.termux/files/usr/bin/chromium-browser` | Execução headless no Termux. |
| Playwright browsers | `/data/data/com.termux/files/usr/tmp/opencode/ms-playwright` | Caminho usado pelo runner. |
| Runner | `e2e/scripts/run-code.cjs` | Controla lock, identidade QA, Playwright e relatórios. |
| Projeto Playwright | `smoke` | Executa apenas a fatia de testes smoke. |

## 3. Comandos executados

### 3.1 Preparação

```bash
git status --short
git branch --show-current
git rev-parse HEAD
git log --oneline 13e06b4..HEAD
```

Resultado observado: branch correta, HEAD `13e06b4`, árvore limpa, nenhum commit posterior ao inventário.

### 3.2 Validação de sintaxe

```bash
node --check js/20-dashboard.js
node --check js/99-init.js
node --check e2e/smoke/visao-geral-contexto.spec.js
git diff --check
```

Resultado: **PASS** para os três arquivos; `git diff --check` sem erros de whitespace.

### 3.3 Servidor local

```bash
nohup python3 -m http.server 8000 --bind 127.0.0.1 \
  > /data/data/com.termux/files/usr/tmp/opencode/vg-http.log 2>&1 &
curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/index.html
```

Resultado observado: `200`.

### 3.4 Suíte nova

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke -- e2e/smoke/visao-geral-contexto.spec.js
```

Runs registrados:

| Run | Resultado | Observação |
|---|---|---|
| `local-d7f19ea3-d22f-4064-bd11-cdb43a7a86ff` | 11 passed | Suíte original, antes das correções da auditoria. |
| `local-8a3bfe0f-886a-4831-89b9-82d26d24f39c` | 18 passed, 1 failed | Nova suíte; falha por fixture vazia aplicada depois do render. |
| `local-f8ff6ea7-a939-457b-a1b9-647c7554daab` | 2 passed | Teste direcionado do score indisponível após correção da fixture. |

### 3.5 Suíte smoke completa

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke
```

Run final: `local-b2e3fa91-2f9e-4b19-91e3-700ea1aa7b2a`.
Resultado: **32 passed, 0 failed, 0 blocked**.

Saída resumida observada:

```text
QA CREATED=SIM | FIRESTORE=PASS | AUTH=PASS
32 passed (7.8m)
```

Não houve `CLEANUP_WARNING` na run final. A conta QA foi excluída e 11 documentos Firestore foram limpos.

## 4. Testes e o que cada um prova

| # | Teste | Fato provado |
|---:|---|---|
| 1 | Período alterado na Visão Geral refletido no Dashboard | `dashFilters.period` é único; o Dash re-renderiza com `7d`. |
| 2 | Período alterado no Dashboard refletido na Visão Geral | `#advancedDashboard` recebe `data-period-key="3m"` e valores do período. |
| 3 | Conta alterada em uma experiência refletida na outra | `account.id`, `data-account-id`, entradas, saídas e resultado acompanham a conta. |
| 4 | Período personalizado mantém datas corretas | `period.start/end` preservam `customStart/customEnd`. |
| 5 | Comparação de 7 dias | Intervalo anterior de `hoje-13` a `hoje-7`, com deltas nas duas telas. |
| 6 | Comparação de 3 meses | Mesma duração efetiva; sem lacuna nem sobreposição. |
| 7 | Comparação de 6 meses | Mesma duração efetiva; sem lacuna nem sobreposição. |
| 8 | Comparação de 1 ano | Mesma duração efetiva; sem lacuna nem sobreposição. |
| 9 | Comparação personalizada | Intervalo anterior imediatamente antes das datas escolhidas. |
| 10 | Intervalos sem lacuna | Fim do anterior = dia antes do início do atual em `3m`, `6m` e `1y`. |
| 11 | Comparativo mensal independente | Trocar `7d` por `1y` não altera `monthComparison.currentLabel`. |
| 12 | Rótulos coerentes | Visão Geral mostra “Entradas no período” e “Saídas no período”. |
| 13 | Score exibido igual | Visão Geral e Dashboard mostram o mesmo valor de score. |
| 14 | Score global | Trocar conta não muda score interno nem exibido. |
| 15 | Score indisponível | Sem entradas e sem base financeira, score é `null` e nenhum número aparece. |
| 16 | Saúde global | As cinco métricas de saúde não mudam ao trocar conta. |
| 17 | Alternância preserva estado | `dashFilters` continua `{period:'6m', account:'banco_b', compare:false}`. |
| 18 | Início sem regressão | Hosts e textos da Início permanecem idênticos. |

## 5. Artefatos gerados

| Artefato | Conteúdo |
|---|---|
| `e2e/reports/results.json` | Resultado estruturado da última execução Playwright. |
| `e2e/reports/html/` | Relatório HTML navegável. |
| `e2e/.artifacts/` | Traces e screenshots apenas de falhas anteriores; a run final não gerou falhas. |
| `e2e/.state/qa-session.json` | Sessão QA usada pelo projeto `smoke`. |
| `/data/data/com.termux/files/usr/tmp/opencode/vg-http.log` | Log do servidor HTTP local. |

Não há screenshot “antes/depois” porque a mudança foi funcional, não um redesign. A evidência visual equivalente é o estado do DOM verificado pelos testes (`data-period-key`, `data-account-id`, rótulos e valores).

## 6. Evidência de código

| Afirmação | Código |
|---|---|
| Filtro único | `index.html:294-320` — `#dashFilterShell` e `#dashFilterBar`. |
| Período `3m` | `index.html:302` — botão `data-dash-period="3m"`. |
| Shell visível só nas duas views | `style/dashboard-chat.css` — `body[data-tab="dash"]`, `body[data-tab="dashboard"]`. |
| Intervalo anterior equivalente | `js/20-dashboard.js:553` — `dashRange(previous)` calcula duração efetiva. |
| Override de conta | `js/20-dashboard.js:587` — `dashBuildScope(range, account = dashFilters.account)`. |
| Saúde global | `js/20-dashboard.js:916` e `:1216` — `dashHealthRows()` recebe `globalFlow` para as cinco métricas. |
| Score global | `js/20-dashboard.js:1161-1162` — `globalFlow` e `dashScoreComponents()`. |
| Score exibido na Visão Geral | `js/20-dashboard.js:244` — usa `overviewScore.value` e `overviewScore.label`. |
| Visão Geral contextual | `js/20-dashboard.js:97` e `:244` — `overviewSummary` e atributos `data-period-key`/`data-account-id`. |
| Re-render coordenado | `js/99-init.js:779` — `renderDashboardViews()`. |
| API de verificação | `js/99-init.js:792` — `refreshAll`. |

## 7. Evidência de regressão da Início

A suíte completa incluiu os testes já aprovados:

- `e2e/smoke/inicio.spec.js` — 2 testes PASS.
- `e2e/smoke/inicio-orcamentos.spec.js` — 9 testes PASS.
- `e2e/smoke/visao-geral-contexto.spec.js` — teste 18 PASS.

A expectativa de rótulos em `e2e/smoke/inicio.spec.js` foi atualizada para refletir a Visão Geral corrigida; nenhum componente da Início foi alterado. Nenhum arquivo com `viewInicio`, `#inicioPeriodSelect`, `#inicioBudgets` ou `renderInicioBudgets()` foi modificado.

## 8. Falhas intermédias e correção

As primeiras execuções falharam por asserções mal calibradas, não por defeito de código:

| Falha | Causa | Correção |
|---|---|---|
| `rangeLabel` não continha “7 dias” | O rótulo mostra datas, não o nome do período. | Asserção passou a validar formato de data. |
| Visão Geral mostrava 1.350 em vez de 100 | Entrada antiga estava dentro de `3m`. | Fixture movida para `-400` dias. |
| Conta `banco_a` mostrava 150 | Período de 30 dias incluía o lançamento anterior. | Teste passou a usar `7d`. |
| `previous.start` diferente do esperado | Intervalo anterior de 7 dias começa em `hoje-13`. | Asserção passou a verificar início e fim corretos. |
| Teste da Início falhou ao trocar rótulos na primeira rodada | A auditoria posterior exigiu rótulos de período na Visão Geral. | Rótulos da Visão Geral corrigidos; expectativa do teste atualizada; código da Início preservado. |
| `currentUser is not defined` em uma run | Corrida de inicialização do app. | Helper do teste espera `typeof currentUser !== 'undefined'`. |
| Lock órfão após run interrompida | Processo morto deixou `e2e/.state/checkout.lock`. | Lock removido manualmente antes da execução final. |
| Score indisponível falhou na suíte nova | Fixture vazia era aplicada depois do `refreshAll()`. | Fixture passou a ser aplicada antes do render. |
| Auditoria encontrou score duplo, saúde filtrada, duração desigual e rótulos mensais | Defeitos reais de `3462208`. | Correções funcionais nesta rodada; ver seção de achados no relatório de implementação. |

Todas as correções de teste foram mantidas fora da lógica financeira; as correções da auditoria foram funcionais e estão registradas com arquivos e funções alterados.

## 9. Não validado

- C.O.D.E. consolidado da unidade: **NOT RUN**.
- Firebase com dados de usuário real: **NOT RUN**.
- Leitor de tela real: **NOT RUN**.
- Chart.js em canvas oculto: **NOT RUN**.
- Auditoria independente: **NOT RUN**.
