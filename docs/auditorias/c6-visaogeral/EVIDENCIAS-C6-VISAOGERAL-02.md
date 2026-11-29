# Evidências — C6-VISAOGERAL-02

**Objeto:** provar, de forma reproduzível, o que foi implementado e testado na integração entre Visão Geral e Dashboard.
**Commit publicado:** `3462208b49c744defb47dfcc3f6b10fa15b31a54`.
**Código-base:** `13e06b4bca4574b33a18b734edc728974bda4e62`.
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

Run final isolado: `local-d7f19ea3-d22f-4064-bd11-cdb43a7a86ff`.
Resultado: **11 passed**, incluindo setup QA.

### 3.5 Suíte smoke completa

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke
```

Run final: `local-299056d9-b355-4564-8c1f-b42fef412d18`.
Resultado: **24 passed, 0 failed, 0 blocked**.

Saída resumida observada:

```text
QA CREATED=SIM | FIRESTORE=PASS | AUTH=PASS | CLEANUP_WARNING
24 passed (6.4m)
```

`CLEANUP_WARNING` apareceu por aviso de identidade de uma run interrompida antes da execução final. A conta QA da run final foi excluída; os 11 documentos Firestore criados no teste foram removidos.

## 4. Testes e o que cada um prova

| # | Teste | Fato provado |
|---:|---|---|
| 1 | Período alterado na Visão Geral refletido no Dashboard | O estado `dashFilters.period` é único e o Dash re-renderiza com `7d`. |
| 2 | Período alterado no Dashboard refletido na Visão Geral | `#advancedDashboard` recebe `data-period-key="3m"` e valores do período. |
| 3 | Conta alterada em uma experiência refletida na outra | `account.id` e `data-account-id` acompanham `banco_a`/`banco_b`. |
| 4 | Período personalizado mantém datas corretas | `period.start/end` preservam `customStart/customEnd`; rótulo mostra as datas. |
| 5 | Comparação usa intervalo anterior equivalente | Para `7d`, o período anterior vai de `hoje-13` a `hoje-7`; deltas aparecem. |
| 6 | Comparativo mensal permanece independente | Trocar `7d` por `1y` não altera `monthComparison.currentLabel`. |
| 7 | Score não muda ao trocar conta | `score.value` é igual com “todas as contas” e com `banco_a`. |
| 8 | Patrimônio e reserva globais | `patrimony.current` e o valor de “Reserva financeira” não mudam com a conta. |
| 9 | Alternância preserva estado | `dashFilters` continua `{period:'6m', account:'banco_b', compare:false}` após quatro trocas de aba. |
| 10 | Início sem regressão | Texto de saúde, próximo pagamento e contagem de hosts da Início permanecem idênticos. |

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
| Override de conta | `js/20-dashboard.js:593` — `dashBuildScope(range, account = dashFilters.account)`. |
| Score global | `js/20-dashboard.js:1167` — `globalFlow = dashFlowOf(dashBuildScope(range, ''))`. |
| Reserva global | `js/20-dashboard.js:922` — `dashHealthRows(..., globalFlow)`. |
| Visão Geral contextual | `js/20-dashboard.js:97` e `:242` — `overviewSummary` e atributos `data-period-key`/`data-account-id`. |
| Re-render coordenado | `js/99-init.js:779` — `renderDashboardViews()`. |
| API de verificação | `js/99-init.js:792` — `refreshAll`. |

## 7. Evidência de regressão da Início

A suíte completa incluiu os testes já aprovados:

- `e2e/smoke/inicio.spec.js` — 2 testes PASS.
- `e2e/smoke/inicio-orcamentos.spec.js` — 9 testes PASS.
- `e2e/smoke/visao-geral-contexto.spec.js` — teste 10 PASS.

Nenhum arquivo com `viewInicio`, `#inicioPeriodSelect`, `#inicioBudgets` ou `renderInicioBudgets()` foi alterado nesta entrega.

## 8. Falhas intermédias e correção

As primeiras execuções falharam por asserções mal calibradas, não por defeito de código:

| Falha | Causa | Correção |
|---|---|---|
| `rangeLabel` não continha “7 dias” | O rótulo mostra datas, não o nome do período. | Asserção passou a validar formato de data. |
| Visão Geral mostrava 1.350 em vez de 100 | Entrada antiga estava dentro de `3m`. | Fixture movida para `-400` dias. |
| Conta `banco_a` mostrava 150 | Período de 30 dias incluía o lançamento anterior. | Teste passou a usar `7d`. |
| `previous.start` diferente do esperado | Intervalo anterior de 7 dias começa em `hoje-13`. | Asserção passou a verificar início e fim corretos. |
| Teste da Início falhou ao trocar rótulos | Rótulos fazem parte do contrato aprovado da Início. | Rótulos originais preservados. |
| `currentUser is not defined` em uma run | Corrida de inicialização do app. | Helper do teste espera `typeof currentUser !== 'undefined'`. |
| Lock órfão após run interrompida | Processo morto deixou `e2e/.state/checkout.lock`. | Lock removido manualmente antes da execução final. |

Todas essas correções foram em teste/documentação; nenhuma alterou regra financeira.

## 9. Não validado

- C.O.D.E. consolidado da unidade: **NOT RUN**.
- Firebase com dados de usuário real: **NOT RUN**.
- Leitor de tela real: **NOT RUN**.
- Chart.js em canvas oculto: **NOT RUN**.
- Auditoria independente: **NOT RUN**.
