# Plano de expansão dos testes E2E por aba

> **Nota histórica (estado observado no recorte original):** nomes/estrutura de abas/views citados (incl. referências a `Visão Geral`/`viewDashboard`/`dashboard`) podem não refletir o estado atual (`inicio`/`dashboard` em partes). Confirmar no código antes de reutilizar (AGENTS.md §2/§45).

Data: 2026-12-08. Atualização: 2026-12-09 (plano Notion da Caixa incorporado).
Base original: `feat/code-accessibility`, HEAD `c6c85990`; revisão atual sobre `18b5fe32` + working tree de 09/12/2026.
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

Registro Notion de 07/12/2026: **69 casos** (`LC-01..20`, `LCN-01..30`,
`AX-LC-01..10`, `TEC-LC-01..09`), nenhum com estado individual e nenhum
registro de execução. Permanecem `NOT RUN` até execução no CI. Ver §7.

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

## 7. Testes registrados no Notion para Livro-Caixa/Caixa

Fonte: página Notion `Teste de uso — Livro-Caixa (conta de teste) — bugs e melhorias`
(`42ccf6c0-c0bd-8122-bdcb-db4ffe4a94ca`), seção
`Plano complementar — testes específicos da aba Livro-Caixa — 07/12/2026`.
A seção registra 69 casos e declara **não declarar testes executados**. Não há
coluna de estado por ID; portanto todos permanecem **NOT RUN**, nunca `PASS`.
Os IDs abaixo não substituem os achados da página Notion de teste de uso.

### 7.1 Convencionais — lançamentos e navegação (`LC-01..20`)

- `LC-01` abrir com registros existentes → lista carrega sem erro, preserva dados e valores coerentes.
- `LC-02` criar entrada válida → um único lançamento com data, valor, banco e categoria corretos.
- `LC-03` criar saída válida → um único lançamento; saldo afetado conforme a regra definida.
- `LC-04` transferência entre bancos, se disponível → origem/destino identificados e dois lados refletidos sem duplicar patrimônio.
- `LC-05` lançamento sem categoria, se permitido → ausência representada explicitamente.
- `LC-06` categoria existente → vínculo permanece após salvar e recarregar.
- `LC-07` editar descrição/observação/campos não financeiros → somente campos alterados mudam.
- `LC-08` editar valor, tipo, banco, categoria e data → totais/saldos recalculados; sem valor antigo paralelo.
- `LC-09` excluir → confirmação clara; registro removido; agregados recalculados uma única vez.
- `LC-10` cancelar criação/edição/exclusão → nenhuma alteração parcial persistida.
- `LC-11` abrir/fechar formulários por todos os controles → formulário correto, sem resíduos.
- `LC-12` reabrir após salvar → campos conforme a regra, sem reaproveitar dados.
- `LC-13` busca por termo existente → apenas correspondentes.
- `LC-14` termo inexistente e limpar → estado vazio claro; lista original restaurada.
- `LC-15` busca + filtros → interseção dos critérios, sem perder registros.
- `LC-16` navegar períodos/mês/ano → lista e totais respeitam o período.
- `LC-17` ordenar por data/outro critério → ordem estável, inclusive datas iguais.
- `LC-18` paginação/rolagem/incremental, se houver → nada some, duplica ou altera totais.
- `LC-19` estados carregamento/vazio/erro → distinguir ausência de dados de falha.
- `LC-20` recarregar e reabrir sessão → lançamentos, filtros persistentes (se previstos) e totais mantêm o comportamento documentado.

### 7.2 Não convencionais — integridade financeira e reconciliação (`LCN-01..18`)

- `LCN-01` entrada e saída mesma conta/data → saldo final = inicial + entradas − saídas.
- `LCN-02` vários na mesma data → ordenação determinística; nenhum omitido ou contado duas vezes.
- `LCN-03` retroativo → saldos históricos e atuais recalculados pela data efetiva.
- `LCN-04` editar data antiga → reordena e recalcula saldos afetados.
- `LCN-05` excluir entrada que sustenta saídas → regra de saldo negativo; sem sequência impossível.
- `LCN-06` excluir saída antiga → recálculo sem duplicidade.
- `LCN-07` entrada↔saída, se permitido → sinal, saldo e totais atualizados integralmente.
- `LCN-08` mudar banco → débito/crédito e saldos das duas contas reconciliados.
- `LCN-09` transferência entre bancos → patrimônio consolidado não aumenta nem diminui.
- `LCN-10` transferência mesmo banco, se permitida → bloqueio ou semântica explícita; sem saldo artificial.
- `LCN-11` saldo por banco × saldo inicial e movimentos → coincide com a soma cronológica.
- `LCN-12` total entradas/saídas × lista filtrada → exatamente o conjunto visível/contrato.
- `LCN-13` Livro-Caixa × Início/Dashboard → mesmo recorte e definição de patrimônio reconciliáveis.
- `LCN-14` × Caixinhas/Investimentos → transferências/aportes internos não contam como renda/patrimônio novo.
- `LCN-15` limite de mês/ano/fuso → data no período esperado, sem deslocar um dia.
- `LCN-16` data futura → regra explícita; projeção ≠ movimento efetivado.
- `LCN-17` data anterior à abertura da conta → regra de aceitação e saldo inicial sem inconsistência.
- `LCN-18` repetir por edição/recarga/reenvio → sem duplicação nem efeito duplo.

### 7.3 Não convencionais — entradas, limites e falhas (`LCN-19..30`)

- `LCN-19` vírgula/ponto/milhar → interpretação inequívoca; exibido = salvo.
- `LCN-20` casas excedentes → arredondamento ou rejeição explícita, nunca truncamento silencioso.
- `LCN-21` zero/negativo/mínimo → validação adequada ao tipo.
- `LCN-22` muito alto/próximo de limites numéricos → sem overflow, notação inesperada ou perda de precisão.
- `LCN-23` descrição/observação vazia, longa, acentos, emojis, símbolos → limites claros; conteúdo permitido preservado.
- `LCN-24` categoria/banco longo → lista, formulário e resumo utilizáveis.
- `LCN-25` duplo clique/toques em Salvar → apenas um lançamento persistido.
- `LCN-26` rede interrompida na gravação → feedback de falha; sem estado parcial ou confirmação falsa.
- `LCN-27` timeout + reenvio → idempotência; sem duplicar.
- `LCN-28` duas sessões no mesmo lançamento → conflito detectado ou política consistente.
- `LCN-29` duas sessões, saídas próximas do saldo → regra de saldo negativo sob concorrência.
- `LCN-30` fechar/recarregar durante gravação → estado final verificável (salvou ou não).

### 7.4 Acessibilidade, usabilidade e responsividade (`AX-LC-01..10`)

- `AX-LC-01` teclado em lista/filtros/ações → todos alcançáveis em ordem lógica.
- `AX-LC-02` Tab/Shift+Tab no formulário → foco permanece no diálogo.
- `AX-LC-03` fechar por botão/Escape/cancelar → foco retorna ao acionador.
- `AX-LC-04` nome acessível do diálogo por tipo → identifica a operação atual.
- `AX-LC-05` rótulos/instruções/erros → cada campo nomeado; erros associados e anunciáveis.
- `AX-LC-06` Editar/Excluir na árvore acessível → ação identifica o lançamento, não “Editar” genérico.
- `AX-LC-07` anúncio de sucesso/falha/vazio → anunciado sem busca visual.
- `AX-LC-08` contraste, foco visível, zoom, alvos → legível e operável.
- `AX-LC-09` viewport estreita/orientação → essenciais acessíveis; sem sobreposição ou corte impeditivo.
- `AX-LC-10` datas/valores/sinais por leitor de tela → não confunde entrada, saída, moeda ou data.

### 7.5 Validação técnica independente (`TEC-LC-01..09`)

- `TEC-LC-01` E2E CRUD em conta QA isolada → relatório, commit servido, ambiente e dados descartáveis identificados.
- `TEC-LC-02` leitura independente no Firestore → estado persistido direto, sem inferência da UI.
- `TEC-LC-03` UI × Firestore × oráculo → valor, sinal, data, banco, categoria e saldo reconciliados.
- `TEC-LC-04` invariantes cronológicas após criar/editar/excluir → saldos anteriores e posteriores corretos.
- `TEC-LC-05` atomicidade em falha → antes/depois sem gravação parcial.
- `TEC-LC-06` idempotência/concorrência → sem duplicidade ou saldo incorreto.
- `TEC-LC-07` autorização/isolamento → usuário só lê/altera os próprios lançamentos.
- `TEC-LC-08` reconciliar Livro-Caixa, bancos, Início, Dashboard, Caixinhas e Investimentos → mesma referência temporal e definições documentadas.
- `TEC-LC-09` build servido → hash/commit do bundle ou evidência equivalente; branch local não basta.

### 7.6 Condições de execução registradas no Notion

- Preservar contas fictícias `Banco Teste Muse` e `TESTE MUSE`; não simular exclusão, edição destrutiva, concorrência ou falha nelas.
- Testes destrutivos, de saldo insuficiente, concorrência, falha de rede e reenvio devem usar conta QA descartável ou autorização.
- Formalizar antes a regra de saldo negativo permitido/proibido.
- Cada execução registra: ID, data, URL/ambiente, commit servido, pré-condições, dados, passos, esperado, observado, evidência e método.
- Classificar como Aprovado/Reprovado/Parcial/Bloqueado/Não executado. “Não reproduzido” não é falso positivo nem correção.
- Não aprovar Livro-Caixa sem evidência de reconciliação, integridade cronológica, persistência e autorização.

### 7.7 Relação com a cobertura automatizada local

Há **um teste dedicado** da aba Caixa em
`e2e/livro-caixa/movimentacoes/movimentacao.spec.js:73`. Outros specs
(`caixinhas`, `investimentos`, `metas`, `smoke/inicio`) também abrem a aba em
passagens auxiliares, mas isso não equivale a cobertura dos fluxos da Caixa.
O plano Notion é manual/exploratório e propõe 69 casos sem IDs compartilhados
com os specs. Ele orienta a expansão, mas **não comprova cobertura
implementada**. A execução Playwright continua no CI/Linux; no Termux
permanece `NOT RUN`.
