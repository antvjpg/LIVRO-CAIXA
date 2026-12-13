# C05/C10 — Relatório final da implementação do schema semântico do a11y-record

Data: 14/12/2026
Branch: `feat/code-accessibility`
SHA da implementação: `5a92fd45a9190ed0c7553d4c05a0fc98bf6a572a`
SHA da documentação/CI: `d95b1ab9e92538e59fffe6ea73bc8587c57ca6c0`
Documento de investigação (histórico, preservado): `C05-C10-INVESTIGACAO-SCHEMA-RECORD.md`

Nenhum PASS final da B6 é declarado. C05/C10 não são encerradas.

---

## A. Diagnóstico

- `assertRecordShape` (`e2e/a11y/core/record.cjs:126`) validava SOMENTE o topo do record: 16 campos de `RECORD_FIELDS`, `executionStatus` no enum, `requestId` no formato `req_<20 hex>` e as duas versões.
- `assertA11yRecord` (`e2e/a11y/core/artifact-contract.cjs:282`) apenas delegava a `assertRecordShape`; não havia spec semântica aninhada para `a11y-record`.
- Sonda empírica no HEAD anterior (`68fd5c61`): 16 desvios aninhados foram aceitos por `assertRecordShape` (campo extra em `execution`; `runAttempt` string; campo extra em `target`; `viewport.width:-1`/`height:0`; campo extra em `viewport`; `accessibility` primitiva; objeto desconhecido em `accessibility`; `provenance` primitiva; `operationError` arbitrário; `cleanupError` arbitrário; `warnings` com objetos; `scenario` com campo extra; `profile` com `sessionRef`; `execution:null`; `target:undefined`).
- Consequência: objetos internos do record funcionavam como recipientes arbitrários após a sanitização; propriedades desconhecidas aninhadas não eram recusadas.

## B. Acertos preservados

- Mapeamento produtor/consumidor (`toA11yRecord`, `axe-runner.cjs`, `render-report.cjs`, `artifact-store.cjs`, publication-gate) mantido.
- Sonda dos 16 desvios mantida como evidência de regressão.
- Distinção estruturas controladas × payloads de terceiros preservada no desenho.
- Bloqueio registrado sobre `operationError.originalCause.raw` resolvido com evidência (ver E).
- Nenhum módulo fora do escopo foi alterado; `e2e/a11y/perf/` intocado; C14/C15/C16, lock, LCK-07 e retenção não foram reabertos.

## C. Correções

Único arquivo de produção alterado: `e2e/a11y/core/record.cjs`.

- `RECORD_LIMITS = {maxDepth:6, maxKeys:32, maxItems:50, maxString:500, maxWarnings:20, maxWarningLength:300, maxRoute:2000}`.
- `recordFail(code, field, detail)` lança `PublicationError` citando somente caminho + regra (nunca o valor).
- Validadores: `expectAllowedKeys`, `checkExecution`, `checkTarget`, `checkViewport`, `checkScenario`, `checkProfile`, `checkPayload`, `checkOperationError`, `checkWarnings`, `checkRecordFields`, `checkSanitized`, `isProjectedToken`.
- `assertRecordShape` mantém as checagens de topo e passa a chamar `checkRecordFields`.
- Regra de nulabilidade: `execution`/`target`/`scenario`/`viewport`/`profile` aceitam `null` SOMENTE quando `executionStatus === 'rejected'`; em outros estados é `record_shape_invalid`. `target: undefined` é sempre recusado.
- `cleanup` deve ser `null`; `artifacts` deve ser `[]`.
- `projectOperationError` projeta apenas a allowlist de chaves do contrato de erro.

## D. Schema resultante

- `execution` (fechado): `{runId, runAttempt, workflowId}` — runId/workflowId token projetado (ou `[REDACTED]`), runAttempt inteiro ≥ 1.
- `target` (fechado): `{kind, origin, route, reference?, scope?}` — kind token; origin/route string limitada ou null; reference `ref:<16 hex>`; scope sanitizado.
- `viewport` (fechado): `{width, height, deviceScaleFactor?, isMobile?, hasTouch?, orientation?}` — width/height inteiros ≥ 1; deviceScaleFactor positivo finito; booleanos; orientation `portrait|landscape`.
- `scenario` (fechado): `{id}`.
- `profile` (fechado): `{mode}`.
- `warnings` (fechado): array ≤ 20 de strings ≤ 300.
- `accessibility`/`provenance`: envelope explícito — `null` ou objeto sanitizado dentro dos limites (conteúdo de terceiros não é fechado por schema; permanece limitado).
- `operationError`/`cleanupError`: allowlist `[kind, name, code, message, requestId, operation, context, secondary, stack, omitted]`; campos desconhecidos são descartados na projeção; `requestId` no formato pseudonimizado; mensagens e stack limitadas; `context` e `secondary` sanitizados.

## E. Decisão sobre `originalCause.raw`

- Nenhum consumidor de produção lê `originalCause` (busca em `js/`, `worker/` e nos consumidores do record): é campo exclusivo do pipeline A11Y, usado apenas em diagnóstico e testes.
- Decisão: NÃO serializar `originalCause` no artefato. A entrada `operationError.originalCause` foi registrada no manifesto de minimização como `omitted` / `raw-cause-not-projected`.
- Não houve renomeio mantendo conteúdo arbitrário: o campo é descartado na projeção, e os testes foram ajustados para o contrato final.

## F. Testes

- `node --check` em `record.cjs` e `record.test.cjs`: OK.
- `e2e/a11y/tests/record.test.cjs` ampliado (import de `assertRecordShape`, expectativas atualizadas e 4 testes novos: validação semântica aninhada com 17 casos negativos + positivos; nulabilidade estrutural só em `rejected`; envelope de payload rejeitando não finitos e excessos; contrato diagnóstico do `operationError` sem causa bruta).
- Regressão dos 16 desvios: 14/14 desvios aplicáveis rejeitados (`record_shape_invalid`), 0 aceitos; os 2 demais (`execution:null`) cobertos por teste específico (aceito só em `rejected`).
- Suíte A11Y completa (`node --test e2e/a11y/tests/*.test.cjs`): **285 testes, 285 pass, 0 fail**.
- Subconjunto inicial de 10 arquivos: 130/130 pass.

## G. Segurança e privacidade

- Campos desconhecidos, tipos incompatíveis, array×objeto, strings longas, números não finitos, inteiros fora de faixa, profundidade excessiva e ciclos são recusados ou limitados.
- Limites de profundidade/tamanho complementam o schema; não o substituem.
- Mensagens de erro citam caminho e regra, nunca o valor (sem vazamento de conteúdo sensível).
- Canários continuam redigidos; nenhum cenário produz `PASS`.

## H. GitHub e CI

- Branch `feat/code-accessibility`; remoto `git@github.com:antvjpg/LIVRO-CAIXA.git`.
- Implementação `5a92fd45a9190ed0c7553d4c05a0fc98bf6a572a` → run `49061384002` ("C.O.D.E. A11Y") **success** no SHA exato (jobs "Contrato A11Y (Node, sem browser)" e "Runtime A11Y (axe + Chromium)" success).
- Documentação/CI `d95b1ab9e92538e59fffe6ea73bc8587c57ca6c0` → run `49061625790` **success** no SHA exato.
- Runs anteriores: `49056160474` (6c087e55) success.

## I. Notion

- Página B6 `42fcf6c0-c0bd-81ce-8a2c-fae8c61715b9` atualizada com `insert_content` no fim (histórico preservado), reconciliando os SHAs completos `5a92fd45…` e `d95b1ab9…` com os runs `49061384002` e `49061625790`, a decisão sobre `originalCause.raw`, 285/285 testes e o estado C05/C10.

## J. Estado de C05/C10

| Dimensão | Estado |
|---|---|
| Implementação | Concluída (`record.cjs`) |
| Testes | 285/285 pass na suíte A11Y |
| Integração | Compatível com produtores/consumidores existentes |
| CI | Success nos SHAs exatos `5a92fd45` e `d95b1ab9` |
| Documentação | Concluída (investigação, registro de correções, este relatório, Notion) |
| Revisão independente | **PENDENTE** |
| Aceite humano | **PENDENTE** (Q12 com 5 aprovações) |

### Limitações

- `accessibility` e `provenance` permanecem envelopes limitados, sem schema fechado de conteúdo (payloads de terceiros).
- `e2e/a11y/perf/*` está fora do escopo e não foi alterado.
- Nenhum `PASS` final da B6 foi declarado; C05/C10 não são encerradas. A aprovação independente não pode ser declarada pelo agente que implementou.
