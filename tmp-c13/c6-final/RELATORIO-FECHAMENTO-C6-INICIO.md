# DOSSIÊ DE FECHAMENTO CONSOLIDADO — C6-INÍCIO

> Dossiê de fechamento com run consolidada do C.O.D.E. executada. Não é auditoria independente final.

## 1. Identificação

- **Repositório:** LIVRO-CAIXA
- **Branch:** `feat/app-layout-redesign`
- **HEAD no fechamento da Início (recorte histórico):** `84ede85972e372e7031862b9036c6f392ae13031`
- **Sincronização:** `origin/feat/app-layout-redesign...HEAD = 0 0`
- **Working tree:** limpo no SHA acima antes desta correção documental.
- **Base C6:** `db5bdb9`
- **Auditoria inicial:** 2026-11-26 · **Atualização do dossiê:** 2026-11-29
- **Escopo:** aba Início, indicadores C6-01 a C6-09.
- **Fora de escopo:** merge, release, deploy e outra aba. A run consolidada do C.O.D.E. foi executada nesta etapa.

## 2. Sequência acumulada

| Commit | Finalidade |
|---|---|
| `f14955d` | Bloco de Orçamentos na Início, auditoria de isolamento e evidências C6-03. |
| `0ce0085` | Uniformização da BNI e prints finais. |
| `651c081` | Resolução das pendências de isolamento C6-03. |
| `de4ee7f` | Distinção do estado vazio por ciclo nos orçamentos. |
| `bdfb965` | Acessibilidade semântica do gráfico patrimonial (C6-05). |
| `d0e9be2` | Cascata CSS R01/R02/R03 e documentação (C6-06). |
| `de008f1` | Teste E2E do FAB global na Início (C6-08). |
| `470de21` | Correção da importação de fixtures do teste C6-08. |
| `7c734b6` | Validação dinâmica e correções de acessibilidade C6-09. |
| `7b5ba72` | Correção das evidências C09-01/C09-07. |
| `80edf45` | README do diretório `tmp-c13/`. |
| `805ba5d` | Correção documental de SHAs e foco no relatório C6-09. |
| `84ede85` | Run consolidada do C.O.D.E., correções de teste/infraestrutura e dossiê C6-final. |

C6-07 não possui diretório próprio, mas foi investigado: o botão local de adição foi removido em `1e78e2d`, e a necessidade funcional foi absorvida pelo FAB global, coberto em C6-08.

## 3. Auditoria final do código acumulado

### 3.1 Arquivos de produção alterados (`db5bdb9..HEAD`)

| Arquivo | Alteração acumulada |
|---|---|
| `index.html` | Host do bloco de Orçamentos, `aria-describedby`, alternativa textual oculta e região `aria-live` do estado vazio. |
| `js/18-render-core.js` | Renderer isolado de Orçamentos, contrato temporal de `budgetFor`, status por pior categoria, descrição dinâmica do gráfico, texto alternativo da série e correções de estado vazio/ARIA. |
| `js/20-dashboard.js` | Remoção do efeito colateral dos alertas de orçamento e gravação de `month` pelo ciclo financeiro. |
| `js/24-automation-render.js` | Hook guardado de `renderInicioBudgets()` em `render()` e automação. |
| `js/99-init.js` | Hook guardado de `renderInicioBudgets()` na entrada da Início. |
| `style/components.css` | Remoção de regra morta de coluna em `#balanceStrip`. |
| `style/features.css` | Card de Orçamentos, botão/ação, responsividade, BNI uniformizada, limpeza de regras redundantes e states do gráfico. |
| `style/layout.css` | BNI com `space-between` e botão ativo sem crescimento. |
| `e2e/smoke/inicio-orcamentos.spec.js` | Cobertura de cálculo, estado vazio, ciclo, navegação, isolamento e responsividade. |
| `e2e/smoke/inicio.spec.js` | Cobertura de navegação/ARIA do gráfico e teste do FAB global na Início. |

Total: **10 arquivos de produção/teste**, 792 inserções e 53 remoções. O restante do diff acumulado é documentação, JSON, prints e scripts de evidência em `tmp-c13/`.

### 3.2 Riscos arquiteturais avaliados

| Item | Situação final |
|---|---|
| Renderizadores compartilhados | `renderAdvancedDashboard()` continua compartilhado; Orçamentos da Início é renderizado por função isolada e guardada. |
| `dashFilters.period` | Compartilhamento intencional documentado; divergência com a aba `dash` registrada como pendência técnica fora do escopo C6-03. |
| `patrimonySparkVisible` | Preferência global mantida por desenho; resíduo Início ↔ Livro-Caixa documentado em C6-03, fora do escopo da Visão Geral. |
| Alertas de orçamento | Efeito colateral de render removido em `651c081`. |
| Fan-out de `render()`/`switchTab()` | Nenhuma duplicação comprovada; hooks da Início são guardados por aba. |
| Persistência | Nenhuma coleção renomeada; nenhum campo removido; escrita de `month` alinhada ao ciclo. |
| Layout/CSS | Sem `!important` novo; nenhum seletor global novo para a Início; regras mortas removidas em C6-06. |
| Acessibilidade | Estrutura aprovada em C6-05; dinâmica aprovada em C6-09 com ressalva de leitor de tela real. |

## 4. Matriz consolidada dos indicadores

A matriz detalhada está em `tmp-c13/c6-final/MATRIZ-INDICADORES-C6-INICIO.md`. Resumo:

| Indicador | Situação | Ressalva principal |
|---|---|---|
| C6-01 | Concluído como auditoria histórica. | Baseline `82b9e1b`; vários achados foram superados por C6-02..09. |
| C6-02 | Concluído no escopo de composição. | P-01 (topo) e P-03 (dados reais) permanecem; P-04 (Playwright) resolvido na run consolidada. |
| C6-03 | Correções implementadas e evidenciadas. | A-05/A-06 ficaram como dívida técnica documentada fora da Visão Geral. |
| C6-04 | Concluída no escopo de composição. | Veredito INCONCLUSIVA aplicava-se ao SHA `9cc8e7c`; estado final registrado em `db5bdb9` e reforçado por C6-06/09. |
| C6-05 | Aprovado. | Nenhuma; validação dinâmica transferida para C6-09. |
| C6-06 | Aprovado com R01/R02/R03 corrigidas. | Auditoria estática + CDP; Playwright aprovado posteriormente na run consolidada. |
| C6-07 | Resolvido pela remoção do botão local. | Sem pasta própria; função absorvida pelo FAB global e coberta em C6-08. |
| C6-08 | Aprovado após correção da importação de fixtures. | E2E executado e aprovado na run consolidada. |
| C6-09 | Aprovado. | Anúncio real por leitor de tela não testado. |

## 5. Revisão de evidências e documentação

- `tmp-c13/README.md` cataloga todo o acervo, preserva f0/C4 e registra C6-07 como resolvido pela remoção do botão local.
- Relatórios C6-03/04/05 receberam notas de recorte histórico e SHAs finais.
- Documentos normativos atualizados:
  - `docs/design-system/DOCUMENTACAO_VARIAVEIS_CSS.md`;
  - `docs/design-system/ESPECIFICACAO-VISUAL.md`;
  - `docs/arquitetura/navegacao/ESPECIFICACAO-NAVEGACAO.md`;
  - `README.md`;
  - `docs/README.md`.
- Evidências CDP disponíveis para composição, orçamentos, BNI, cascata CSS, teclado/ARIA e estado vazio.
- JSONs brutos foram preservados, incluindo `c9-resultados-v1.json`.

## 6. Validações

| Validação | Estado no dossiê | Observação |
|---|---|---|
| `git status --short` | PASS | Árvore limpa no início da preparação. |
| `git diff --check` | PASS | Sem erros de whitespace no estado atual. |
| Oracles (`149/149`) | PASS | Suíte completa executada na run consolidada. |
| Segurança (`94/94`) | PASS | Suíte completa executada na run consolidada. |
| CDP local — composição/BNI/orçamentos/A-07/P-01/P-02 | PASS | Evidências em `c6-3/`, `c6-6/` e `c6-9/`. |
| CDP local — teclado/ARIA C09-01..07 | PASS com ressalva | `c6-9/c9-resultados.json`; leitor de tela real BLOCKED. |
| Playwright local | PASS | Habilitado via `PLAYWRIGHT_BROWSERS_PATH` e `CODE_CHROMIUM_PATH` apontando para o Chromium do sistema. |
| C.O.D.E. único consolidado | PASS | **83 passed, 0 failed, 0 blocked, 0 skipped, 0 flaky** em 25m00s. |
| Conta QA efêmera | PASS | Conta temporária criada e excluída; 17 documentos Firestore limpos. |
| Firebase com dados reais de usuário | NOT RUN | Nenhum dado financeiro real foi usado. |
| Auditoria independente consolidada | NOT RUN | Pareceres independentes por indicador registrados; falta parecer final único. |

## 7. Regressões e pendências

### Pendências herdadas
- C6-02 P-01: sobreposição transitória dos elementos fixos no topo.
- C6-02 P-03: validação com dados Firebase reais (conta real; a QA efêmera foi validada).
- C6-03 A-05: alinhamento do filtro `3m` entre Início e aba `dash`.
- C6-03 A-06: resíduo de estado entre Início e Livro-Caixa.
- C6-09: anúncio real por leitor de tela.

### Correções feitas para a run consolidada

| Arquivo | Correção | Motivo |
|---|---|---|
| `playwright.config.cjs` | `launchOptions.executablePath` opcional via `CODE_CHROMIUM_PATH`. | Permitir Playwright no Termux usando o Chromium do sistema. |
| `e2e/scripts/run-code.cjs` | Invoca `node_modules/@playwright/test/cli.js` diretamente. | O binário `npx playwright` não existe localmente. |
| `e2e/smoke/inicio-orcamentos.spec.js` | Fixtures injetadas recebem `month` do ciclo automaticamente; expectativas monetárias normalizam espaços. | A Seleção por ciclo e o formatador com espaço normal causavam FAIL. |
| `e2e/smoke/inicio.spec.js` | Viewport mobile para validar `white-space` da BNI; seletor correto do rótulo de evolução; banco QA criado antes do gráfico. | O teste media BNI em desktop e esperava gráfico sem histórico. |

Nenhuma dessas correções alterou lógica financeira de produção.

### Não consideradas regressões
- BNI uniformizada em `0ce0085`.
- Orçamentos adicionados em `f14955d`.
- CSS morto removido em `d0e9be2`.
- ARIA e estado vazio ajustados em `bdfb965`/`7c734b6`.

## 8. Rodada consolidada executada

- **Comando:** `npm run code:test` com `PLAYWRIGHT_BROWSERS_PATH` e `CODE_CHROMIUM_PATH`.
- **Run:** `2026-11-28 21:05:26 UTC → 21:30:26 UTC`, duração 25m00s.
- **Resultado:** `PASS=83 FAIL=0 BLOCKED=0 SKIPPED=0 FLAKY=0`.
- **Relatório:** `e2e/reports/CODE-relatorio-2026-11-28.md` (cópia em `tmp-c13/c6-final/`).
- **Metadado:** `e2e/.artifacts/last-run-meta.json` (cópia em `tmp-c13/c6-final/`; campos `branch`/`sha`/`runId` ficaram `unknown`).
- **Contexto do SHA executado:** ver `tmp-c13/c6-final/NOTA-METADADOS-EXECUCAO.md`; não foi inventado SHA para o harness.
- **Conta QA:** efêmera, criada e excluída; `QA CREATED=SIM | FIRESTORE=PASS | AUTH=PASS`; 17 documentos removidos.
- **Specs novos coletados:** `e2e/smoke/inicio.spec.js` e `e2e/smoke/inicio-orcamentos.spec.js`.
- Smoke isolado após correções: **14/14 PASS**.

## 9. Parecer

**PRONTO PARA ENCERRAMENTO, COM RESSALVAS EXTERNAS.**

Os nove indicadores foram individualmente tratados, possuem evidências rastreáveis e a run consolidada do C.O.D.E. passou integralmente (83/83). Não há regressão comprovada nas mudanças acumuladas. Permanece como ressalva externa o anúncio real por leitor de tela e, como dívida técnica documentada, A-05/A-06. O parecer independente consolidado ainda deve ser emitido pelo usuário.

As correções documentais desta rodada foram publicadas no commit subsequente; merge, release e deploy continuam fora de escopo.
