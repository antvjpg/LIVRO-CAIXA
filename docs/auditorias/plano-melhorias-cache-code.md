# Plano de melhoria do cache do C.O.D.E. E2E

## Status de execução (2026-12-08)

| Fase | Estado | Evidência |
|---|---|---|
| P0 | Implementado | Namespace `coded-e2e-v2`; save e restore com SHA; decisão sem `runId`; metadado regravado sempre (schema 3.0) com complete/reusable/cleanup/contagens; PR fora do cache. |
| P1 | Implementado | `e2e/scripts/cache-decision.cjs` + 15 testes; `cache-meta.cjs`; teste estático do YAML (4 casos); resumo no `GITHUB_STEP_SUMMARY`. |
| P2 | Parcial | Reuso só no mesmo SHA (feito); fast lane, análise de impacto e cache de Chromium não adotados. |
| P3 | Parcial | `concurrency` por branch (feito); documentação em `e2e/README.md` §8 (feito); `workflow_dispatch` já permite `mode=full`; retenção/tamanho do cache pendentes. |

## Objetivo

Reduzir tempo de execução sem esconder regressões:

- mesmo commit → reexecutar somente testes que falharam;
- commit diferente → executar a suíte completa;
- qualquer dúvida, falha de infraestrutura, `BLOCKED`, `FLAKY` ou cache inválido → suíte completa.

A regra central: **cache não é aprovação**. Um `--last-failed` verde significa “os testes que falharam passaram de novo”, não “todos os 10 testes passaram”.

## Diagnóstico atual

1. O cache guarda `e2e/.artifacts/last-run.json` e `last-run-meta.json`.
2. A chave inclui branch, lockfile, `run_id` e `run_attempt`.
3. O restore usa apenas o prefixo branch + lockfile.
4. A decisão exige que o `runId` do metadado seja igual ao run atual.
5. O metadado salvo não é reescrito quando já foi restaurado; ele pode continuar pertencendo à run anterior.
6. `blocked` e `flaky` não são gravados pelo passo de save; na prática, a decisão costuma lê-los como zero.
7. O resultado é conservador por acidente: quase sempre `FULL`.

## Fase P0 — Corrigir a base antes de otimizar

1. **Concluir ou reverter a edição parcial atual** de `.github/workflows/code-e2e.yml` de forma atômica. Hoje o comentário e a chave de restore já mencionam SHA, mas a decisão ainda compara `runId` e a chave de save ainda não está alinhada.
2. **Versionar o namespace do cache:** `coded-e2e-v2-...`, para invalidar caches antigos incompatíveis.
3. **Chave de save única por run:**
   ```text
   coded-e2e-v2-${os}-${lockHash}-${ref}-${sha}-${run_id}-${run_attempt}
   ```
4. **Restore restrito ao mesmo commit:**
   ```text
   coded-e2e-v2-${os}-${lockHash}-${ref}-${sha}-
   ```
5. **Remover `runId` da decisão de reuso.** `runId` pode continuar no metadado apenas como informação.
6. **Sempre regravar o metadado ao final da run**, com os dados atuais:
   - schema e versão;
   - branch e SHA atuais;
   - `runId` e `runAttempt`;
   - modo usado;
   - timestamp;
   - quantidade de falhas, `blocked`, `flaky` e `skipped`;
   - indicador `complete`/`reusable`;
   - estado do cleanup.
7. **Não marcar como reutilizável** quando a execução não produziu resultados confiáveis:
   - Playwright não iniciou;
   - erro de infraestrutura;
   - timeout;
   - cleanup com falha;
   - `last-run.json` ausente, vazio, inválido ou de outro SHA.
8. **Tratar `skipped` como cobertura incompleta**, no mínimo para fins de reuso. Se houve skip por credencial, ambiente ou regra, a próxima execução deve ser `FULL`.
9. **Validar o JSON restaurado** antes da decisão: parse, schema mínimo, SHA, branch e indicador de completude.
10. **Manter PR totalmente fora do cache seletivo:** nem restore, nem save.

## Fase P1 — Tornar a decisão testável e observável

1. Extrair a decisão para um script pequeno, por exemplo:
   ```text
   e2e/scripts/cache-decision.cjs
   ```
   Entrada: metadados do cache e ambiente atual. Saída:
   ```json
   {"mode":"FULL","reason":"sha_changed"}
   ```
2. Criar testes `node:test` para os casos:
   - mesmo SHA, lock igual, sem blocked/flaky → `LAST-FAILED`;
   - SHA diferente → `FULL`;
   - branch diferente → `FULL`;
   - lockfile diferente → `FULL`;
   - metadado ausente/corrompido → `FULL`;
   - `blocked > 0` → `FULL`;
   - `flaky > 0` → `FULL`;
   - `skipped > 0` → `FULL`;
   - `complete=false` → `FULL`;
   - cleanup falhou → `FULL`;
   - `runId` diferente com o resto igual → `LAST-FAILED`.
3. Adicionar um teste estático do YAML garantindo:
   - chave de save contém SHA;
   - restore contém SHA;
   - decisão não compara `runId`;
   - PR não restaura/salva estado seletivo.
4. Publicar no `GITHUB_STEP_SUMMARY`:
   ```text
   CACHE MODE: LAST-FAILED
   REASON: same_sha_clean_previous_run
   CACHED SHA: ...
   CURRENT SHA: ...
   ```
5. Nunca escrever “todos os testes passaram” quando o modo foi `LAST-FAILED`.

## Fase P2 — Melhorar tempo sem perder segurança

1. **Fast lane opcional:** executar primeiro os testes que falharam para obter feedback rápido. Se passarem, executar a suíte completa antes de declarar sucesso. Reduz tempo de descoberta, não o tempo total.
2. **Reuso seletivo apenas no mesmo SHA.** É o único caso em que pular os cinco que passaram é logicamente seguro: o código não mudou.
3. **Análise de impacto em fase futura:** mapear arquivos alterados para especificações relacionadas. Só adotar depois de uma matriz de impacto comprovada e sempre com fallback conservador para suíte completa.
4. **Cache separado de dependências npm** já existe via `setup-node`; mantê-lo independente do cache de resultados.
5. **Cache de binários do Playwright/Chromium** pode ser avaliado separadamente. É grande, sensível a versão e exige invalidação por versão.

## Fase P3 — Operação

1. Adicionar `concurrency` por branch para evitar duas runs da mesma ref disputando o estado.
2. Definir retenção e monitorar o tamanho do cache.
3. Documentar em `e2e/README.md`:
   - `FULL` é o padrão;
   - `LAST-FAILED` só ocorre no mesmo SHA;
   - cache hit não é aprovação total;
   - PR nunca salva estado seletivo.
4. Permitir `workflow_dispatch` com `cache_mode=full` para forçar uma execução completa.

## Critérios de aceite

- Run 501 no **mesmo commit** da 500: pode executar somente os cinco que falharam.
- Run 501 com **qualquer mudança de código**: executa os 10.
- Cache ausente, corrompido ou de outro lockfile: executa os 10.
- Run anterior com `BLOCKED`, `FLAKY`, `skipped`, erro de infraestrutura ou cleanup falho: executa os 10.
- PR: executa os 10 e não salva cache seletivo.
- O modo e o motivo aparecem no log/resumo.
- Nenhum teste é pulado com base apenas em “passou na run anterior”.
