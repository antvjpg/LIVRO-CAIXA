# Alpha-02

## Escopo

Fluxo mínimo Caller → Core → Capability: sem reconstrução, sem axe-core/Playwright/CDP/Firebase, sem conversão no-PASS. `e2e/accessibility` → `e2e/a11y`; a chave `accessibility` não mudou; arquivos `.cjs`.

`runAlpha02(request, capability)` retorna `runCore` sem alteração. O subconjunto B5-Q1 está implementado em `core/request-contract.cjs` (allowlist de `contractVersion` `1.0.0`; validação de identidade/target/scenario/viewport/profile/capability; fail-closed); schema, reporter, ownership e versões continuam sendo B5.

## Resultado local

Comando: `node --test e2e/a11y/tests/*.test.cjs`.

Resultado local atual (snapshot 13/12/2026): **294 testes / 294 pass** / 0 fail. Executado; não é `PASS no efeito colateral` nem `PASS` contratual.

Valores históricos: 110/110, 19/19 e 25/25 (antes dos módulos da B5).

## O que não faz

Sem mudança no app de produção; sem duplicar runner/lock; sem ownership/cleanup; sem schema B5.

Nenhuma conversão no-PASS: `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`, `PASS`.

Nenhum estado no-pass é convertido: `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `operationError`, `cleanupError`, `originalCause`, `secondary`.

## Registros anteriores

Verificação local de 05/12/2026: `node --check` nos seis `.cjs` de `e2e/a11y` OK (eram cinco na época; o gerador de `tools/` foi versionado depois); `node --test e2e/a11y/tests/*.test.cjs` 19 testes / 19 pass / 0 fail (na época); `npm run code:syntax` OK apenas para `.js` da aplicação; sem runtime axe-core/Playwright/CDP/Firebase. A matriz `A02-01` a `A02-14` foi conferida por inspeção: nenhum requisito órfão identificado nesta execução. `P06`, `P07` e Alpha-03 seguem `NOT RUN`/`BLOCKED`; nenhuma conversão no-PASS e nenhum `PASS` contratual.

A B4-B foi concluída documentalmente com ressalvas (06/12/2026).
