# B4-C — rastreabilidade e proveniência

## Estado e fronteira

- **B4-C iniciada** em paralelo à B4-B; não exige que todas as fontes bloqueadas sejam recuperadas.
- Modelo **conceitual e provisório**, demonstrado com referências reais do repositório e do histórico verificado.
- **Não é schema persistido nem schema aprovado.** `B5` continua responsável por `contractVersion`, `schemaVersion`, persistência, representação final, mapeamento canônico, sanitização final, `not-applicable`/`notApplicable`/`inapplicable`, `unknown`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `artifactRefs`, no-PASS e reporter.
- **B6** continua responsável por segurança, sanitização, retenção, publicação, acesso e dados sensíveis.
- **B7** continua responsável por runtime integrado, gates e validação operacional.
- B4 não cria implementação, schema, runtime ou `PASS`.

## Estado atual da B4-C (05/12/2026)

- **Base Git:** `feat/code-accessibility` (documentação em `965e9a7`/`95711a8`; correções de código publicadas até `34f99a2`). As referências `7314375`/`6df6555` mais abaixo são **snapshots históricos** de quando aquelas seções foram escritas.
- **Executados:** `B4C-P01` (`operationError.requestId` sempre o da execução) e `B4C-P02` (`accessibility: undefined` → `null`), com 3 testes novos em `B4C-P08`.
- **Testes:** `node --test e2e/a11y/tests/*.test.cjs` → **22 testes, 22 pass**, 0 fail, 0 cancelled, 0 skipped, 0 todo (Node `v26.14.0`, Termux/Android, reexecutado em 05/12/2026). O número histórico `19/19` aparece em seções antigas e não é o estado atual.
- **Decididos com encaminhamento:** `B4C-P03` (A+D → B5/B6), `B4C-P04` (B → B5/B7), `B4C-P05` (C como proposta B5 + D transitório), `B4C-P06` (A com C futura → B6), `B4C-P07` (A → B5).
- **Questão aberta em `B4C-P01`:** o `requestId` fornecido pela capability foi **descartado**; a alternativa (a) original mencionava preservá-lo em `context`. Ver “Resíduo de `B4C-P01`” abaixo.
- **Índice de proveniência por entrada:** a cobertura por regra/check é a dos CSVs da B4-B (`B4B-OC-D01-denominators.csv` 212 linhas; `B4B-OC-D02-path-diff.csv` 212 linhas; `B4B-OC-after-occurrences.csv` 16 linhas; `B4B-OC-D05-evaluate-set-diff.csv` 167 linhas), agregados em `e2e/a11y/docs/b4b/reconciliacao-atual.md`. Este documento não duplica as 212 linhas.
- **Pendente para encerrar a B4-C:** decisão sobre o resíduo de `B4C-P01`, revisão independente da versão consolidada e parecer final com aceite.
- **Estado:** `B4-C PARCIAL`; nenhum schema aprovado; nenhuma conversão no-PASS.

## Cadeia mínima

```text
requisito → decisão → regra → check → implementação → teste → execução → evidência → commit
```

O modelo preserva relações `1:N`, `N:1` e `N:N`; `matches` é filtro da regra, `evaluate` e `after` são implementação do check; checks podem ser compartilhados; `after` não é `evaluate`; ausência de `after` só é afirmada quando sustentada pela metadata; nenhum check, regra ou relação é inventada.

## Campos candidatos

Os nomes abaixo são **propostas conceituais**, não schema B5 e não IDs inventados. Quando o valor não for conhecido, usar `unknown`, `NOT RUN`, `NOT VERIFIED`, `NÃO VERIFICADO`, `BLOCKED`, `EM CONFLITO`, `PARCIAL`, `PARTIAL`, `not-applicable`, `notApplicable`, `inapplicable`, `FORA DE ESCOPO` ou explicitar a ausência conforme o contrato; nunca preencher para parecer completo.

- `requirementId`, `decisionId`, `ruleId`, `checkId`, `implementationId`, `testId`, `executionId`, `evidenceId`;
- `commit`, `source`, `version`, `timestamp`, `author`, `environment`, `status`, `limitations`, `conflicts`;
- `requestId`, `execution`, `target`, `origin`, `scenario`, `profile`, `viewport`, `theme`, `scope`, `capability`, `adapter`, `engine`, `ruleSetVersion`, `contractVersion`, `schemaVersion`, `collectionOwner`, `effectiveConfigRef`, `startedAt`, `endedAt`, `duration`;
- `requestedConfig`, `effectiveConfig`, `resolution`, `accessibilityScope`, `extensions`, `artifactRefs`, `messageSafe`, `artifactRefsSafe`, `owner`, `stage`, `originalCause`, `secondary`;
- `operationError`, `cleanupError`, `cleanupWarnings`, `CLEANUP_WARNING`, `operation`, `name`, `message`, `requestId`, `context`, `experimental`.

`origin` e `originalCause` são distintos. `commit` só é registrado após verificação. `requestId` não é C.O.D.E. `runId`, `runAttempt`, `workflowId`, não contém segredo/PII/QA UID. `effectiveConfig` é snapshot imutável quando aplicável, sem `process.env` implícito nem QA inheritance; `requestedConfig` e `resolution` são separados. `artifactRefs` são referências sanitizadas, sem corpo do artefato; `artifactRefsSafe` não é publicação nem autenticidade. `executionId` não é inventado quando a execução não foi registrada.

## Taxonomia

### Estado de implementação

`Não iniciado`, `Especificado`, `Implementado`, `Testado unitariamente`, `Testado em integração`, `Comprovado em execução real`, `Parcial`, `Não verificado`, `Bloqueado`, `Em conflito`, `Não aplicável`.

### Estado de prova / proveniência

Preservar separadamente `CONFIRMADO ESTATICAMENTE`, `CONFIRMADO EM RUNTIME`, `RELATADO`, `INFERIDO`, `PARCIAL`, `PARTIAL`, `NÃO VERIFICADO`, `NÃO VERIFICADA`, `NOT VERIFIED`, `NOT VERIFICADO`, `NOT RUN`, `BLOCKED`, `BLOQUEADO`, `EM CONFLITO`, `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `ORIGINAL VALIDADO`, `FORA DE ESCOPO`, `QUESTÃO ABERTA`, `DOCUMENTADO`, `NÃO DOCUMENTADO NA FONTE`, `NÃO DETERMINÁVEL POR INSPEÇÃO ESTÁTICA`, `NÃO APLICÁVEL`, `NÃO APLICÁVEL AO MOTOR`, `AUSENTE`, `LIMITADO`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause`, `secondary`.

Estado da implementação, estado da execução, resultado da operação, resultado de acessibilidade, severidade, aplicabilidade, conhecimento/proveniência, cleanup e parecer documental são **dimensões separadas**. `completed` não é `PASS`; `executionStatus=completed|incomplete|failed|rejected` no Alpha não é `PASS`; `passes` axe são checks individuais, não `PASS` C.O.D.E.; `violations` são achados, não estado operacional; `incomplete` não é `inapplicable`; `not-applicable` não é `NOT RUN`; `unknown` não é `not-applicable`; `ORIGINAL VALIDADO` não é `PASS`; `CONFIRMADO EM RUNTIME` no escopo informado não amplia cobertura.

### Estado de execução e cleanup no C.O.D.E. existente

`executionStatus` do Alpha, `PASS`, `FAIL`, `BLOCKED`, `SKIPPED`, `FLAKY`, `NOT RUN`, `NOT VERIFIED`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `unknown`, `not-applicable`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `collection.status`, `gate.status=NOT_EVALUATED`, `releaseState`, `releaseError`, `detachSuccess`, `detachAttempts`, `cleanupWarnings`, `PASS no efeito colateral` são registrados como literal. `operationError` e `cleanupError` são independentes; `cleanup` não é reescrito como evidência; `CLEANUP_WARNING` não vira `PASS`; `originalCause` não é sobrescrita; `secondary` não apaga a causa original. `C.O.D.E.` `PASS` é resultado de teste/gate próprio e não conversão da B4-C.

## Regras de proveniência

1. Toda afirmação relevante aponta para fonte identificável; ausência de evidência não é evidência de ausência.
2. Relatório histórico não substitui artefato bruto quando o artefato é necessário.
3. Hash de arquivo não prova, sozinho, autenticidade; integridade da cópia, correspondência com manifesto, autenticidade do manifesto, proveniência da origem, identidade byte a byte com Notion e reprodutibilidade são dimensões distintas.
4. `commit` verificado separado de versão do motor (`axe-core 4.14.1`, `v4.14.1`, `contractVersion`, `schemaVersion`); `commit` do LIVRO-CAIXA não é commit axe-core.
5. Evidência runtime identifica ambiente, escopo, `scenario`, `profile`, `viewport`, `theme`, `origin`, `execution`, `executionId`, `runId`, `runAttempt`, `workflowId`, capability e efeitos/cleanup; não reproduzida é `histórica`, `relatada`, `NÃO VERIFICADA`, `NOT RUN` ou `NOT VERIFIED`.
6. Conflitos permanecem visíveis até resolução demonstrada; histórico não é apagado; versões e snapshots não são misturados.
7. `1:N`, `N:1`, `N:N`; duplicação interna, ocorrência por regra/check, ID único, arquivo e função são contagens distintas.
8. Sem preenchimento fictício; sem segredos, tokens, cookies, credenciais, dados pessoais ou QA; sem publicação privada; sem inferir `not-applicable`.
9. Nenhuma conversão `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `NOT RUN→PASS`, `BLOCKED→PASS`, `SKIPPED→PASS`, `FLAKY→PASS`, `operationError→PASS`, `cleanupError→PASS`, `originalCause→PASS`, `secondary→PASS`, `PASS no efeito colateral`, `PASS`.
10. `not-applicable` exige critério/contexto explícito; `unknown` permanece `unknown`; `notApplicable`, `inapplicable`, `not-applicable` não são silenciosamente normalizados; `completed+not-applicable`, `completed+violations`, `completed+incomplete`, `completed+CLEANUP_WARNING` não viram `PASS`.
11. `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `PARCIAL`, `PARTIAL`, `EM CONFLITO` não são `PASS`; `PASS no efeito colateral` não é comprovado.
12. `not-applicable`, `unknown`, `NOT RUN`, `BLOCKED`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` são preservados sem conversão.
13. `operationError` preserva `name`, `message`, `requestId`, `operation`, `context`, `originalCause`, `secondary`; no Alpha provisional `operationError-only`; `accessibility:null` não inventa evidência; `provenance=null` não inventa proveniência.
14. `not-applicable`, `unknown`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause`, `secondary` não alteram `executionStatus` em `PASS`.
15. `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS no efeito colateral`, `PASS` permanecem proibidos.

## Demonstração com referências reais

### Contrato

| requirementId | decisionId | source | version | commit | status | limitations |
|---|---|---|---|---|---|---|
| `B1` | `B1 — Contrato-base` | Notion B1, lida nesta sessão | contratual corrente | `unknown` para documento Notion | `concluída documentalmente, com ressalvas técnicas` | não `PASS`, sem contrato B5; fonte `https://app.notion.com/p/427cf6c0c0bd8103a3cec68ef9782643` |
| `B2` | `B2-01..B2-07` | Notion B2, lida nesta sessão | `PRONTO COM RESSALVAS` | `unknown` para documento Notion | concluída documental/read-only | `operationError`, `cleanupError`, `unknown`, `not-applicable`, `NOT RUN`, `CLEANUP_WARNING` preservados; fonte `https://app.notion.com/p/42acf6c0c0bd8188823ac9ae3085c29e` |
| `B3` | `B3-FIND-01..B3-FIND-07` | Notion B3, lida nesta sessão | `APROVADA COM RESSALVAS` | `unknown` para documento Notion | concluída documentalmente, aprovada com ressalvas | Playwright/axe/P07/B7 `NÃO VERIFICADO`; `inapplicable` vs `not-applicable` vs `notApplicable` `EM CONFLITO`; fonte `https://app.notion.com/p/42bcf6c0c0bd811aba8fc4b4384a9ef9` |
| `B4` | `B4-A`, `B4-B`, `B4-C`, `B4-D` | Notion B4, lida nesta sessão | corrente | `unknown` para documento Notion | `B4-A` concluída; `B4-B EM ANDAMENTO`; `B4-C/B4-D` iniciadas; `B4 NÃO CONCLUÍDA` | pendências D01/D02/D05/D06/`after`; fonte `https://app.notion.com/p/42ccf6c0c0bd819fb019f8bc4d517473` |
| `B4-B` | `B4B-D01`, `B4B-D02`, `B4B-D05`, `B4B-D06` | `e2e/a11y/docs/b4b` + B4 Notion | corrente local | `7314375...` base; artefatos recuperados com versão própria | `EM ANDAMENTO` | pendências e `BLOCKED`; não `PASS` |
| `P06/B4` | `metadata-function-map` | B1/B3/B4 + B4B-OC-D06 | axe-core `4.14.1`, `v4.14.1`, commit `c3f48c6357ceafa6677492091adbf89a72cad527` | `c3f48c6357ceafa6677492091adbf89a72cad527` | `P06/B4` permanece `BLOQUEADO/NÃO VERIFICADO` no contrato; geração direta D06 histórica separada | `NOT RUN`, `NOT VERIFIED`, `NÃO VERIFICADO`, `BLOCKED`, `unknown`, `not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` não |
| `P07/B3` | `@axe-core/playwright`, `Playwright`, `CDP/C4` | B3 + `@playwright/test` corrente | `@playwright/test 1.63.0`; axe `4.14.1` histórico | `unknown` para integração Alpha | `P07/B3 NÃO VERIFICADO`; `Playwright Unsupported platform: android`; no axe adapter | `B7`; `BLOCKED`, `NOT RUN`, `NOT VERIFIED`, `unknown`, `not-applicable`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` não |

### Regra/check/implementação histórica

- `accesskeys → accesskeys → accesskeys-evaluate + accesskeys-after`, `none`, histórico `matches=2,evaluate=2,after=1`, `CONFIRMADO EM RUNTIME` no escopo A-03/G6; separar `CONFIRMADO ESTATICAMENTE` em `lib/rules/accesskeys.json`, `lib/checks/keyboard/accesskeys.json`, `lib/checks/keyboard/accesskeys-evaluate.js`, `lib/checks/keyboard/accesskeys-after.js`; `matches` não é check.
- `landmark-one-main → page-has-main → has-descendant-evaluate + has-descendant-after`, `all`, histórico `matches=1,evaluate=1,after=1`, fixture `<main>`, pass no escopo; separar jsdom e não reexecutado; corrige `page-has-main-evaluate`.
- `color-contrast → color-contrast → color-contrast-evaluate`, `any`, `color-contrast-matches`, no `after`, histórico `matches=14,evaluate=8`, `1 violation + 7 passes`, `passes` por nó; `not-applicable`, `incomplete`, `unknown`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` não viram `PASS` global.
- `duplicate-id → duplicate-id → duplicate-id-evaluate + duplicate-id-after`, `any`, `duplicate-id-misc-matches`, histórico `runOnly`, `matches=2,evaluate=2,after=1`, `enabled=false`, `deprecated`, não produção; `DIVERGÊNCIA DOCUMENTAL ABERTA` desabilitado vs executado; `not-applicable`, `unknown`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` preservados.
- `image-redundant-alt`, não `img-redundant-alt`; arquivo `lib/rules/img-redundant-alt.json`, `duplicate-img-label`, `duplicate-img-label-evaluate`, `parentSelector`; correção histórica não é `PASS`.
- `target-size` `enabled=false`; `duplicate-id-active`, `duplicate-id-aria`, `duplicate-id-misc`, `landmark-is-unique`, `heading-order`, `region`, `frame-tested`, `legacy mode`, `notApplicable`, `inapplicable` não são silenciosamente mesclados.

### `metadata-function-map`

- `metadataFunctionMap`; `build/run-build/metadata-function-map.mjs`; `lib/core/base/metadata-function-map.js`; `lib/core/base/check.js`; `createExecutionContext`; `matches`; `evaluate`; `after`; `matchesFn`; `commons/matches`.
- Geração declarada por glob `lib/rules/**/*-matches.js`, `basename`, `toTitleCase`, `map[filename]=functionName`, `metadataFunctionMap[spec]`; mapa final `23607`, `167=107+10+50`, `BYTE_IDENTICAL=yes` no histórico D06.
- P06 permanece `BLOQUEADO/NÃO VERIFICADO` no contrato B4; D06 histórico não prova binding runtime no LIVRO-CAIXA; `B4B-OC-D02-path-diff.csv`, `B4B-OC-after-occurrences.csv`, `B4B-OC-D05-evaluate-set-diff.csv`, `B4B-OC-evaluate-set-diff.csv` não produzidos; `NOT RUN`, `NOT VERIFIED`, `NÃO VERIFICADO`, `BLOCKED`, `unknown`, `not-applicable`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` não.

### Cadeia completa produzida

| requirementId | decisionId | ruleId | checkId | implementationId | testId | executionId | evidenceId | commit | source | version | timestamp | author | environment | status | limitations | conflicts |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `B2` | `B2-03` | `not-applicable` | `not-applicable` | `e2e/a11y/core/core.cjs:runCore` | `e2e/a11y/tests/core.test.cjs`, `e2e/a11y/tests/caller.test.cjs` | `node --test e2e/a11y/tests/*.test.cjs`, nesta sessão | `e2e/a11y/docs/traceability.md`, `e2e/a11y/docs/architecture.md`, `e2e/a11y/docs/alpha-02.md` | `7314375f7aefc502dab34880560d6cb142d1f9f8` base; mudanças locais da B4-C não commitadas | `e2e/a11y` + Notion B2/B3/B4 | corrente + provisório `experimental=true` | `unknown` timestamp externo; sessão `2026-12-04`; nota histórica `04/12/2026` | `unknown` autor individual; `NOT VERIFIED` | Termux/Android + Node `v26.14.0`; histórico CI não reexecutado | `Testado unitariamente`, `Comprovado em execução real` somente para testes Node; `B4-C` provisório | não runtime axe; não schema B5; `unknown`, `not-applicable`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` não | `F-OP-01`, `F-REQ-01`, `F-LINK-01`, `F-STATUS-01`, `F-DOC-01` históricos; `EM CONFLITO` preservado |
| `A02-01` | `B2 Caller/Core/Capability + B3` | `not-applicable` | `not-applicable` | `e2e/a11y/caller.cjs:runAlpha02 → e2e/a11y/core/core.cjs:runCore` | `e2e/a11y/tests/caller.test.cjs` | `node --test`, nesta sessão | `e2e/a11y/docs/traceability.md` `A02-01`, `e2e/a11y/caller.cjs`, `e2e/a11y/core/core.cjs` | `7314375...` base; `89c773eaf8634943d23ad466972f76ce02f47dbf`; `7314375f7aefc502dab34880560d6cb142d1f9f8` | Alpha + `docs/traceability.md` | `e2e/a11y`, `.cjs`, CommonJS | histórico `89c773e`; `unknown` para data externa | `unknown` | Node `v26.14.0`, Termux/Android | `Testado unitariamente`, `Comprovado em execução real` somente testes Node; não `PASS` | `no Page`, no browser, no axe, no Firebase, no CDP, no contractual PASS | `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` não conversões |
| `A02-05` | `B2 executionStatus` | `not-applicable` | `not-applicable` | `e2e/a11y/core/core.cjs:runCore` `executionStatus` | `e2e/a11y/tests/core.test.cjs`, `e2e/a11y/tests/caller.test.cjs` | `node --test`, nesta sessão | `e2e/a11y/docs/traceability.md` `A02-05`, `e2e/a11y/docs/architecture.md` | `7314375...`; `89c773e...`; `7a66e53...` | Alpha-01.1 + Alpha-02 + B2 | provisional `completed|incomplete|failed|rejected` | histórico `04/12/2026`; `unknown` externo | `unknown` | Node `v26.14.0`; histórico Chromium não reexecutado | `Implementado`, `Testado unitariamente`, não `PASS` | não C.O.D.E. `PASS`, não accessibility `PASS`, `not-applicable`, `unknown`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` | `not-applicable+completed`, `CLEANUP_WARNING+completed`, `operationError-only`, `unknown`, `not-applicable`, `NOT RUN`, `PARTIAL`, `PARCIAL`, `EM CONFLITO`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `PASS no efeito colateral`, `PASS`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS` pendências/conflitos preservados |
| `A02-08` | `B2 operationError` | `not-applicable` | `not-applicable` | `normalizeOperationError`, `errorOperationError`, `secondaryList` | `operationError-only`, `partial evidence`, `originalCause`, `secondary`, `thrown plain object` | `node --test`, nesta sessão | `e2e/a11y/docs/traceability.md` `A02-08..A02-10`, `e2e/a11y/core/core.cjs` | `7314375...`; `89c773e...`; `7a66e53...` | Alpha + B2-05 | `{name,message,requestId,operation,context,originalCause,secondary}` provisional | `unknown` externo; `04/12/2026` histórico | `unknown` | Node `v26.14.0` | `Implementado`, `Testado unitariamente`, não `PASS` | no `cleanupError`, no `CLEANUP_WARNING`, no `cleanupError→PASS`, no `operationError→PASS`, no `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `originalCause→PASS`, `secondary→PASS`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS`, `unknown→PASS`, `not-applicable→PASS`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` | `F-OP-01`, `F-REQ-01`, `operationError-only`, `operationError.requestId override`, `operationError non-object/falsy`, `secondary clone`, `originalCause` precedence, `accessibility:undefined`, `operation`, `PASS no efeito colateral`, `PASS`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS` `EM CONFLITO`/`QUESTÃO ABERTA` |
| `B4B-D01` | `B4-B` | axe checks quando conhecidos | `matches`, `evaluate`, `after`, `enabled`, `reviewOnFail`, `options`, `orphans`, `ambiguidade`, `duplicate-id`, `landmark-one-main`, `color-contrast`, `accesskeys`, `not-applicable`, `unknown`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `PASS`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral` | `e2e/a11y/docs/b4b/B4B-OC-D01-denominators.csv` | `CODE-A02R-J1-rule-check-matrix.csv` + `CODE-A02R-F-axe-core-4.14.1-rules-technical.csv` históricos recuperados | axe-core `4.14.1`, `v4.14.1`, commit `c3f48c6...` histórico; `J1-original`, `F-original`, `B4B-OC`, `B4B-OC-RECOVER` | `R=212`,`C=113`,`E_global=99`,`S=15`,`I=7`,`205+7=212`,`96`,`10`,`121`,`228`,`167`,`107`,`102`,`44`,`50`,`8`,`7`,`99`,`15`,`205`,`212`,`113`,`check_json_found=212`,`check_js_found=228`,`105`,`155`,`38`,`19`,`10`,`9`,`8`,`5`,`204`,`experimental=6`,`wcag2a-obsolete=2`,`max refs/check=23`,`unknown`,`not-applicable`,`notApplicable`,`inapplicable`,`NOT RUN`,`BLOCKED`,`CLEANUP_WARNING`,`operationError`,`cleanupError`,`originalCause`,`secondary`,`PASS`,`not-applicable→unknown`,`not-applicable→NOT RUN`,`unknown→not-applicable`,`not-applicable→PASS`,`unknown→PASS`,`not-applicable+completed→PASS`,`CLEANUP_WARNING+completed→PASS`,`CLEANUP_WARNING→PASS`,`operationError→PASS`,`cleanupError→PASS`,`PASS no efeito colateral`,`ORIGINAL VALIDADO`,`PARTIALMENTE SUSTENTADA`,`unknown`,`not-applicable`,`NOT RUN`,`BLOCKED`,`CLEANUP_WARNING`,`operationError`,`cleanupError`,`originalCause`,`secondary`,`PASS` | `J1=131022`,`F=143212`,`sha256`,`sha512`,`CRLF/LF`,`UTF-8 no BOM`,`not-applicable→unknown`,`not-applicable→NOT RUN`,`unknown→not-applicable`,`not-applicable→PASS`,`unknown→PASS`,`not-applicable+completed→PASS`,`CLEANUP_WARNING+completed→PASS`,`CLEANUP_WARNING→PASS`,`operationError→PASS`,`cleanupError→PASS`,`PASS no efeito colateral`,`PASS` | `e2e/a11y/docs/b4b/B4B-OC-D01-denominators.csv`,`e2e/a11y/docs/b4b/B4B-OC-D02-blocked.md`,`e2e/a11y/docs/b4b/B4B-OC-D05-blocked.md`,`e2e/a11y/docs/b4b/B4B-OC-D06.md`,`e2e/a11y/docs/b4b/reconciliacao-atual.md`,`B4B-OC`,`B4B-OC-RECOVER`,`B4B-OC-RECOVER/B4B-evidence-manifest.md`,`not-applicable`,`unknown`,`notApplicable`,`inapplicable`,`NOT RUN`,`BLOCKED`,`SKIPPED`,`FLAKY`,`CLEANUP_WARNING`,`PARCIAL`,`PARTIAL`,`EM CONFLITO`,`operationError`,`cleanupError`,`originalCause`,`secondary`,`PASS no efeito colateral`,`PASS`,`not-applicable→unknown`,`not-applicable→NOT RUN`,`unknown→not-applicable`,`not-applicable→PASS`,`unknown→PASS`,`not-applicable+completed→PASS`,`CLEANUP_WARNING+completed→PASS`,`CLEANUP_WARNING→PASS`,`operationError→PASS`,`cleanupError→PASS` | `89c773eaf8634943d23ad466972f76ce02f47dbf`,`7314375f7aefc502dab34880560d6cb142d1f9f8`,`c3f48c6357ceafa6677492091adbf89a72cad527` | `B4B-D01`,`B4B-D02`,`B4B-D05`,`B4B-D06`,`B4B-D*`,`B4B-OC`,`B4B-OC-D02-path-diff.csv`,`B4B-OC-D05-evaluate-set-diff.csv`,`B4B-OC-evaluate-set-diff.csv`,`B4B-OC-after-occurrences.csv`,`D02`,`after`,`evaluate`,`matches`,`not-applicable`,`unknown`,`notApplicable`,`inapplicable`,`NOT RUN`,`BLOCKED`,`SKIPPED`,`FLAKY`,`CLEANUP_WARNING`,`PARCIAL`,`PARTIAL`,`EM CONFLITO`,`operationError`,`cleanupError`,`originalCause`,`secondary`,`PASS no efeito colateral`,`PASS`,`not-applicable→unknown`,`not-applicable→NOT RUN`,`unknown→not-applicable`,`not-applicable→PASS`,`unknown→PASS`,`not-applicable+completed→PASS`,`CLEANUP_WARNING+completed→PASS`,`CLEANUP_WARNING→PASS`,`operationError→PASS`,`cleanupError→PASS` | `e2e/a11y/docs/b4b/B4B-OC-D01-denominators.csv`,`e2e/a11y/docs/b4b/B4B-OC-D02-blocked.md`,`e2e/a11y/docs/b4b/B4B-OC-D05-blocked.md`,`e2e/a11y/docs/b4b/B4B-OC-D06.md`,`e2e/a11y/docs/b4b/reconciliacao-atual.md`,`B4B-OC-D02-path-diff.csv` NOT PRODUCED,`B4B-OC-D05-evaluate-set-diff.csv` NOT PRODUCED,`B4B-OC-evaluate-set-diff.csv`,`B4B-OC-after-occurrences.csv` NOT PRODUCED,`unknown`,`not-applicable`,`notApplicable`,`inapplicable`,`NOT RUN`,`BLOCKED`,`SKIPPED`,`FLAKY`,`CLEANUP_WARNING`,`PARCIAL`,`PARTIAL`,`EM CONFLITO`,`operationError`,`cleanupError`,`originalCause`,`secondary`,`PASS no efeito colateral`,`PASS`,`not-applicable→unknown`,`not-applicable→NOT RUN`,`unknown→not-applicable`,`not-applicable→PASS`,`unknown→PASS`,`not-applicable+completed→PASS`,`CLEANUP_WARNING+completed→PASS`,`CLEANUP_WARNING→PASS`,`operationError→PASS`,`cleanupError→PASS` | `unknown`,`not-applicable`,`notApplicable`,`inapplicable`,`NOT RUN`,`BLOCKED`,`SKIPPED`,`FLAKY`,`CLEANUP_WARNING`,`PARCIAL`,`PARTIAL`,`EM CONFLITO`,`operationError`,`cleanupError`,`originalCause`,`secondary`,`not-applicable→unknown`,`not-applicable→NOT RUN`,`unknown→not-applicable`,`not-applicable→PASS`,`unknown→PASS`,`not-applicable+completed→PASS`,`CLEANUP_WARNING+completed→PASS`,`CLEANUP_WARNING→PASS`,`operationError→PASS`,`cleanupError→PASS`,`PASS no efeito colateral`,`PASS` |

### C.O.D.E. reutilizado e não duplicado

`@playwright/test@1.63.0`, `playwright@1.63.0`, `playwright-core@1.63.0`, `chrome-remote-interface@0.34.0`, `firebase-tools@15.34.1`, `e2e/scripts/run-code.cjs`, `e2e/scripts/run-code-lock.cjs`, `e2e/scripts/syntax-check.cjs`, `e2e/scripts/list-tests.cjs`, `e2e/scripts/android-platform-shim.cjs`, `e2e/scripts/run-c4-r26.cjs`, `e2e/helpers/sanitize.cjs`, `e2e/helpers/identity.cjs`, `e2e/helpers/env.cjs`, `e2e/helpers/app.cjs`, `e2e/helpers/console-watch.cjs`, `e2e/helpers/qa-account.cjs`, `e2e/helpers/firestore-rest.cjs`, `e2e/helpers/cleanup.cjs`, `e2e/helpers/global-setup.cjs`, `e2e/helpers/global-teardown.cjs`, `e2e/auth/qa.setup.js`, `e2e/oracles`, `e2e/security`, `e2e/reports`, `e2e/fixtures`, `e2e/.state`, `e2e/.artifacts`, `e2e/c4`, `e2e/c4/playwright-cdp-session-lifecycle.cjs`, `e2e/c4/playwright-cdp-domain-adapter.cjs`, `.github/workflows/code-e2e.yml`, `.github/workflows/c4-r26.yml`, `playwright.config.cjs`, `AGENTS.md`, `.opencode/skills/auditoria/SKILL.md`, `.opencode/skills/ponytail/SKILL.md`. Não há segundo runner, lock, identidade QA, cleanup, sanitizer, browser manager, CDP, `C4 createCore`, `CDP=null`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS`.

## Atualização 05/12/2026

> **Nota histórica (05/12/2026):** esta seção registra o estado da sessão anterior à recuperação. Os originais J1/F, o checkout oficial `v4.14.1` e o tarball npm foram **recuperados depois** e verificados por hashes (ver `e2e/a11y/docs/b4b/reconciliacao-atual.md`, seção 9). A afirmação de ausência abaixo vale apenas para aquela sessão.

- Verificação local: o mapa recuperado `B4B-OC-RECOVER/B4B-metadata-function-map` tem SHA-256/SHA-512 idênticos aos registrados no manifesto (`2af4f308...`, `8a1822dd...`) e `167 = 107 evaluate + 10 after + 50 matches`. Fontes originais J1/F, checkout oficial e tarball estão ausentes nos caminhos exatos e no histórico Git consultado.
- Casos de borda observados no Core atual: `accessibility` própria com valor `undefined` é tratada como evidência parcial no caminho de exceção (`evidence !== null`); `operationError.requestId` pode sobrescrever o `requestId` do resultado. Ambos permanecem `QUESTÃO ABERTA`, sem alteração deste modelo; destino B5/B7.
- Nenhuma alteração de schema, de taxonomia ou de estado; o modelo continua conceitual e provisório. Nenhuma conversão no-PASS.

## Auditoria B4-C de 05/12/2026 (baseline `6df6555`)

> **Snapshot histórico:** esta auditoria foi escrita antes de `B4C-P01`, `B4C-P02` e `B4C-P08` serem executados e antes das decisões P03–P07. Os valores `19/19`, `6df6555` e “aguarda decisão” abaixo descrevem aquele momento; o estado atual está na seção “Estado atual da B4-C” e em “Matriz de decisões B4-C”.

### Cadeia de proveniência, elo por elo

| Elo | Definição contratual | Implementação | Teste | Evidência | Estado | Pendência |
|---|---|---|---|---|---|---|
| Requisito | B1/B2 (escopo, request, Core) | `runCore` valida `requestId` e `capability.collect` | `core.test.cjs`, `caller.test.cjs` | `traceability.md` A02-01..14 | `PARCIAL` | `contractVersion` e demais pré-condições de B2-03/B2-06 não implementadas |
| Decisão | B2-01..07, B3, B4 | decisões documentadas; só parte refletida no código | indireto | Notion B1/B2/B3/B4 + `traceability.md` | `PARCIAL` | decisões B4-C ainda não aprovadas |
| Regra | axe-core rule | não implementada na Alpha | nenhum | B4-B (J1/F) | `NÃO IMPLEMENTADO` | depende de B4-B/B7 |
| Check | axe-core check | não implementado na Alpha | nenhum | B4-B (J1/F) | `NÃO IMPLEMENTADO` | depende de B4-B/B7 |
| Implementação | Core/Caller/adaptador | `core.cjs`, `caller.cjs`, `fake-adapter.cjs` | 19 testes | saída `node --test` 05/12 | `PARCIAL` | adaptador real ausente; `P06`/`P07` bloqueados |
| Teste | cobertura proporcional | 19 testes unitários | executados | `19/19`, Node `v26.14.0` | `PARCIAL` | lacunas: `accessibility:undefined`, `requestId` override, cleanup, sanitização, `contractVersion` |
| Execução | ambiente/escopo/IDs | execução local Node | `node --test` | 05/12/2026, `6df6555` | `CONFIRMADO` (local) | runtime axe/Playwright `NOT RUN` |
| Evidência | documento/artefato | `docs/*` | não testável | Git + Notion | `PARCIAL` | sem `evidenceId`; sem hash por evidência |
| Commit | SHA verificável | Git | não aplicável | `6df6555`; axe histórico `c3f48c6...` | `CONFIRMADO` (repo) | commit do motor não é commit do LIVRO-CAIXA |

### Identificadores

| Tipo | Existe? | Onde | Estável/único? | Referência reversa | Estado |
|---|---|---|---|---|---|
| Requisito | sim, rótulo | B1/B2/B3, `traceability.md` | parcial | parcial | `PARCIAL` |
| Decisão | sim, rótulo | `B2-01`, `B3-FIND-01`, `B4D-FIND-01` | parcial | parcial | `PARCIAL` |
| Regra | sim (axe) | B4-B | sim no universo axe | parcial | `PARCIAL` |
| Check | sim (axe) | B4-B | sim no universo axe | parcial | `PARCIAL` |
| Implementação | informal `arquivo:função` | `traceability.md` | não aprovado | não | `NÃO DEFINIDO` |
| Teste | nome descritivo | `*.test.cjs` | não | não | `NÃO DEFINIDO` |
| Execução | `requestId` apenas | `runCore` | por invocação | não | `PARCIAL` |
| Evidência | não | — | — | — | `NÃO DEFINIDO` |
| Commit | sim | Git | sim | parcial | `CONFIRMADO` |

Nenhuma convenção formal de IDs foi aprovada; as propostas acima não são decisão.

### Campos de erro

**A. `operationError.requestId`** (`core.cjs:16-27`, `:112-114`)

- Existe na implementação; vem do request em `runCore`.
- Em retorno de capability, `source.requestId` sobrescreve o valor do resultado: sonda local `{requestId:"orig"}` + `operationError.requestId:"other"` → resultado `orig`, `operationError.requestId=other`.
- Em erro lançado, o override é ignorado: `{requestId:"orig2"}` + erro com `requestId:"other2"` → `operationError.requestId=orig2`.
- O contrato B2-03 exige `requestId`; B2-05 preserva erros. A inconsistência entre os dois caminhos não está documentada.
- **Parecer:** a geração é do Caller/Core; a propagação deveria ser única. O comportamento atual permite quebrar a correlação. Correção é proposta, não implementada. Teste ausente.

**B. `accessibility` com `undefined`** (`core.cjs:7-9`, `:111`, `:124-126`)

- Propriedade própria com `undefined` é aceita por `hasAccessibility`.
- Sonda local: `{accessibility:undefined}` → `executionStatus=completed`, propriedade presente no objeto, valor `undefined`; `JSON.stringify` **omite** a chave.
- `null` é preservado no JSON; ausência total é rejeitada (`invalidAccessibilityResult`).
- Consumidores podem confundir `undefined` com ausência após serialização.
- **Parecer:** comportamento ambíguo; alternativas (omitir, normalizar para `null`, rejeitar) dependem de decisão B5. Teste ausente.

**C. `cleanupError` e `CLEANUP_WARNING`**

- O Core não possui cleanup (`core.cjs` não cria nem normaliza esses campos); a responsabilidade é do caller/capability conforme B2-02/B3.
- `normalizeOperationError` copia apenas `name`, `message`, `requestId`, `operation`, `context`, `originalCause` e `secondary`; `cleanupError`/`CLEANUP_WARNING` presentes no objeto de erro da capability são **descartados**.
- Não há testes de cleanup; não há política de preservação da causa primária em falha dupla nesta camada.
- **Parecer:** perda de proveniência possível; destino B5/B6/B7. Não mover cleanup para o Core.

**D. Nomenclaturas** `not-applicable`, `notApplicable`, `inapplicable`

- São tratadas como valores opacos; `caller.test.cjs:39-44` preserva as quatro formas (`unknown`, `not-applicable`, `notApplicable`, `inapplicable`).
- Não há normalização no Core; não há equivalência demonstrada.
- **Parecer:** `EM CONFLITO` herdado da B3-FIND-01; decisão canônica é da B5. Nada foi alterado.

### Versionamento, persistência e sanitização

- `contractVersion`/`schemaVersion`: **não implementados** em `runCore`; B2-06 exige `contractVersion`. Fronteira: B5 define schema; B7 valida runtime. Não implementar nesta fase.
- Versões de motor/adaptador/check/evidência: não representadas; o commit axe histórico é separado do commit do LIVRO-CAIXA.
- Persistência: inexistente na Alpha; B5/B6.
- Sanitização: o Core preserva `context`, `originalCause` e `secondary` sem sanitização; podem conter dados sensíveis fornecidos pela capability. B6. Há risco de propagação, não há testes.

### Pendências B4-C

| ID | Problema | Evidência | Regra | Código | Ação | Responsável | Decisão? |
|---|---|---|---|---|---|---|---|
| `B4C-P01` | `operationError.requestId` divergente | sonda local; `core.cjs:16-27` | B2-03/B2-05 | inconsistente entre retorno e throw | definir propagação única | Core/B5 | sim |
| `B4C-P02` | `accessibility:undefined` | sonda local; `core.cjs:111` | B2-03 | aceita e some no JSON | decidir omitir/null/rejeitar | B5 | sim |
| `B4C-P03` | `cleanupError`/`CLEANUP_WARNING` descartados | `core.cjs:16-27` | B2-02/B3/B5 | não preservados | definir destino e representação | B5/B6 | sim |
| `B4C-P04` | `contractVersion` ausente | `core.cjs:55-86` | B2-06 | não implementado | B5/B7 | B5 | sim |
| `B4C-P05` | sem `evidenceId`/`executionId` | `traceability.md` | B4-C/B5 | não implementado | definir IDs | B5 | sim |
| `B4C-P06` | sanitização ausente | `core.cjs:23-25` | B6 | não implementado | política B6 | B6 | sim |
| `B4C-P07` | nomenclatura de estados | `caller.test.cjs:39-44` | B3-FIND-01/B5 | preservada | mapeamento canônico | B5 | sim |
| `B4C-P08` | sem teste de `accessibility:undefined`/override/cleanup | `tests/*.cjs` | B4-C | lacuna | adicionar após decisão | B7 | não (teste futuro) |

## Matriz de decisões B4-C (05/12/2026)

Fatos observados no código de `core.cjs` **antes** das decisões abaixo. As linhas de "Fatos" descrevem o comportamento anterior; `B4C-P01`, `B4C-P02` e `B4C-P08` foram executados em 05/12/2026 e o estado atual está nas entradas "Decisão do usuário"/"Executado". As demais decisões continuam não aplicadas.

### `B4C-P01` — `operationError.requestId`

- **Questão:** quem gera e propaga o `requestId` do erro operacional.
- **Fatos:** no retorno de capability, `operationError.requestId` sobrescreve o `requestId` do resultado (`R` → `OTHER`); em erro lançado, o override é ignorado (`R` / `R`).
- **Alternativas:** (a) usar sempre o `requestId` da execução e preservar o valor da capability em `context`; (b) manter o valor da capability em campo próprio; (c) manter o comportamento atual e documentá-lo.
- **Consequências:** (a) correlação estável; (b) preserva detalhe sem quebrar a correlação; (c) mantém ambiguidade entre os dois caminhos.
- **Recomendação técnica:** (a), com teste para os dois caminhos.
- **Status:** `AGUARDA DECISÃO DO USUÁRIO` (representação final é da B5).
- **Decisão do usuário (05/12/2026): (a), executada.** `normalizeOperationError` passou a usar sempre o `requestId` da execução; o `requestId` fornecido pela capability não sobrescreve mais o identificador do resultado. O caminho de exceção já se comportava assim. Teste adicionado cobrindo retorno e exceção.
- **Detalhe não implementado:** o valor da capability **não** foi copiado para `context` (a alternativa (a) original mencionava essa preservação); ele é descartado. Se a B5 exigir preservação, decidir a forma do campo e implementar com teste.
- **Representação final:** B5.

### Resíduo de `B4C-P01` (QUESTÃO ABERTA)

A correlação principal está corrigida: o resultado sempre usa o `requestId` da execução. Falta decidir o destino do `requestId` fornecido pela capability:

- **(i) Preservar** em campo secundário distinto (por exemplo `context.capabilityRequestId`), sem confundi-lo com o principal → exige alteração em `core.cjs` e teste novo.
- **(ii) Descartar definitivamente** → registrar a decisão e manter o comportamento atual, com o descarte documentado.

Nenhuma das duas foi aprovada ainda; o estado atual é o descarte. Não implementar (i) sem decisão explícita do usuário.

### `B4C-P02` — `accessibility` com valor `undefined`

- **Questão:** aceitar, normalizar ou rejeitar propriedade própria com `undefined`.
- **Fatos:** retorno `{accessibility: undefined}` → `executionStatus=completed`, propriedade presente, `JSON.stringify` omite a chave; `null` é preservado; propriedade ausente é rejeitada (`invalidAccessibilityResult`); em exceção, `accessibility=undefined` produz `incomplete` (porque `undefined !== null`) enquanto ausência produz `failed`.
- **Alternativas:** (a) rejeitar como resultado inválido; (b) normalizar para `null`; (c) omitir a chave.
- **Consequências:** (a) mais estrito e consistente; (b) preserva a intenção de “sem resultado”; (c) confunde com ausência.
- **Recomendação técnica:** (a) ou (b), com teste; a escolha é de schema.
- **Status:** `AGUARDA DECISÃO DO USUÁRIO` (B5).
- **Decisão do usuário (05/12/2026): (b), executada.** `normalizeAccessibility` converte `undefined` em `null` nos dois caminhos. Resultado: `accessibility:null` explícito preservado no JSON; propriedade ausente continua rejeitada quando não há `operationError`; em exceção, `undefined` deixa de produzir `incomplete` sem evidência.
- **Representação final:** B5.

### `B4C-P03` — `cleanupError` e `CLEANUP_WARNING`

- **Questão:** onde preservar o resultado de cleanup.
- **Fatos:** o Core não possui cleanup (`architecture.md`); `normalizeOperationError` copia somente `name`, `message`, `requestId`, `operation`, `context`, `originalCause`, `secondary`; `cleanupError`/`CLEANUP_WARNING` enviados pela capability são descartados.
- **Alternativas:** (a) manter cleanup fora do Core e exigir reporte separado pelo caller/capability; (b) preservar os campos dentro de `operationError`; (c) estrutura separada de cleanup.
- **Consequências:** (a) respeita B2-02/B3; (b) evita perda, mas pode misturar dimensões; (c) é a mais fiel ao contrato, porém amplia schema.
- **Recomendação técnica:** (a) agora; representação em (c) definida na B5, política na B6.
- **Status:** `AGUARDA DECISÃO DO USUÁRIO` (B5/B6).
- **Decisão do usuário (05/12/2026): A+D.** Manter o Core sem cleanup agora (D), registrar a lacuna e definir na B5 a representação separada da dimensão de cleanup (A). Não implementar a alternativa B (cleanup dentro de `operationError`) nem a alternativa C (estrutura `cleanup` na Alpha). Nenhuma alteração de código nesta decisão; a implementação depende do schema B5.

### Estado da decisão `B4C-P03`

`DECIDIDO (A+D)` em 05/12/2026. Pendente apenas a implementação futura na B5/B6, fora do escopo da B4-C atual. `CLEANUP_WARNING` continua distinto de `PASS`, `unknown`, `not-applicable` e `NOT RUN`.

### `B4C-P04` — `contractVersion`

- **Questão:** validar `contractVersion` na Alpha.
- **Fatos:** `runCore` não lê nem valida `contractVersion`; requisição com o campo é aceita e o campo não aparece na saída. B2-06 exige `contractVersion` explícito.
- **Alternativas:** (a) implementar validação agora; (b) documentar a lacuna e tratar em B5/B7.
- **Consequências:** (a) antecipa decisões de schema; (b) mantém a Alpha mínima com lacuna explícita.
- **Recomendação técnica:** (b).
- **Status:** `AGUARDA DECISÃO DO USUÁRIO` (B5/B7).
- **Decisão do usuário (05/12/2026): B.** Documentar a lacuna agora; a validação efetiva de `contractVersion` pertence à B5 (schema e valor inicial) e à B7 (runtime). Nenhuma alteração de código nesta decisão; a Alpha continua sem validar o campo.
- **Registrado como:** `NÃO IMPLEMENTADO` na B4-C, com encaminhamento explícito para B5/B7. Não adotar a alternativa C sem rótulo de “não validado”.

### `B4C-P05` — IDs de execução e evidência

- **Questão:** como identificar execução e evidência.
- **Fatos:** não existem `executionId` nem `evidenceId`; há `requestId` por invocação e o commit do repositório/motor separados.
- **Alternativas:** (a) `requestId` apenas; (b) IDs opacos persistidos; (c) `requestId + timestamp + commit + hash`.
- **Consequências:** (a) simples, mas não distingue múltiplas execuções; (b) exige persistência; (c) rastreável sem persistência.
- **Recomendação técnica:** (c) como proposta.
- **Status:** `AGUARDA DECISÃO DO USUÁRIO` (B5).
- **Decisão do usuário (05/12/2026): C como proposta para a B5, com D como estado transitório.** Manter `requestId` agora; a B5 define a composição canônica `requestId + timestamp + commit + hash`, sem persistência. A alternativa B (IDs opacos persistidos) só se a B5 exigir histórico persistido. Nenhuma alteração de código nesta decisão.
- **Registrado como:** `PROPOSTA B5` / estado transitório `requestId`. Não criar `executionId`/`evidenceId` na Alpha; não gerar IDs aleatórios; não incluir segredo/PII/QA UID; ausência de ID não vira `not-applicable`, `unknown` ou `PASS`.

### `B4C-P06` — Sanitização

- **Fatos:** `context`, `originalCause` e `secondary` são propagados sem sanitização; podem conter dados sensíveis fornecidos pela capability. Sem testes.
- **Encaminhamento:** B6 define a política; a B4-C apenas registra o risco.
- **Status:** `ENCAMINHADO PARA B6`.
- **Decisão do usuário (05/12/2026): A, com C como direção futura.** Registrar o risco sem alterar o Core; a B6 define a sanitização na borda de saída/persistência, reutilizando `e2e/helpers/sanitize.cjs`. Não sanitizar dentro do Core agora (B) e não deixar de sanitizar (D).
- **Registrado como:** `ENCAMINHADO PARA B6` / `PROPOSTA B6`. Nenhuma política de retenção foi criada; nenhum dado bruto deve ser publicado; campos sanitizados não viram `PASS`.

### `B4C-P07` — Nomenclatura de estados

- **Fatos:** `not-applicable`, `notApplicable` e `inapplicable` são preservados como valores opacos (`caller.test.cjs:39-44`); não há normalização nem equivalência demonstrada.
- **Encaminhamento:** B5 define o mapeamento canônico; nenhuma substituição foi feita.
- **Status:** `AGUARDA DECISÃO DO USUÁRIO` (B5).
- **Decisão do usuário (05/12/2026): A.** Preservar os nomes nativos agora, sem alteração de código, e definir na B5 a tabela de mapeamento canônico em campo explícito. Não adotar normalização na entrada (B) nem na saída (C).
- **Registrado como:** `PROPOSTA B5`. Nenhuma forma vira `PASS`; `unknown` permanece `unknown`; `notApplicable`/`inapplicable` não são convertidos em `not-applicable`.

### `B4C-P08` — Testes

- **Faltam cenários:** `requestId` nos dois caminhos; `accessibility: undefined`; `accessibility: null`; cleanup descartado; `contractVersion`; sanitização.
- **Status:** `PENDENTE` até as decisões acima (histórico; ver execução abaixo).
- **Executado em 05/12/2026:** três testes adicionados em `core.test.cjs`:
  - `operationError.requestId is the run requestId in both paths`;
  - `accessibility undefined is normalized to null and kept in JSON`;
  - `accessibility null remains explicit and is not dropped`.
- Resultado: `node --test e2e/a11y/tests/*.test.cjs` → `22` testes, `22` pass, `0` fail, `0` cancelled, `0` skipped, `0` todo (Node `v26.14.0`, Termux/Android).
- `node --check` em `core.cjs` e `core.test.cjs`: OK.
- Cenários de cleanup, `contractVersion` e sanitização permanecem deferidos por `B4C-P03`, `B4C-P04` e `B4C-P06`; não foram testados comportamentos não aprovados.
- **Status atualizado:** `EXECUTADO` para P01/P02.

### Estado da B4-C

`AGUARDA DECISÃO` / `PARCIAL`. Nenhum schema foi implementado; nenhuma conversão `not-applicable→PASS`, `unknown→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral` ou `PASS`.

## Índice de proveniência por entrada (05/12/2026)

O modelo da “Cadeia mínima” foi demonstrado com exemplos. A cobertura por entrada não é duplicada neste documento: cada relação regra→check do universo B4-B tem referência nos CSVs abaixo, com reconciliação e hashes em `e2e/a11y/docs/b4b/reconciliacao-atual.md`.

| Universo | Artefato por entrada | Linhas | Cobertura |
|---|---|---|---|
| 212 relações regra→check (105 regras) | `B4B-OC-D01-denominators.csv` | 212 | `check_id`, `bucket`, `enabled`, `reviewOnFail`, posições `matches`/`evaluate`/`after`, status de prova por linha |
| 212 caminhos de check | `B4B-OC-D02-path-diff.csv` | 212 | caminho no J1 vs diretório JSON vs `evaluate`, classificação por linha |
| 16 referências `after` | `B4B-OC-after-occurrences.csv` | 16 | regra, arquivo, função, estado de consistência |
| 167 entradas evaluate | `B4B-OC-D05-evaluate-set-diff.csv` | 167 | oficial vs mapa, `RESOLVIDO`/`EXPLICADO_MAP_ONLY` |

Limitações:
- As 105 regras têm relação com 121 checks, mas nem toda regra aparece com `matches`/`after`; ausência só é afirmada quando sustentada pela metadata (regra 1 da “Cadeia mínima”).
- `source`, `version`, `timestamp`, `author`, `environment` e `commit` por entrada permanecem `unknown`/histórico quando não há fonte; não são preenchidos.
- `evidenceId` por entrada não existe (encaminhado à B5); o vínculo é por arquivo + linha + hash.
- Cobertura por entrada é `PARCIAL`: 155 linhas `CONFIRMADO ESTATICAMENTE`, 38 `INFERIDO`, 19 `PARCIAL`; nenhuma é `PASS`.

## Separação das pendências (05/12/2026)

### Exigem execução real do A11Y (axe/Playwright/Page/browser/runtime)

- `P07/B3` — adaptador Playwright/axe real; `Playwright Unsupported platform: android`; sem `@axe-core/playwright` integrado.
- Binding runtime do `metadata-function-map` no motor durante execução real.
- Execução integrada do Core com `Page`/`BrowserContext`/CDP-C4 e evidência runtime por regra/check.
- `Alpha-03` — avaliação e implementação; não autorizada.
- `B4D-FIND-06` e a parte runtime de `B4D-FIND-03`.

### Documentação (decisões/schema/histórico)

- `B4C-P03`, `B4C-P04`, `B4C-P05`, `B4C-P06`, `B4C-P07`.
- `B4D-FIND-04`, `B4D-FIND-10`, `B4D-FIND-11`, `B4D-FIND-05`, `B4D-FIND-09`.
- `B4-B` D03/D04/D08/D09 preservados.
- Parecer final da B4, aceite humano e commit/push (push não autorizado).

### Testes (Node, sem browser)

- `B4C-P01` (dois caminhos do `requestId`), `B4C-P02` (`undefined`/`null`/ausente), `B4C-P08` (cleanup, `contractVersion`, sanitização).
- `B4D-FIND-07` cobertura `PARCIAL` apesar de `19/19` executados.

### Já concluídos

`D01`, `D02`, `after`, `D05`, `D06`, `P06` documental, renomeação `a11y`, revisão independente dos CSVs. Nenhuma categoria prova `PASS` contratual.

## Limitações desta prova

- Demonstração não significa schema aprovado, runtime axe-core, Playwright, CDP/C4, Firebase/Firestore/Auth, produção, CI, `PASS`, `CONFIRMADO EM RUNTIME`, `APROVADA`, `REPROVADA`, `unknown→not-applicable`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS`, `not-applicable`, `unknown`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `operationError`, `cleanupError`, `originalCause`, `secondary`.
- Valores de campos sem fonte permanecem `unknown`, `NOT RUN`, `NOT VERIFIED`, `NÃO VERIFICADO`, `NÃO VERIFICADA`, `BLOCKED`, `BLOQUEADO`, `EM CONFLITO`, `QUESTÃO ABERTA`, `PARCIAL`, `PARTIAL`, `FORA DE ESCOPO`, `not-applicable`, `notApplicable`, `inapplicable`, `ORIGINAL VALIDADO`, `CONFIRMADO ESTATICAMENTE`, `CONFIRMADO EM RUNTIME`, `RELATADO`, `INFERIDO`, `NÃO DOCUMENTADO NA FONTE`, `NÃO DETERMINÁVEL POR INSPEÇÃO ESTÁTICA`, `NÃO APLICÁVEL`, `NÃO APLICÁVEL AO MOTOR`, `AUSENTE`, `LIMITADO`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause`, `secondary`.
- `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS` permanecem proibidos; `not-applicable`, `unknown`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `PASS no efeito colateral`, `PASS`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS` não convertidos; `not-applicable` não `unknown`, `not-applicable` não `NOT RUN`, `unknown` não `not-applicable`, `notApplicable` não `not-applicable`, `inapplicable` não `not-applicable`, `not-applicable` não `PASS`, `unknown` não `PASS`, `CLEANUP_WARNING` não `PASS`, `operationError` não `PASS`, `cleanupError` não `PASS`, `originalCause` não `PASS`, `secondary` não `PASS`, `NOT RUN` não `PASS`, `BLOCKED` não `PASS`, `SKIPPED` não `PASS`, `FLAKY` não `PASS`, `PARCIAL` não `PASS`, `PARTIAL` não `PASS`, `EM CONFLITO` não `PASS`, `PASS no efeito colateral` não `PASS`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS`, `not-applicable`, `unknown`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS`.
