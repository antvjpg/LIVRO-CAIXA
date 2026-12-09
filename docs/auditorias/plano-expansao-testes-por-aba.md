# Plano de expansão dos testes E2E por aba

Data: 2026-12-08.
Base: `feat/code-accessibility`, HEAD `c6c85990`.
Método: views de `index.html` (`viewInicio`, `viewPockets`, `viewCaixa`,
`viewInvest`, `viewProfile`, `viewDashboard`, `viewDash`, `viewCards`,
`viewBills`, `viewReceivables`, `viewGoals`), `TAB_NAMES` em
`js/99-init.js:361`, chamadas `app.openTab` e títulos dos testes de cada
`e2e/livro-caixa/**/*.spec.js`. Nenhum teste foi criado por este documento.

## 0. Regras preservadas

- Invariante no-PASS: `BLOCKED`, `NOT RUN`, `SKIPPED`, `FLAKY` e estados
  parciais nunca viram `PASS`.
- Conta QA efêmera e dados sintéticos; nunca conta real.
- Alterações em `js/` só com solicitação explícita. Este plano é de testes.
- Playwright não roda no Termux: execução real das specs é no CI/Linux.
- Um teste por comportamento; nada de asserção visual promovida a A11Y.

## 1. Mapa das abas

### Primárias (barra inferior, `data-destination`)

| Aba | View | Specs | Cobertura atual |
|---|---|---|---|
| Início | `viewInicio` | `smoke/inicio`, `smoke/inicio-orcamentos`, `smoke/visao-geral-contexto` | **Real (UI)** |
| Caixinhas | `viewPockets` | `caixinhas`, `metas`, `investimentos` | **Real (UI)** |
| Livro Caixa | `viewCaixa` | `movimentacoes/movimentacao`, `caixinhas`, `metas`, `smoke/inicio` | **Real (UI), rasa** |
| Investimentos | `viewInvest` | `investimentos/*` (3 specs) | **Real (UI)** |
| Perfil | `viewProfile` | `categorias`, `orcamento` | **Parcial** |

### Secundárias

| Aba | View | Specs | Cobertura atual |
|---|---|---|---|
| Visão Geral | `viewDashboard` | `smoke/smoke`, `smoke/visao-geral-contexto` (25), `smoke/inicio-orcamentos`, `orcamento` | **Real (UI)** |
| Dashboard legado | `viewDash` | `smoke/visao-geral-contexto` (alias `dash`) | **Parcial (alias)** |
| Cartões | `viewCards` | `cartoes`, `integracao/cartao-fatura` | **Só lógica** (sem abrir a aba) |
| Contas & Calendário | `viewBills` | — | **Sem teste** |
| Valores a receber | `viewReceivables` | `receivables` | **Real (UI)** |
| Metas | `viewGoals` | `metas` (12) | **Real (UI)** |

### Não são abas

- **LABS**: ação do drawer → `panelFeatureProfile` (`index.html:179,898`).
  Sem teste E2E.
- **LOG**: `authDiagnosticPanel` na tela de login. Coberto por
  `smoke/auth-diagnostic` (1 teste).

## 2. Diagnóstico por aba

### 2.1 Livro Caixa (`viewCaixa`) — reforço prioritário
Evidência: `movimentacoes/movimentacao.spec.js` tem **1** teste
("entrada de 1.000 e saída de 250: UI × oracle × Firestore").
Lacunas: múltiplos lançamentos, filtros, histórico, edição/exclusão,
categorias, data, transferência, valores zero/negativos/enormes,
duplicidade, console limpo, reload no meio da operação.

### 2.2 Perfil (`viewProfile`) — parcial
Evidência: só `categorias` e `orcamento` navegam para `profile`.
Lacunas: aparência/tema, PIN (Proteção local), logout, exportação/
importação de dados, diagnóstico de usuário, painéis do perfil.

### 2.3 Cartões (`viewCards`) — só lógica
Evidência: `cartoes` e `cartao-fatura` injetam `localStorage` e chamam
funções via `evaluate`; nenhum `openTab('cards')`.
Lacunas: renderização da aba, criar/editar cartão, compra, fatura,
pagamento pela UI, estado vazio, limites excedidos.

### 2.4 Contas & Calendário (`viewBills`) — sem teste
Lacunas: criar conta recorrente, calendário do mês, filtros de titular e
estado, marcar pago, atrasado, painel de lançamento, compartilhamento.

### 2.5 Valores a receber (`viewReceivables`) — coberto
Evidência: `receivables/receivables.spec.js` cobre criação, persistência
Firestore, reload na própria aba e alteração de status; oráculo `receivable`.
Lacunas restantes: recebimento parcial, vencimento/overdue na UI, filtros e
estado vazio.

### 2.6 Dashboard legado (`viewDash`) — parcial
Evidência: aberto apenas via alias `dash` em `visao-geral-contexto`.
Lacunas: decidir se é legado ativo; se sim, cobrir o próprio conteúdo; se
não, registrar retirada.

### 2.7 Início (`viewInicio`) — consolidar
Cobertura real, mas distribuída: adicionar cenários de estado vazio, dados
negativos, alertas repetidos e tema escuro já cobertos parcialmente em
`inicio-orcamentos`.

### 2.8 Metas, Caixinhas, Investimentos, Categorias, Orçamento, Visão Geral
Base boa (12, 5, 3+2+4, 9, 8, 25 testes). Reforçar com não convencionais
(seção 3) em vez de novos fluxos felizes.

## 3. Cenários não convencionais (matriz reutilizável)

Aplicar por aba quando a regra fizer sentido:

1. **Fronteiras numéricas**: zero, negativo, `0,01`, limite exato, acima do
   limite, valor enorme (10^9), 8 casas decimais, arredondamento de centavos.
2. **Entrada hostil**: descrição com `<script>`, emoji, texto com 1.000+
   caracteres, espaços somente, acento/case duplicado.
3. **Concorrência e repetição**: clique duplo no salvar, salvar durante
   reload, duas abas do app abertas, operação repetida idempotente.
4. **Persistência**: reload durante a operação, dado legado sem campo novo,
   documento incompleto no Firestore, exclusão sem tocar em outros módulos.
5. **Sessão**: sessão expirada, conta A × conta B (isolamento), sem
   permissão de escrita.
6. **Ambiente**: tema claro/escuro, viewport estreito, teclado, console sem
   erros, offline durante leitura.
7. **Datas**: virada de mês/ano, fuso America/Sao_Paulo, vencimento no
   passado, período personalizado invertido.

## 4. Plano de execução

### Fase 0 — Baseline e decisões (sem código)
- Confirmar no CI o estado atual (run verde `48145498904`).
- Decidir o destino de `viewDash` (legado ativo ou retirada documentada).
- Confirmar se "LABS" deve ganhar teste no `panelFeatureProfile`.

### Fase 1 — P0: abas sem teste
1. `e2e/livro-caixa/bills/contas-calendario.spec.js`: CRUD de conta,
   calendário, filtros, pagamento, atraso, estado vazio, reload.
2. `e2e/livro-caixa/recebiveis/recebiveis.spec.js`: CRUD, recebimento
   parcial/total, vencimento, isolamento entre contas.
3. `e2e/livro-caixa/cartoes/cartoes-ui.spec.js`: abrir `viewCards`, criar
   cartão, compra, fatura, pagamento pela UI (mantendo os testes de lógica).

### Fase 2 — P1: reforço das abas rasas
4. Expandir `movimentacoes/movimentacao.spec.js`: ≥6 cenários (múltiplas
   entradas, categoria, edição, exclusão, zero/negativo, reload).
5. Expandir `profile`: aparência/tema, PIN, logout, exportação/importação.
6. Cobrir `panelFeatureProfile` (LABS) e o `authDiagnosticPanel` além do
   abrir/fechar.

### Fase 3 — P2: não convencionais nas abas já cobertas
7. Início: estado vazio, valores negativos, alertas repetidos, tema escuro.
8. Caixa: clique duplo, reload no meio, isolamento A/B.
9. Metas/Caixinhas/Investimentos: valores grandes, datas invertidas,
   documento legado incompleto.
10. Visão Geral/Dashboard: período invertido, comparação no limite do mês.

### Fase 4 — Validação
- Executar `npx playwright test` do subconjunto no CI (Termux não roda).
- Registrar PASS/FAIL/BLOCKED/NOT RUN com o mesmo rigor do restante do C.O.D.E.
- Atualizar `e2e/README.md` (tabela de cobertura) e este documento.

## 5. Critérios de aceite

- Toda view de `TAB_NAMES` tem ao menos um spec que a abre pela UI ou uma
  decisão registrada de não cobrir (ex.: legado).
- Nenhum estado não-PASS apresentado como PASS.
- Nenhuma conta real usada; dados sintéticos e limpeza verificável.
- Cada nova spec roda no CI no projeto Playwright correspondente.

## 6. O que não fazer

- Não criar specs que chamem funções internas no lugar da UI quando o
  objetivo é cobrir a aba (os testes de lógica existentes são complementares).
- Não apagar os testes de lógica de Cartões ao adicionar os de UI.
- Não alterar `js/` para “facilitar” o teste sem pedido explícito.
- Não declarar aba coberta só porque a lógica foi testada.
