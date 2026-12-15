# Rastreabilidade B6/B7 — critério → Notion → GitHub → teste → evidência → status

> Registro de 11/12/2026 (atualizado em 13/12/2026 para as linhas C05/C10). Nenhum `PASS` contratual. Os estados auxiliares (`IMPLEMENTATION_COMPLETE`, `VALIDATION_PENDING`, `EXTERNAL_DEPENDENCY`, `PRODUCT_FLOW_PENDING`) descrevem por que algo não encerrou; **não** substituem a situação contratual (`PARCIAL`, `BLOQUEADO`, `NOT RUN` etc.).
>
> Notion: índice C.O.D.E. Accessibility Audit (`https://app.notion.com/p/42ccf6c0c0bd81a1beb0e8eb000eec2e`), B6 (`https://app.notion.com/p/42fcf6c0c0bd81ce8a2cfae8c61715b9`) e B7 (`https://app.notion.com/p/433cf6c0c0bd817a802fe58e37bda2a3`). Base GitHub: branch `feat/code-accessibility`; HEAD de implementação `af0cb78f2fe363a9450c6495332f931f9f10f621` (commit corretivo `33aa3b8d69df625c69d9275617bc03ace8c9a72c`, commit de ajustes `af0cb78f`), CI `49161577061` SUCCESS. As linhas abaixo citam commits/execuções próprios; referências anteriores (`d95b1ab9`, `0a815ace`) são snapshots históricos. Commit documental desta reconciliação: `daa2edffbd3d8e0724bf62bd3774658c743ae44d` (CI `49163029246` SUCCESS no SHA exato); cada CI é atribuída somente ao SHA que validou.

## Matriz

| Critério | Notion | Arquivo GitHub | Teste | Evidência | Auxiliar | Contratual |
|---|---|---|---|---|---|---|
| C01 | B6 §C01 | `e2e/a11y/core/classification.cjs`, `request-contract.cjs` | `classification.test.cjs`, `request-contract.test.cjs` | CI A11Y (runs por SHA) | `VALIDATION_PENDING` | `PARCIAL` |
| C02 | B6 §C02 | `core/shared.cjs`, `core/errors.cjs`, `core/record.cjs` | `errors.test.cjs`, `core.test.cjs`, `record.test.cjs` | CI A11Y | `VALIDATION_PENDING` | `PARCIAL` |
| C03 | B6 §C03 | `core/record.cjs`, `runtime/artifact-store.cjs` | `record.test.cjs`, `artifact-store.test.cjs` | Run `48912247282` (artifact inspecionado) | `IMPLEMENTATION_COMPLETE` (decisão aprovada) | `PARCIAL` |
| C04 | B6 §C04 | `e2e/helpers/sanitize.cjs` | `sanitize-value.test.cjs`, `fuzz.test.cjs` | CI A11Y | `VALIDATION_PENDING` | `PARCIAL` |
| C05 | B6 §C05 | `core/artifact-contract.cjs`, `core/record.cjs` | `artifact-contract.test.cjs`, `record.test.cjs` | CI A11Y `49061384002` (`5a92fd45`) | `PRODUCT_FLOW_PENDING` | `PARCIAL` |
| C06 | B6 §C06 | `e2e/helpers/console-watch.cjs`, `reports/generate-report.cjs` | `console-watch.test.cjs`, `generate-report.test.cjs` | CI A11Y + E2E | `VALIDATION_PENDING` | `PARCIAL` |
| C07 | B6 §C07 | `e2e/helpers/policy-vocabulary.cjs`, `core/publication-gate.cjs` | `request-contract.test.cjs`, `publication-gate.test.cjs` | CI A11Y | `VALIDATION_PENDING` | `PARCIAL` |
| C08 | B6 §C08 | `core/evidence.cjs` | `evidence.test.cjs` | CI A11Y | `PRODUCT_FLOW_PENDING` | `PARCIAL` |
| C09 | B6 §C09 | `e2e/helpers/session-state.cjs`, `global-teardown.cjs` | `session-state.test.cjs` | Run E2E `48885289513` (teardown real) | `VALIDATION_PENDING` | `PARCIAL` |
| C10 | B6 §C10 | `e2e/helpers/artifact-policy.cjs`, `core/render-report.cjs`, `core/record.cjs`, `runtime/artifact-store.cjs` | `artifact-policy.test.cjs`, `render-report.test.cjs`, `artifact-store.test.cjs`, `record.test.cjs` | CI A11Y `49061384002` (`5a92fd45`) | `PRODUCT_FLOW_PENDING` | `PARCIAL` |
| C11 | B6 §C11 | `e2e/helpers/sanitize.cjs`, `identity.cjs` | `sanitize-value.test.cjs` | CI A11Y | `VALIDATION_PENDING` | `PARCIAL` |
| C12 | B6 §C12 | `e2e/helpers/global-teardown.cjs`, `retention.cjs` | `global-teardown.test.cjs`, `retention.test.cjs` | Run E2E `48885289513` | `VALIDATION_PENDING` | `PARCIAL` |
| C13 | B6 §C13 | `.github/workflows/a11y.yml` | CI | Runs `48908386865` (f634b011), `48914309697` (31853de4) e `48912247282` (908b6442) — success; a run 48909983566 falhou no job de contrato e não é evidência | `IMPLEMENTATION_COMPLETE` | `PARCIAL` (CI success no SHA é evidência; novo HEAD exige nova execução) |
| C14 | B6 §C14 | `core/incident.cjs` | `incident.test.cjs` | CI A11Y | `VALIDATION_PENDING` (validação independente; Q12 decidida em 13/12/2026) | `PARCIAL` |
| C15 | B6 §C15 | `e2e/helpers/retention.cjs`, `docs/b6/C15-OPERACAO-RETENCAO.md` | `retention.test.cjs` (34 em 13/12/2026) | Dry-run `incomplete` + `CLEANUP_WARNING` | `EXTERNAL_DEPENDENCY` | `BLOCKED` |
| C16 | B6 §C16 | `core/authorization-ledger.cjs`, `core/publication-gate.cjs` | `authorization-ledger.test.cjs`, `publication-gate.test.cjs` | CI A11Y | `PRODUCT_FLOW_PENDING` | `PARCIAL` |
| B7 | B7 | `adapters/axe-adapter.cjs`, `runtime/*`, `e2e/livro-caixa/smoke/a11y-runtime.spec.js` | `axe-*` + `verify-run-artifacts` | Runs A11Y e E2E por SHA; spec multiaba executada no C.O.D.E. E2E `48972742672` (SHA `2e3a1c4b`, 9 abas) | `VALIDATION_PENDING` | `PARCIAL` |
| Revisão externa | Índice §B7 | pacote de revisão (a preparar) | n/a | n/a | `EXTERNAL_DEPENDENCY` | `NOT RUN` |
| Aceite humano | B6 | n/a | n/a | Declaração de 11/12/2026 | `VALIDATION_PENDING` | `PARCIAL` (aceite declarado em 11/12/2026; Q12 decidida em 13/12/2026; validação independente pendente) |
| F01 | B6 §Revisão adversarial | `core/shared.cjs`, `core/errors.cjs`, `core/record.cjs` | `errors.test.cjs` (F01), `core.test.cjs`, `record.test.cjs` | `af0cb78f` (CI `49161577061`) | `IMPLEMENTATION_COMPLETE` | `PARCIAL` (revisão independente pendente) |
| F02 | B6 §Revisão adversarial | `e2e/helpers/sanitize.cjs` | `fuzz.test.cjs` (oráculo), `sanitize-value.test.cjs` | `af0cb78f` (CI `49161577061`) | `VALIDATION_PENDING` (limitação formalizada: fronteira por forma/chave, sem DLP semântico) | `PARCIAL` |
| F03 | B6 §Revisão adversarial | `runtime/run-axe.cjs` | `run-axe.test.cjs` | `af0cb78f` (CI `49161577061`) | `IMPLEMENTATION_COMPLETE` | `PARCIAL` (revisão independente pendente) |
| F04 | B6 §Revisão adversarial | `core/classification.cjs` | `classification.test.cjs` | `af0cb78f` (CI `49161577061`) | `IMPLEMENTATION_COMPLETE` | `PARCIAL` (revisão independente pendente) |
| F05 | B6 §Revisão adversarial | `core/artifact-contract.cjs` | `artifact-contract.test.cjs` (12/12; 4 testes individuais de `capability`/`purpose`/`destination`/`classification` + combinação) | `af0cb78f` (CI `49161577061`); cobertura individual em `daa2edff` (CI `49163029246`) | `IMPLEMENTATION_COMPLETE` | `PARCIAL` (revisão independente pendente; `error-summary` valida contexto e combinação; `evidence-manifest` registra e valida `policyVersion` no registry) |
| F06 | B6 §Revisão adversarial | `core/publication-gate.cjs` | `publication-gate.test.cjs` | `af0cb78f` (CI `49161577061`) | `IMPLEMENTATION_COMPLETE` | `PARCIAL` (revisão independente pendente) |
| F07 | B6 §Revisão adversarial | `core/incident.cjs`, `core/authorization-ledger.cjs` | `incident.test.cjs`, `authorization-ledger.test.cjs` | `af0cb78f` (CI `49161577061`) | `IMPLEMENTATION_COMPLETE` (escalada ao owner sem workflow → pendente; autoridade do ator é declarada pelo chamador e não autenticada) | `PARCIAL` |
| F08 | B6 §Revisão adversarial | `tests/c16-conformance.test.cjs`, docs | `c16-conformance.test.cjs` | corrigido em 817db3b7 | `IMPLEMENTATION_COMPLETE` | `PARCIAL` |
| F09 | B6 §Revisão adversarial | `e2e/helpers/policy-vocabulary.cjs` | proveniência textual (sem teste dedicado) | `af0cb78f` (CI `49161577061`) | `VALIDATION_PENDING` (evidência primária da delegação de 10/12/2026 não localizada; registry agora cita a ressalva) | `PARCIAL` |
| F10 | B6 §Revisão adversarial | `runtime/run-axe.cjs` | `run-axe.test.cjs` | `af0cb78f` (CI `49161577061`) | `IMPLEMENTATION_COMPLETE` | `PARCIAL` (revisão independente pendente) |
| F11 | B6 §Revisão adversarial | `core/record.cjs`, `runtime/artifact-store.cjs` | `artifact-store.test.cjs`, `record.test.cjs` | `af0cb78f` (CI `49161577061`) | `IMPLEMENTATION_COMPLETE` | `PARCIAL` (revisão independente pendente) |
| F12 | B6 §Revisão adversarial | `docs/b6/RASTREABILIDADE.md`, `docs/b6/registro-correcoes.md` | `status-taxonomy.test.cjs` (consistência da matriz) | `af0cb78f` (CI `49161577061`) | `IMPLEMENTATION_COMPLETE` | `PARCIAL` (revisão independente pendente) |
| F13 | B6 §Revisão adversarial | `e2e/helpers/sanitize.cjs` | `sanitize-value.test.cjs` | `af0cb78f` (CI `49161577061`) | `IMPLEMENTATION_COMPLETE` | `PARCIAL` (revisão independente pendente) |


## Contagens (snapshot de 13/12/2026)

Informadas pelo executor (suítes locais):
- A11Y 310/310; PERF 101/101; retenção 47/47 (34 + 13); segurança serial 95/95; sintaxe OK (31 arquivos .js).

Reexecução local em 14/12/2026 (HEAD `d572b42e`, conteúdo de `e2e/a11y` inalterado):
- A11Y 312/312; PERF 123/123; retenção 77/77 (`retention` 34 + `retention-async` 30 + `retention-github` 13).

Confirmadas nos logs da CI `49161577061` (SHA `af0cb78f`, SUCCESS):
- A11Y 310/310; PERF 101/101; helpers/relatórios 94/94; Runtime A11Y (axe + Chromium) executado com sucesso.
- Retenção e segurança serial NÃO fazem parte desse workflow: não são contagens confirmadas pela CI.

## Procedimento de reconciliação (permanente)

Cada push relevante deve gerar um registro com: commit analisado, branch, data, arquivos alterados, critérios afetados (C/Q), testes executados, estado anterior, estado novo, divergências não resolvidas e responsável.

Regras:
1. O Notion é atualizado sem apagar histórico; o commit exato fundamenta a atualização.
2. Divergência não resolvida recebe status explícito (`PARCIAL`, `NÃO VERIFICADO`, `EM CONFLITO`), nunca é omitida.
3. Nenhum critério é declarado concluído sem referência verificável à implementação e à evidência, quando aplicável.
4. Contagem de testes é sempre um snapshot datado, não um estado eterno.

## Limites desta matriz

- As execuções de CI são atribuídas aos SHAs observados nesta sessão; um novo HEAD exige nova execução.
- Os 5 itens de contraste da B7 seguem `incomplete` (inspeção visual indisponível no Termux).
- Cancelamento/interrupção física permanece `NOT VERIFIED`.
- A matriz não substitui a revisão externa nem o aceite humano.


## Retificação vigente — estado observado no GitLab (15/12/2026)

> Esta seção prevalece sobre as referências históricas a GitHub/SHAs anteriores até a próxima reconciliação. Fonte consultada: projeto GitLab `antvjpg/LIVRO-CAIXA`, branch `feat/code-accessibility`, HEAD `a0527f3f2b8fcf4715217be0f9802f670b4b8cc1`.

- Pipeline #34 (`3204586125`) SUCCESS no SHA `a0527f3f`; jobs executados: `a11y-contract` e `worker-tests`. `a11y-runtime` e `code-e2e` não executaram.
- Pipeline #33 (`3204554847`, SHA `79dce287`) FAILED. Job `19014443227`: duas ocorrências `label-content-name-mismatch` (serious) na aba Caixa e timeout de 25 s no fechamento de `#panelInvestMovement` no teste de Investimentos. Sem evidência posterior suficiente para marcar essas falhas como corrigidas.
- **B6: EM REVISÃO; nenhum PASS contratual.** Revisão independente final e aceite humano continuam pendentes. Q12: cinco decisões humanas registradas.
- **C15: BLOCKED / EXTERNAL_DEPENDENCY.** Preservar a decisão LCK-07: lock local aceito com limitação contra fabricação deliberada explicitada. Cron não é gate desta fase. Não afirmar storage externo ou execução agendada contínua comprovados.
- **B7: PARCIAL / ABERTA.** O job runtime é manual e não foi executado no pipeline #34. A cobertura histórica de nove abas não deve ser tratada como reproduzida no HEAD atual.
- PERF integra a extensão A11Y em `e2e/a11y/perf/`; lifecycle isolado não conectado ao Core. Nenhum PASS global.

O sucesso do pipeline #34 vale somente para os jobs efetivamente executados e para o SHA indicado; não substitui revisão independente nem aceite humano.
