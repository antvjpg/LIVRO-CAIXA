# Rastreabilidade B6/B7 — critério → Notion → GitHub → teste → evidência → status

> Registro de 11/12/2026 (atualizado em 13/12/2026 para as linhas C05/C10). Nenhum `PASS` contratual. Os estados auxiliares (`IMPLEMENTATION_COMPLETE`, `VALIDATION_PENDING`, `EXTERNAL_DEPENDENCY`, `PRODUCT_FLOW_PENDING`) descrevem por que algo não encerrou; **não** substituem a situação contratual (`PARCIAL`, `BLOQUEADO`, `NOT RUN` etc.).
>
> Notion: índice C.O.D.E. Accessibility Audit (`https://app.notion.com/p/42ccf6c0c0bd81a1beb0e8eb000eec2e`), B6 (`https://app.notion.com/p/42fcf6c0c0bd81ce8a2cfae8c61715b9`) e B7 (`https://app.notion.com/p/433cf6c0c0bd817a802fe58e37bda2a3`). Base GitHub: branch `feat/code-accessibility`; HEAD documental desta atualização `d95b1ab9` (o último HEAD do A11Y em 13/12/2026 é `0a815ace`, CI run `49101924401` success; as linhas abaixo citam commits/execuções próprios).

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
| Aceite humano | B6 | n/a | n/a | Declaração de 11/12/2026 | `VALIDATION_PENDING` | `PARCIAL` (aceite declarado em 11/12/2026; validação independente e Q12: validação pendente) |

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
