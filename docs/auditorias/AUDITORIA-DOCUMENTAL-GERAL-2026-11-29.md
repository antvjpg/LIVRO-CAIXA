# Auditoria documental geral — 2026-11-29

**Classificação:** varredura documental interna, somente leitura.
**Objetivo:** localizar inconsistências em todos os arquivos `.md` do projeto, sem corrigir ainda.
**HEAD examinado:** `f481a784462474e168a7a251b18956e94267c745`.
**Branch:** `feat/app-layout-redesign`.

## 1. Cobertura

Foram encontrados **1729** arquivos `.md` no filesystem. Desses:

- **1540** estão em `node_modules/`, `worker/node_modules/`, `functions/node_modules/` ou `.opencode/node_modules/` — documentação de dependências de terceiros, não versionada como conteúdo do LIVRO-CAIXA;
- **189** são arquivos `.md` do projeto, fora dessas pastas de dependências.

Os **189 arquivos do projeto** foram lidos integralmente em seis blocos de 32, 32, 32, 32, 32 e 29 arquivos. Nenhum arquivo do projeto foi pulado.

Os arquivos de dependências foram excluídos da auditoria de conteúdo por não serem documentação autoral do repositório. Se desejar, eles podem ser auditados separadamente como documentação de terceiros.

## 2. Método

1. Enumeração com `find` (as ferramentas `glob`/`grep` integradas falharam com `ripgrep execution failed`).
2. Separação dos `.md` de dependências.
3. Divisão dos 189 arquivos em seis listas.
4. Leitura completa de cada arquivo por agentes paralelos.
5. Verificação pontual dos achados mais críticos com `grep`, `find`, `test -e` e leitura direta.
6. Consolidação por tema e gravidade.

Esta é uma varredura interna. Não é auditoria independente e não substitui parecer externo.

## 3. Achados confirmados por verificação direta

| ID | Arquivo:linha | Achado | Gravidade |
|---|---|---|---|
| C-01 | `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-02-IMPLEMENTACAO.md:253` | Ainda diz que os rótulos da Visão Geral são “no mês”, mas o próprio documento registra a correção para “no período” em `:143` e `:217`. | Média |
| C-02 | `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md:404` | Diz `6 PASS, 0 FAIL, 0 BLOCKED, 2 NOT RUN`; a tabela V-01..V-08 contém 5 PASS e 3 NOT RUN. | Média |
| C-03 | `AUDIT_DOCUMENTATION_REPORT.md` (múltiplas linhas) | Cita `PHASE_B_CONSOLIDATED_REPORT.md` como relatório principal; `find` confirma que o arquivo não existe no repositório. | Alta |
| C-04 | `docs/README.md:42-43` | Referências a `tmp-c13/c6-6/...` aparecem como código, não como link Markdown. Não são links quebrados; apenas podem ser confundidos com caminhos relativos a `docs/`. | Informativo |
| C-05 | `docs/auditorias/c6-visaogeral/C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md:41,358` | Inventário diz que `3m` não tem botão no dash; estado foi resolvido na C6-VISAOGERAL-02. Precisa de nota “superado”. | Média |
| C-06 | `tmp-c13/c6-final/RELATORIO-FECHAMENTO-C6-INICIO.md:110` | “Firebase real / conta QA real — PASS (QA efêmera)” contradiz “dados reais NOT RUN” no mesmo dossiê. | Alta |
| C-07 | `tmp-c13/c6-final/MATRIZ-INDICADORES-C6-INICIO.md:13-17` | Indicadores marcados `APROVADO` enquanto o dossiê registra auditoria independente final `NOT RUN`. | Alta |
| C-08 | `docs/padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md:260` | Checklist usa branch antiga `feat/app-navigation-redesign`. | Média |
| C-09 | `docs/padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md:10` | Afirma que Termux não tem rede para CDNs, mas a própria metodologia registra CDN do Firebase com HTTP 200. O bloqueio era do harness. | Média |

## 4. Achados de alta prioridade reportados pela varredura

Estes foram reportados pelos agentes de leitura; a maioria é histórica, mas afeta confiança documental.

| Tema | Arquivos | Achado resumido |
|---|---|---|
| Contradição de aprovação C.2 | `docs/arquitetura/navegacao/ESPECIFICACAO-NAVEGACAO.md:3`, `AUDIT_DOCUMENTATION_REPORT.md:3152,3397,3419` | Um documento diz “aguardando aceite / não é aprovação”; outro diz C.2 aprovada. Falta data/SHA que indique qual prevalece. |
| Vereditos em R2 | `docs/auditorias/c4-v05-b/RELATORIO-FINAL-R2-*.md`, `INDICE-EVIDENCIAS*.md`, `tmp-c13/r2-6-*` | Vários “aprovado”, “reprovado”, “aguardando auditoria” convivem sem ponteiro de rodada. |
| Contagens que não fecham | `AUDIT_DOCUMENTATION_REPORT.md:2000`, `RELATORIO-VALIDACAO-CONTROLADA-R2-4.md:22,139`, `R2-5.md:28-29`, `R2-5-1.md:24,135-145`, `tmp-c13/c4-relatorio-tecnico.md:186-197` | Somas de PASS/FAIL/BLOCKED e números de arquivos/achados divergem das tabelas. Exemplo: “72/72” com grupos que somam 49; “84 PASS” com 2 FAIL. |
| Hashes divergentes | `RELATORIO-FINAL-R2-1.md:167,278`, `RELATORIO-FINAL-R2-2.md:154,232,303`, `tmp-c13/c4-accent-relatorio.md:47`, `tmp-c13/r2-6-4/RELATORIO-FASE6.md:9-10` | `meta.hash`, hash calculado e “SHA-256 verificado” são usados como se fossem o mesmo valor. |
| Relatórios C.O.D.E. antigos reintentados | `e2e/reports/CODE-relatorio-2026-11-07.md`, `...11-16.md`, `...11-17.md`, `tmp-c13/c6-final/CODE-relatorio-2026-11-28.md` | Mesmos resultados antigos com datas de geração diferentes; horário de fim diverge do `Concluído em`. Alguns incluem testes da LIA removida sem aviso histórico. |
| Links/caminhos ausentes | `AUDIT_DOCUMENTATION_REPORT.md` (`PHASE_B...`), `tmp-c13/c6-2/complementacao-e2e/RELATORIO.md:40,83-84`, `tmp-c13/c6-3/refinamento-visual/RELATORIO-CORRECAO.md:105`, `INDICE-EVIDENCIAS-R2-5-4.md:111-113` | Arquivos citados inexistentes ou caminhos relativos incorretos. |
| Proceduretos negados e afirmados | `tmp-c13/c4-relatorio-tecnico.md:58,67`, `COMPARACAO-R1-R2-R2-1.md:83,110`, `DIAGNOSTICO-R2-1.md:13` | “Execução real via CDP” convive com “não executado / getWinningRule nunca chamada”. |

## 5. Achados médios e baixos

A varredura também encontrou, em grande quantidade:

- **Histórico tratado como vigente:** SHAs antigos, branches renomeadas, estados “em implementação”, recomendações sobre LIA/OCR removidos, “último run verde” desatualizado.
- **Nomenclatura e contagens inconsistentes:** `T1–T20` vs `T1–T13`, 46 vs 51 seletores, 22 vs 20 execuções, 327 vs 328 hashes, 142 vs 149 arquivos C.4.
- **Idioma e ortografia:** palavras em inglês/espanhol/francês/chinês em relatórios em português, acentos ausentes, erros como `getComputadoStyle`, `a ottenção`, `affecta`, `fonte de verdadede`, `Injzar`.
- **Placeholders e texto temporário:** “serão atualizadas”, “pendente”, “—” em tabelas de evidência, “TODO list”, “commit pendente”.
- **Matrizes duplicadas sem versão:** várias `MATRIZ.md` idênticas em `tmp-c13/c6-3/refinamento-visual/.../prints/`, sem indicar qual é canônica.
- **Avisos de histórico insuficientes:** relatórios antigos de C.4, R2, C.O.D.E. e auditoria visual precisam de cabeçalho explícito “snapshot histórico”.

## 6. Achados que merecem atenção imediata

Na ordem recomendada de correção documental:

1. Remover a contradição do rótulo “no mês” em `C6-VISAOGERAL-02-IMPLEMENTACAO.md:253`.
2. Corrigir a contagem V-01..V-08 em `C6-VISAOGERAL-01-INVENTARIO-FRONTEIRA.md:404`.
3. Separar “conta QA efêmera PASS” de “Firebase real NOT RUN” no dossiê C6-INÍCIO.
4. Marcar `APROVADO` em indicadores C6-INÍCIO como “aprovado na validação interna / auditoria final NOT RUN”.
5. Resolver a contradição C.2 em `ESPECIFICACAO-NAVEGACAO.md` vs `AUDIT_DOCUMENTATION_REPORT.md`.
6. Substituir ou declarar removido `PHASE_B_CONSOLIDATED_REPORT.md`.
7. Corrigir `docs/padroes/METODOLOGIA-VALIDACAO-NAVEGACAO-CDP.md` (branch e alegação de falta de rede).
8. Rotular todos os relatórios antigos do C.O.D.E. e R2 como históricos por data/commit.
9. Reconciliar contagens e hashes dos pacotes R2/C4.
10. Traduzir/corrigir artefatos linguísticos apenas onde não contradizem documentação histórica preservada.

## 7. Itens que não são problemas

- `docs/README.md:42-43` não são links quebrados; são referências em código.
- `n/d` em máscaras de conta/UID nos relatórios C.O.D.E. é anonimização, não pendência.
- A exclusão dos `.md` de `node_modules` é intencional: são documentação de terceiros, não conteúdo autoral do repositório.
- A cobertura dos 189 arquivos do projeto está completa; nenhum arquivo do projeto deixou de ser lido.

## 8. Correções aplicadas

Foram aplicadas correções documentais mínimas, sem alterar código, testes ou comportamento:

- **C6 em curso:** rótulo “no mês” removido das pendências da C6-VISAOGERAL-02; contagem V-01..V-08 corrigida para `5 PASS / 3 NOT RUN`; nota de que `3m` foi resolvido na C6-VISAOGERAL-02.
- **C6-INÍCIO:** HEAD do dossiê marcado como recorte histórico; conta QA efêmera separada de dados Firebase reais; status `APROVADO` reclassificado como `CONCLUÍDO — VALIDAÇÃO INTERNA`.
- **Navegação/padrões:** C.2.10 marcado como recorte histórico em relação à aprovação da especificação em C.2.12; branch atualizada no checklist CDP; alegação de falta de rede corrigida para bloqueio do harness; contagem histórica de `c4-v05-b` explicada.
- **C4/R2 e snapshots históricos:** rótulos de recorte histórico, distinção entre `meta.hash` e SHA-256 de arquivo, contagens divergentes sinalizadas, vereditos de auditoria independente rebaixados para validação interna, links relativos corrigidos e erros de idioma pontuais corrigidos.
- **Relatórios C.O.D.E. antigos:** reexecuções com mesma run foram marcadas como históricas, com “Gerado” distinto da data de execução e aviso de que a LIA foi removida.
- **Guia local:** `TUTORIAL-CODE-LOCAL-TERMUX.md` foi renomeado para `GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md` e reescrito para descrever corretamente wrapper, Playwright, Chromium explícito, CDP e `PLAYWRIGHT_BROWSERS_PATH`.

Correções que exigem decisão técnica ou verificação externa foram registradas como históricas/sinalizadas, não reescritas com valores inventados.

## 9. Estado final

Nenhuma alteração funcional foi feita. O repositório permanece na branch `feat/app-layout-redesign`. As alterações documentais ficam pendentes de commit.
