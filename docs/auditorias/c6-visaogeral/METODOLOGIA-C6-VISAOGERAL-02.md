# Metodologia — C6-VISAOGERAL-02

> **Nota histórica (2026-11-28/29, recorte C6 Visão Geral):** `Visão Geral`/`#viewDashboard`/`#viewDash` referem-se ao estado da época; confirmar nomenclatura/estrutura atual antes de reutilizar (AGENTS.md §2/§45).

**Classificação:** metodologia de implementação e verificação.
**Data da consolidação final:** 2026-11-29.
**Branch:** `feat/app-layout-redesign`.
**Código-base original:** `13e06b4`.
**Último commit funcional auditado:** `f481a784`.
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
- As asserções foram ajustadas ao comportamento real.
- Na rodada da auditoria, os rótulos da Visão Geral foram corrigidos para “no período” e a expectativa do teste foi atualizada; nenhum componente da Início foi alterado.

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
- A execução final não teve `CLEANUP_WARNING`; a conta QA foi excluída e os 11 documentos Firestore foram limpos.
- A auditoria independente precisou ser repetida após as correções; este documento registra as duas rodadas.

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
| Evidências reproduzíveis | `docs/auditorias/c6-visaogeral/EVIDENCIAS-C6-VISAOGERAL-02.md` |

---

## 6. Glossário em linguagem simples

| Termo | Significado simples |
|---|---|
| **View** | Uma tela da aplicação. `viewDashboard` é a Visão Geral; `viewDash` é o Dashboard analítico. |
| **Renderer** | Função que monta o HTML de uma tela. Não criamos um novo. |
| **Contexto** | Conjunto de valores que decide quais lançamentos entram nos cálculos: período, conta e comparação. |
| **Escopo global** | Valor que não muda quando o usuário escolhe uma conta. Exemplo: patrimônio e reserva. |
| **Fixture** | Dado falso criado só durante o teste para deixar o cálculo previsível. |
| **localStorage** | Armazenamento do navegador que sobrevive ao recarregamento da página. Aqui guarda os filtros do dashboard. |
| **CDP** | Chrome DevTools Protocol. É a “linguagem” usada para controlar o navegador Chromium. O Playwright a usa por baixo. |
| **Playwright** | Ferramenta de teste que abre o navegador, clica, preenche e lê a tela. |
| **C.O.D.E.** | Nome da infraestrutura de testes do projeto. Ela organiza identidade QA, lock, execução e relatório. |
| **QA efêmera** | Conta de teste criada pela run e excluída no final. Não é conta de usuário real. |
| **Lock** | Arquivo que impede duas execuções de teste ao mesmo tempo no mesmo checkout. |
| **Shell** | “Casca” que envolve um componente. Aqui, `#dashFilterShell` envolve a barra de filtros. |

## 7. Serviços e ferramentas envolvidos

| Serviço / ferramenta | O que faz | Como foi usado nesta etapa | Evidência |
|---|---|---|---|
| Servidor HTTP local | Entrega `index.html`, JS e CSS para o navegador. | `python3 -m http.server 8000 --bind 127.0.0.1` em segundo plano. | `curl` retornou `200`. |
| Chromium headless | Navegador sem janela gráfica. Necessário porque o ambiente é Termux/Android. | Executado via `CODE_CHROMIUM_PATH`. | `playwright.config.cjs:39-42`. |
| CDP | Protocolo de controle do Chromium. | Usado **indiretamente** pelo Playwright; não houve script CDP próprio nesta entrega. | Configuração do Playwright e execução dos testes. |
| Playwright Test | Automatiza clique, seleção, preenchimento e leitura do DOM. | Executou o projeto `smoke`. | `e2e/reports/results.json`. |
| C.O.D.E. runner | Controla lock, identidade QA, execução do Playwright e limpeza. | `npm run code:smoke` e `npm run code:smoke -- <spec>`. | `e2e/scripts/run-code.cjs`. |
| Firebase Auth / Firestore | Autenticação e dados persistentes. | Conta QA efêmera; testes com fixtures em memória; dados limpos no final. | `QA CREATED=SIM | FIRESTORE=PASS | AUTH=PASS`. |
| localStorage | Guarda `dashFilters`. | `dashSaveFilters()` persiste período, conta e comparação. | `js/20-dashboard.js:479-485`. |
| Chart.js | Desenha gráficos de fluxo e categorias. | Continua sendo usado; não foi alterado. | `js/20-dashboard.js:243` e `:331`. |
| Worker `/financial` | Fornece indicadores de mercado. | Não foi chamado pelos testes desta etapa; permanece intacto. | `js/18-render-core.js:2764`. |
| Service Worker | Cache/PWA da aplicação. | Não foi modificado. | `sw.js` registrado no bootstrap. |
| Git / GitHub | Versão e publicação. | Sequência `3462208` → `3b408bd` → `1b4af7c` → `f481a784` em `feat/app-layout-redesign`. | `git log`. |

## 8. Como reproduzir a verificação

1. Confirme a branch:

```bash
git branch --show-current
```

Deve retornar `feat/app-layout-redesign`.

2. Suba o servidor local:

```bash
nohup python3 -m http.server 8000 --bind 127.0.0.1 \
  > /data/data/com.termux/files/usr/tmp/opencode/vg-http.log 2>&1 &
```

3. Confira se a página responde:

```bash
curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8000/index.html
```

4. Execute apenas a suíte nova:

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke -- e2e/smoke/visao-geral-contexto.spec.js
```

5. Execute a fatia smoke completa, se quiser incluir a regressão da Início:

```bash
PLAYWRIGHT_BROWSERS_PATH=/data/data/com.termux/files/usr/tmp/opencode/ms-playwright \
CODE_CHROMIUM_PATH=/data/data/com.termux/files/usr/bin/chromium-browser \
npm run code:smoke
```

6. Se aparecer “lock órfão”, remova apenas o arquivo de lock:

```bash
rm e2e/.state/checkout.lock
```

Isso é necessário apenas quando uma execução anterior foi interrompida à força. Não remover lock de uma execução ativa.

## 9. Processo de uma mudança de filtro, passo a passo

1. O usuário clica em um período, escolhe uma conta ou marca/desmarca comparação.
2. O listener em `js/99-init.js` escreve o novo valor em `dashFilters`.
3. `dashSaveFilters()` salva no `localStorage`.
4. `renderDashboardViews()` chama as duas rotinas de tela.
5. Se a aba ativa é `dash`, `renderDashboardTab()` reconstrói `#dashContent`.
6. Se a aba ativa é `dashboard`, `renderAdvancedDashboard()` reconstrói `#advancedDashboard` e `dashSyncFilterUI()` atualiza a barra.
7. `buildDashboardSummary()` aplica `dashRange()`, `dashBuildScope()` e `dashFlowOf()`.
8. O score usa `globalFlow` (sem conta), enquanto entradas, saídas e fluxo usam o filtro de conta.
9. A Início não é tocada: seus hosts continuam sendo escritos pelas variáveis legadas dentro de `renderAdvancedDashboard()`.

## 10. Como o teste protege os dados

- As contas e entradas usadas nos testes são falsas e existem só na memória da página.
- `afterEach` devolve `entries`, `banks`, `categories` e `dashFilters` ao estado original.
- A conta QA é criada pelo C.O.D.E. e excluída ao final.
- Nenhum documento financeiro real é escrito.
- O `.env.local` não é usado; não há segredo no repositório.

## 11. Rodada de correção da auditoria independente

Depois da primeira publicação funcional (`3462208`), a auditoria independente encontrou quatro problemas. A correção seguiu a mesma metodologia:

1. **Confirmar o código-base:** a auditoria foi feita sobre `3462208`, não sobre a documentação `90e9b97`.
2. **Separar achado de teste:** score duplo, saúde filtrada, duração desigual e rótulos mensais eram defeitos de comportamento, não apenas texto de relatório.
3. **Corrigir na menor área possível:** nenhum renderer novo, nenhuma nova fonte de filtro e nenhuma alteração na Início.
4. **Tornar a regra explícita:** o intervalo anterior passou a ser definido pela duração efetiva do intervalo atual, com exemplos calculados e testados.
5. **Testar o valor exibido:** os testes deixaram de verificar só o objeto interno e passaram a ler o score mostrado em cada tela.
6. **Registrar execuções com falha:** a suíte com 18 passed/1 failed e o teste direcionado posterior foram documentados; nenhum resultado foi omitido.
7. **Repetir a fatia completa:** essa rodada teve 32 testes aprovados; a rodada final, após AUD-05/06, teve 37 testes aprovados.

## 12. Regra de duração equivalente — explicação simples

O intervalo anterior não é mais “os meses calendário antes do atual”. Agora a regra é:

1. Descobrir quantos dias tem o intervalo escolhido.
2. Terminar o intervalo anterior no dia imediatamente antes do início do atual.
3. Voltar essa mesma quantidade de dias para achar o início do anterior.

Assim, não há buraco entre os dois intervalos e não há sobreposição. A comparação mensal continua separada e não usa essa regra.

## 13. Rodada final — AUD-05 e AUD-06

A segunda auditoria aprovou os pontos anteriores e exigiu dois ajustes de comunicação e coerência:

1. **Texto do score:** a ajuda contextual passou a listar os cinco componentes efetivos; a reserva financeira não é apresentada como componente.
2. **Classificação da Visão Geral:** deixou de usar o fluxo da conta para classificar a saúde. Agora a classificação vem do mesmo score global exibido no Dashboard.
3. **Alerta separado:** quando a conta selecionada tem fluxo negativo, o aviso continua visível, mas com texto próprio e explicação de que não muda a classificação global.
4. **Início preservada:** o score legado, os textos e os hosts da Início não foram alterados.
5. **Verificação:** cinco testes novos foram acrescentados; a suíte final teve 37 testes aprovados, sem C.O.D.E. consolidado.

## 14. Última rodada — AUD-07 e AUD-08

A auditoria de `1b4af7c` aprovou os pontos anteriores e exigiu apenas dois ajustes de apresentação:

1. **AUD-07:** o Dashboard passou a mostrar explicitamente o estado de score indisponível no mesmo cartão de saúde, sem número ou classificação inventada.
2. **AUD-08:** o alerta de fluxo passou a distinguir conta específica de “todas as contas”.
3. **Verificação:** testes focados, spec novo e smoke completa foram executados localmente; a suíte final teve 39 testes aprovados.
4. **Guia de execução:** o procedimento local do C.O.D.E. no Termux foi documentado em [`docs/padroes/GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md`](../../padroes/GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md), com a distinção correta entre Playwright com `executablePath` e sessão CDP própria.
5. **Escopo preservado:** nenhuma fórmula, peso, limite, filtro ou comportamento da Início foi alterado.
