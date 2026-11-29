# Matriz de aceite — C6-INÍCIO

**HEAD no fechamento (recorte histórico):** `84ede85`
**Base C6:** `db5bdb9`  
**Status geral dos indicadores:** individualmente tratados; C.O.D.E. único executado com 83/83 PASS; falta parecer independente final.

| Indicador | Objetivo | Último SHA relevante | Resultado | Evidência principal | Ressalva aberta |
|---|---|---|---|---|---|
| C6-01 | Auditoria dinâmica inicial da Início | `82b9e1b` (histórico) | CONCLUÍDO COMO HISTÓRICO | `c6-1/RELATORIO-C6-1-INICIO.md`, `c6-1/evidencias.json`, `c6-1/screenshots/` | Baseline antigo; vários achados superados. |
| C6-02 | Composição visual da Início | `db5bdb9` | CONCLUÍDO NO ESCOPO | `c6-4/finalizacao/RELATORIO-FINALIZACAO-C6-INICIO-02.md`, `c6-4/finalizacao/bottom-spacing-map.json`, run C.O.D.E. 2026-11-28 | P-01 topo e P-03 Firebase real; P-04 resolvido na run consolidada. |
| C6-03 | Isolamento Início ↔ Visão Geral e Orçamentos | `de4ee7f`, `bdfb965`, `651c081` | CORRIGIDO NO ESCOPO | `c6-3/RELATORIO-RESOLUCAO-C6-INICIO-03.md`, `c6-3/diagnostico-*-correcao.json`, `c6-3/validacao-*.json` | A-05 (`dashFilters`/`3m`) e A-06 (`patrimonySparkVisible` ↔ caixa) documentados como dívida técnica. |
| C6-04 | Auditoria visual e hierarquia da Início | `db5bdb9` | CONCLUÍDA | `c6-4/auditoria/RELATORIO-AUDITORIA-C6-INICIO-04.md`, `c6-4/finalizacao/`, `c6-4/prints/` | `INCONCLUSIVA` era o veredito no SHA `9cc8e7c`; encerramento estabelecido em `db5bdb9` e reforçado por C6-06/09. |
| C6-05 | Acessibilidade semântica do gráfico | `bdfb965` | CONCLUÍDO — VALIDAÇÃO INTERNA | `c6-5/RELATORIO-C6-INICIO-05.md`, `c6-3/validacao-acessibilidade-grafico.json` | Nenhuma; dinâmica transferida para C6-09. |
| C6-06 | Cascata CSS da Início | `d0e9be2` | CONCLUÍDO — VALIDAÇÃO INTERNA | `c6-6/RELATORIO-AUDITORIA-C6-INICIO-06.md`, `c6-6/cascata-css.json`, `c6-6/cascata-share.json`, `c6-6/prints/` | Auditoria estática + CDP; Playwright aprovado depois na run consolidada. |
| C6-07 | Botão local de adição | `1e78e2d` | RESOLVIDO POR REMOÇÃO | `c6-1/RELATORIO-C6-1-INICIO.md`, `e2e/smoke/inicio.spec.js`, run C.O.D.E. 2026-11-28 | Sem pasta própria; controle removido e funcionalidade absorvida pelo FAB global, coberta em C6-08. |
| C6-08 | FAB global na Início | `470de21` | CONCLUÍDO — VALIDAÇÃO INTERNA | `c6-8/RELATORIO-C6-INICIO-08.md`, `e2e/smoke/inicio.spec.js`, run C.O.D.E. 2026-11-28 | E2E executado e aprovado na run consolidada. |
| C6-09 | Acessibilidade dinâmica do gráfico | `7b5ba72`, `805ba5d` | CONCLUÍDO — VALIDAÇÃO INTERNA | `c6-9/RELATORIO-C6-INICIO-09.md`, `c6-9/c9-resultados.json`, `c6-9/cdp-c9.mjs`, `c6-9/prints/` | Anúncio real por leitor de tela não testado. |

`CONCLUÍDO — VALIDAÇÃO INTERNA` significa que o indicador foi implementado e validado internamente. Não representa aprovação independente final, que permanece `NOT RUN`.

## Estados de validação

| Tipo | Estado |
|---|---|
| CDP local | PASS nos cenários executados e documentados. |
| Playwright local | PASS na run consolidada com `CODE_CHROMIUM_PATH` + `PLAYWRIGHT_BROWSERS_PATH`; bloqueio anterior era histórico. |
| C.O.D.E. consolidado | PASS — 83 passed, 0 failed, 0 blocked, 0 skipped, 0 flaky (25m). |
| Firebase real | NOT RUN. |
| Auditoria independente final | NOT RUN; pareceres por indicador registrados. |
