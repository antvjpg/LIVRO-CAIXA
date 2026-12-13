# C.O.D.E. A11Y

## Estado atual

> Fonte vigente de contagem e estado: `docs/b6/registro-correcoes.md` (seção mais recente). As contagens abaixo são snapshots datados e não substituem o registro.

- Testes (snapshot de 13/12/2026): **285 testes Node, 285 pass, 0 fail** (`node --test e2e/a11y/tests/*.test.cjs`). `19/19`, `22/22`, `25/25`, `136/136`, `198/198`, `221/221`, `222/222`, `237/237`, `239/239`, `246/246`, `250/250`, `259/259`, `260/260`, `264/264`, `266/266`, `271/271`, `272/272` e `281/281` são snapshots históricos.
- B4 e B5 concluídas documentalmente com ressalvas; B6 em andamento documental, **não concluída**; B7 **iniciada** (runtime axe + Chromium no CI; no Termux segue `NOT RUN` por incompatibilidade de plataforma).
- Runtime axe/Playwright/Page/CDP/C4 `NÃO VERIFICADO`; `Alpha-03 NOT RUN`. Nenhum `PASS` contratual.
- Módulos do Core: `core.cjs`, `request-contract.cjs`, `errors.cjs`, `shared.cjs`, `classification.cjs`, `ownership.cjs`, `cleanup.cjs`, `lifecycle.cjs`, `versions.cjs`, `record.cjs`, `publication-gate.cjs`, `artifact-contract.cjs`, `authorization-ledger.cjs`, `evidence.cjs`, `field-levels.cjs`, `closure.cjs`; ferramenta em `tools/`.
- Cancelamento lógico registrado; interrupção física não provada (`NOT VERIFIED` até a B7).

Experimental C.O.D.E. Accessibility Audit module. Current scope is minimal Core + Caller + fake adapter + unit tests; no real axe-core/Playwright/CDP/Firebase integration. `e2e/accessibility` was renamed to `e2e/a11y`; `accessibility` output key is preserved. `.cjs` CommonJS under `e2e/package.json type=commonjs`; root `package.json type=module` unchanged.

- `core/core.cjs`: `runCore(request, capability)`.
- `caller.cjs`: `runAlpha02(request, capability)`, thin Caller -> Core -> capability.
- `adapters/fake-adapter.cjs`: `createFakeAdapter(outcome)`.
- `tests/`: `node:test` + `node:assert/strict`.
- `docs/architecture.md`, `docs/alpha-02.md`, `docs/traceability.md`, `docs/b4b/`, `docs/b4c/`, `docs/b4d/`, `docs/b6/registro-correcoes.md`.
- Run: `node --test e2e/a11y/tests/*.test.cjs`.
- Syntax: `node --check e2e/a11y/core/core.cjs`, `node --check e2e/a11y/caller.cjs`, `node --check e2e/a11y/adapters/fake-adapter.cjs`, `node --test`; `npm run code:syntax` only checks app `.js`, not `.cjs`.
- Artefatos originais J1/F, checkout axe-core e cópias B4B-OC/B4B-OC-RECOVER vivem fora do repositório (Notion/Termux); os documentos os citam por caminho histórico.
- No no-pass conversions; `executionStatus` never `PASS`; `completed` not `PASS`.
- Transições proibidas (nenhuma pode virar `PASS`): `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`.
