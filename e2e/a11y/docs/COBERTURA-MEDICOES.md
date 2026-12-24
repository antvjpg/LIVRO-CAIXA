# Cobertura de medições A11Y

> Atualizado em 24/12/2026 (HEAD `10dde17a` + medidas estendidas e critérios RM).
> `[x]` = medido pelo harness atual · `[ ]` = ainda não medido.
> Alvo de conformidade do projeto: **WCAG 2.2 nível AA** (`wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa`).
> Marcar como medido exige evidência executada; ausência de violação não é aprovação.

## Runtime axe-core

- [x] 9 abas × 3 viewports (320/768/1280) no spec autenticado B7.
- [x] axe na URL pública/local sem autenticação (`run-axe.cjs`).
- [x] Modal de novo lançamento em 3 viewports.
- [x] Página de Menu dedicada em 3 viewports.
- [x] Contraste de texto nos 10 temas × 10 estados, em 1280 (`wcag143`).
- [x] Contraste de **componentes não textuais** (WCAG 1.4.11: ícones, bordas, indicadores) via medidas estendidas da B7 em 1280px (núcleo `runtime/non-text-contrast.cjs`, integrado em 24/12/2026).
- [ ] Contraste dos 10 temas em 320 e 768.
- [ ] Contraste por tema com todas as regras axe (hoje só `wcag143`).
- [ ] Indicadores que dependem somente de cor (1.4.1).

## Verificações incompletas do axe (resolvidas pelas medidas estendidas)

- [x] `color-contrast` em nós sobre gradiente — medido pelo núcleo de gradiente da B7 (run 51606136866: 60 entradas, 60 CONFORME após a correção de `#userBar`/`#btnLogout`).
- [x] `aria-prohibited-attr` — corrigido no produto (82246eb8: `role="group"`, remoção de `aria-label` em contêineres sem papel nomeável).
- [x] `label-content-name-mismatch` — corrigido no produto e medido pela medida nome×visível (run 51606136866: 0 ACHADO; 12 INCONCLUSIVO são botões só com ícone).

## Layout e adaptabilidade

- [x] Overflow horizontal por aba/viewport.
- [x] Cobertura de controles e estados (loading/empty/error/validação/liveRegions/expanded).
- [ ] Reflow/zoom (1.4.10).
- [ ] Tamanho de alvo de toque (2.5.8): a regra `target-size` existe na tag `wcag22aa`, mas no axe 4.14.1 ela vem `enabled:false`; os scans por tag não a executam (a afirmação anterior de validação local não se sustenta — verificado em 24/12/2026 via `axe.getRules(['wcag22aa'])`).
- [ ] Espaçamento de texto (1.4.12).
- [ ] Orientação e mudança de breakpoint durante a sessão.

## Teclado e foco

- [x] Amostra de teclado (Tab/Shift+Tab + indicador de foco) nas nove abas no spec B7.
- [ ] Todas as abas e painéis (painéis internos além das nove abas).
- [ ] Ordem de tabulação completa.
- [ ] Foco preso e devolução de foco em todos os modais/painéis (hoje só no modal de novo lançamento).
- [ ] `Esc` em todos os overlays.

## Reduced motion

- [x] Preferência efetiva + animações ativas no spec B7.
- [x] RM Audit com 30 combinações de viewport/modo/tema + interações.
- [x] Movimento em Chart.js por `onProgress`/`onComplete` quando há dados.
- [ ] Supressão comprovada para todos os alvos do inventário (os critérios do RM Audit passaram a registrar CONFORME provado quando o gatilho executa sem movimento observável, em 24/12/2026; a comprovação depende da próxima execução em CI).

## Performance

- [x] Dimensões component, animation e paint.
- [x] Comparativo com `prefers-reduced-motion: reduce`.
- [ ] Orçamento de performance por rota/view.

## Superfícies e estados

- [x] Estados vazios/estáticos renderizados.
- [ ] Estados com dados reais preenchidos (contas, lançamentos, gráficos, tabelas).
- [x] Menu e modal de novo lançamento.
- [ ] Demais painéis (investimento, caixinha, cartão, filtros, importação, backup…).

## Leitores de tela

- [x] Auditoria semântica da árvore de acessibilidade (AX) nas 9 abas em 1280.
- [ ] Leitor físico NVDA/TalkBack/VoiceOver (limitação aceita por decisão do proprietário).
- [ ] Anúncios dinâmicos e temporização de regiões live.

## Contratos e infraestrutura

- [x] Sintaxe dos módulos A11Y.
- [x] Testes de contrato A11Y e PERF.
- [x] Testes de helpers, relatórios e integração SIM.
- [x] Matriz de temas com teste unitário (`e2e/a11y/tests/theme-matrix.test.cjs`).
- [x] Medidas estendidas na B7 (texto sobre gradiente, nome×texto visível, contraste não textual) publicadas em `medidas-estendidas-a11y.json` e resumidas no relatório global.
- [x] Varredura de interações consolidada no relatório global (job no `needs`, tabela, manifesto e limpeza de staging).

## Bloqueado no ambiente local

- [ ] Execução do spec Playwright no Termux (`Unsupported platform: android`) — `BLOCKED`; roda em CI/ubuntu.
