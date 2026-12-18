# C.O.D.E. A11Y

## Estado atual

> Fonte vigente de contagem e estado: `docs/b6/registro-correcoes.md` (seção mais recente). As contagens abaixo são snapshots datados e não substituem o registro.

- Testes (snapshot de 13/12/2026): **294 testes Node, 294 pass, 0 fail** (`node --test e2e/a11y/tests/*.test.cjs`). `19/19`, `22/22`, `25/25`, `136/136`, `198/198`, `221/221`, `222/222`, `237/237`, `239/239`, `246/246`, `250/250`, `259/259`, `260/260`, `264/264`, `266/266`, `271/271`, `272/272` e `281/281` são snapshots históricos.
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


## Retificação vigente — reconciliação GitLab (15/12/2026)

Esta seção prevalece sobre os snapshots históricos acima até nova reconciliação. Repositório vigente: GitLab `antvjpg/LIVRO-CAIXA`, branch `feat/code-accessibility`, HEAD consultado `a0527f3f2b8fcf4715217be0f9802f670b4b8cc1`.

- Pipeline GitLab #34 (`3204586125`): **SUCCESS** no SHA `a0527f3f`; executou somente `a11y-contract` e `worker-tests`. Os jobs `a11y-runtime` e `code-e2e` não foram executados.
- Pipeline #33 (`3204554847`, SHA `79dce287`): **FAILED** no job `19014443227`. Log registra duas violações `label-content-name-mismatch` (serious) na aba Caixa e timeout de 25 s aguardando fechamento de `#panelInvestMovement` no teste de Investimentos. A correção dessas falhas ainda não foi comprovada.
- O job `a11y-runtime` permanece manual e não executado no pipeline #34. O estado B7 é **PARCIAL / ABERTA**; cobertura histórica de nove abas não é evidência reproduzível no HEAD atual.
- B6 permanece **EM REVISÃO**, sem PASS contratual. As decisões humanas Q12 estão registradas; revisão independente final e aceite humano permanecem gates. C15 continua **BLOCKED / EXTERNAL_DEPENDENCY** nos limites documentados; LCK-07 mantém a decisão humana de aceitar o lock local com a limitação contra fabricação deliberada explicitada. Cron não é critério de encerramento desta fase.
- O PERF é subdomínio da extensão A11Y, localizado em `e2e/a11y/perf/`; não é uma oitava fase nem contrato externo à extensão. O lifecycle `perf/core/lifecycle.cjs` permanece testado isoladamente e **não está conectado** ao Core PERF. Pipeline #34 não comprova runtime A11Y nem execução integral de PERF.
- GitLab está sem Merge Requests e Issues habilitados; workflows GitHub `retention.yml` e `model-failed-alert.yml` não foram portados. Não declarar equivalência operacional integral.

Nenhum PASS global A11Y/PERF é declarado. Esta atualização é documental; não altera código funcional nem reclassifica evidência histórica.


## Retificação vigente — execução A11Y + PERF no GitLab (16/12/2026)

- Branch `feat/code-accessibility`, SHA `35c82105581b45167818873f70bfa9116fa4a5bf`.
- Pipeline #58 (`3207571284`) SUCCESS: `a11y-contract`, `a11y-runtime`, `a11y-authenticated-runtime`, `perf-runtime` e `worker-tests`.
- Contratos: A11Y 327/327, PERF 124/124, helpers/relatórios 95/95; sintaxe OK.
- Runtime público: completed, 0 violações, 1 incomplete, estado accessibility unknown.
- Runtime autenticado: 9 abas, teclado/foco, reduced motion e CAN-02; 6 passed incluindo setup. B7 continua PARCIAL por cobertura de estados internos, CAN-01/CAN-03–07, F-01, revisão independente e aceite humano pendentes.
- Runtime PERF: movimento normal e reduced-motion concluídos. Achados medidos: CLS 0,693; INP indisponível sem interação real confiável; 5 frames perdidos em cada execução. São métricas/achados, não aprovação.
- A integração técnica A11Y × PERF está executada em CI no GitLab, com ressalvas. A falha anterior do GitHub A11Y permanece fora desta rodada, conforme escopo definido.

Fonte: [pipeline #58](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/pipelines/3207571284).


## Retificação — runtime autenticado Caller/Core/Adapter (16/12/2026)

- SHA `61155e8a4e953692b396914d79d2c4b546a81972`; pipeline GitLab #60 (`3207599760`) SUCCESS.
- A varredura autenticada de nove abas agora percorre Caller → Core → Adapter axe-core com Page emprestada e valida o registro B5 via `toRuntimeRecord`; não há mais chamada direta `window.axe.run()` no spec B7.
- Job autenticado: 5 passed, incluindo nove abas, teclado/foco/reduced-motion e CAN-02.
- B7 continua PARCIAL: CAN-01/CAN-03–07, F-01, estados internos/assistivos, item axe incomplete, revisão independente e aceite humano pendentes.
- Runtime PERF segue comprovado no pipeline #58; será reexecutado no mesmo SHA da próxima revisão documental.


## Retificação final — A11Y + PERF no mesmo SHA (16/12/2026)

- SHA `ad1b3c6fc67c8997be20edda5010316157c60580`; GitLab pipeline #61 (`3207617729`) SUCCESS.
- Quatro jobs SUCCESS: contrato A11Y/PERF, runtime A11Y público, runtime A11Y autenticado e runtime PERF.
- Suítes: A11Y 327/327; PERF 124/124; helpers/relatórios 95/95; sintaxe OK.
- B7 autenticado percorre nove abas via Caller → Core → Adapter e valida record B5; teclado/foco/reduced-motion e CAN-02; 6 passed incluindo setup.
- B7 permanece PARCIAL: CAN-01/CAN-03–07, F-01, estados internos/assistivos, 1 incomplete, revisão independente e aceite humano pendentes.
- PERF normal/reduced-motion completed no mesmo SHA. Achados: CLS 0,693, INP indisponível, 3 frames perdidos na coleta normal e 1 na coleta reduce; sem interação real via Input.
- Integração técnica A11Y × PERF concluída em CI com ressalvas; a falha histórica do GitHub A11Y continua fora deste escopo.

Fonte: [pipeline #61](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/pipelines/3207617729).
