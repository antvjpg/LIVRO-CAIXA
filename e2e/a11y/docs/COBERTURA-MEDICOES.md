# Cobertura de medições A11Y

> Atualizado em 19/12/2026 (HEAD `b5bac88c` + expansão da matriz de temas).
> `[x]` = medido pelo harness atual · `[ ]` = ainda não medido.
> Alvo de conformidade do projeto: **WCAG 2.2 nível AA** (`wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa`).
> Marcar como medido exige evidência executada; ausência de violação não é aprovação.

## Runtime axe-core

- [x] 9 abas × 3 viewports (320/768/1280) no spec autenticado B7.
- [x] axe na URL pública/local sem autenticação (`run-axe.cjs`).
- [x] Modal de novo lançamento em 3 viewports.
- [x] Página de Menu dedicada em 3 viewports.
- [x] Contraste de texto nos 10 temas × 10 estados, em 1280 (`wcag143`).
- [ ] Contraste de **componentes não textuais** (WCAG 1.4.11: ícones, bordas, indicadores).
- [ ] Contraste dos 10 temas em 320 e 768.
- [ ] Contraste por tema com todas as regras axe (hoje só `wcag143`).
- [ ] Indicadores que dependem somente de cor (1.4.1).

## Verificações incompletas do axe (pendentes de confirmação)

- [ ] `color-contrast` em nós sobre gradiente (206 nós na última execução).
- [ ] `aria-prohibited-attr` (9 nós).
- [ ] `label-content-name-mismatch` (3 nós).

## Layout e adaptabilidade

- [x] Overflow horizontal por aba/viewport.
- [x] Cobertura de controles e estados (loading/empty/error/validação/liveRegions/expanded).
- [ ] Reflow/zoom (1.4.10).
- [x] Tamanho de alvo de toque (2.5.8) via `wcag22aa` (axe) — validado localmente em Início@320, 10 temas.
- [ ] Espaçamento de texto (1.4.12).
- [ ] Orientação e mudança de breakpoint durante a sessão.

## Teclado e foco

- [x] Amostra em Início@320 (Tab + estado do foco).
- [ ] Todas as abas e painéis.
- [ ] Ordem de tabulação completa.
- [ ] Foco preso e devolução de foco em modais/painéis.
- [ ] `Esc` em todos os overlays.

## Reduced motion

- [x] Preferência efetiva + animações ativas no spec B7.
- [x] RM Audit com 30 combinações de viewport/modo/tema + interações.
- [x] Movimento em Chart.js por `onProgress`/`onComplete` quando há dados.
- [ ] Supressão comprovada para todos os alvos do inventário (itens ainda em ACHADO).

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

## Bloqueado no ambiente local

- [ ] Execução do spec Playwright no Termux (`Unsupported platform: android`) — `BLOCKED`; roda em CI/ubuntu.
