# Architecture

## Visão geral

Caller → Core → Capability neutra/Adapter.

- `runAlpha02` é um caller fino e chama `runCore`; `runCore` aguarda `capability.collect(request)`.
- A Capability devolve um objeto com `accessibility` própria ou `operationError`.
- `experimental` é sempre `true`, derivado por `resultBase` (não é entrada da Capability).
- O Core não converte `operationError` em sucesso.

## Dimensões do resultado

`executionStatus` é provisório: `completed | incomplete | failed | rejected` — nunca `PASS`.

As dimensões da Q3 permanecem separadas:

- `executionStatus` (topo, mantido por compatibilidade com consumidores);
- `accessibility` bruta;
- `provenance`;
- `operationError`.

Nenhum estado de acessibilidade é normalizado ou convertido; `completed` não é aprovação; um resultado com `passes` não prova ausência de violações fora da cobertura declarada.

Campos preservados separadamente no resultado: `accessibility`, `provenance`, `operationError`, `originalCause`, `secondary`, `context`, `operation`, `requestId`, `name`, `message`.

## Identidade

A identidade é em camadas:

- o Runner resolve a tupla C.O.D.E. (`workflowId` + `runId` + `runAttempt`);
- o Caller é dono do `requestId`;
- a Capability é dona apenas do seu `capabilityRequestId` com namespace;
- o Core os preserva sem inventar IDs (não há `executionId`/`evidenceId` no resultado Alpha).

`operationError.requestId` é o `requestId` da execução. Um `requestId` não vazio fornecido pela Capability é preservado como `context.capabilityRequestId` somente quando essa chave está ausente (campo provisório; a B5 é dona do schema final; contexto existente nunca é sobrescrito).

## Responsabilidades do Caller/Capability

O Caller/Capability é dono de: cenário, rota, interação, `Page`, `Browser`, `BrowserContext`, sessão, ciclo de vida do browser, ownership de limpeza e política de sanitização.

Um perfil autenticado exige `sessionRef`, `sessionOwner`, `source` e `invalidSession: fail`.

Quando uma Capability declara `id`, ele deve casar com `request.capability.id`.

## Contrato do request

`core/request-contract.cjs` valida o subconjunto B5-Q1 antes da coleta:

- allowlist de `contractVersion` (`1.0.0`);
- `requestId`, identidade de execução C.O.D.E., target, scenario, viewport, profile, capability;
- configuration/theme/scope/extensions opcionais.

Requests inválidos viram `rejected` com `operationError.context.validationErrors`, nunca `PASS`.

## Ciclo de vida e limpeza

- A limpeza fica fora do modelo de ownership do Core. `core/cleanup.cjs` é a representação de referência da Q5: estados `not-required | pending | attempted | released | failed | unknown | orphaned`, tentativas contadas; `released` só com `confirmationRef`; `unknown` não é liberado; `orphaned` não autoriza remoção; `combineErrors` mantém `operationError` e `cleanupError` separados (falha de limpeza produz `CLEANUP_WARNING`, nunca substitui a causa primária).
- A release em `core/cleanup.cjs` exige um registro de ownership `OWNED` para o mesmo recurso e dono, mais `confirmationRef`.
- `core/lifecycle.cjs` é a máquina da Q6: `received → validating → ready → collecting → collecting-partial → finishing`, com terminais `completed | incomplete | rejected | failed | cancelled`. Cancelamento pedido não interrompe (só a confirmação leva a `cancelled`); timeout é evento/resultado, não estado; a limpeza é dimensão separada (Q5). O cancelamento é registrado como lógico (`interruption: NOT VERIFIED` até a B7 provar o contrário).
- `runCore` marca `incomplete` somente quando há evidência de acessibilidade (proveniência apenas + erro é `failed`).

## Modelos de referência do Core

- `core/ownership.cjs` (Q4): dono exclusivo `{ type, id }`; handoff proposto com `evidenceRef`, aceito só pelo alvo; rejeição volta ao dono original; release só pelo dono efetivo com `confirmationRef`; estados `OWNED`/`HANDOFF_PROPOSED`/`RELEASED`, nunca `PASS`.
- `core/evidence.cjs` (Q10): referências de artefato carregam caminho, tamanho em bytes e SHA-256 sobre bytes identificados (sem digest quando os bytes não estão disponíveis); classificação `PRESENTE E VERIFICÁVEL`, `PRESENTE, INTEGRIDADE NÃO VERIFICADA`, `DECLARADO, NÃO LOCALIZADO`, `INCOMPLETO`, `NÃO VERIFICADO` ou `EM CONFLITO`; reprodutibilidade (`REPRODUZIDO`/`NÃO REPRODUZIDO`/`NÃO TENTADO`) é dimensão separada.
- `core/field-levels.cjs` (Q11): divisão MUST/SHOULD/FUTURE + critérios objetivos de extensão.
- `core/closure.cjs` (Q12): matriz de fechamento — as 12 perguntas devem estar `DECIDIDA` ou `ENCAMINHADA`; `PARCIAL`/`PENDENTE` bloqueiam.
- `core/versions.cjs`: `contractVersion` (`1.0.0`) e `schemaVersion` (`a11y-result/1.0`) como identificadores opacos distintos, com classificação explícita de compatibilidade (editorial/aditiva/incompatível/schema-version; ausente ou desconhecido é rejeitado).

## Record canônico A11Y (Q9)

`core/record.cjs` é o mapeamento canônico do record A11Y: função pura sobre o request validado e o resultado do Core (ambas as versões, campos de correlação, `executionStatus`, `accessibility`, `provenance`, `operationError`, `cleanupError`/`cleanup` nulos porque não são de sua posse, `artifacts`/`warnings` vazios), sem formato de suíte Playwright, sem segredos e sem I/O.

Desde 13/12/2026 `assertRecordShape` também impõe o contrato semântico dos campos aninhados:

- `execution`, `target`, `viewport`, `scenario` e `profile` são estruturas fechadas (chaves desconhecidas rejeitadas; podem ser nulas somente quando `executionStatus` é `rejected`);
- `accessibility`/`provenance` são envelopes sanitizados limitados (`RECORD_LIMITS`: profundidade 6, 32 chaves, 50 itens, strings de 500 caracteres);
- `operationError`/`cleanupError` projetam apenas `kind, name, code, message, requestId, operation, context, secondary, stack, omitted` (o `originalCause` bruto não é serializado; o manifesto de minimização o registra como `omitted`/`raw-cause-not-projected`);
- `cleanup` é sempre nulo e `artifacts` sempre `[]`.

## Erros (Q7)

`core/errors.cjs` é a forma estável de erro: `name`, `message`, `requestId`, `operation`, `context`, `originalCause`, `secondary`. `cause` é aceito apenas como alias de entrada; propriedades arbitrárias de `Error` não são serializadas; `composeErrors` mantém `operationError` e `cleanupError` separados.

## Invariantes

- Sem estado durável/global no Core; sem runner/lock/auth; sem limpeza remota/destrutiva; sem mutação de app/Firebase/Firestore/Auth.
- Nenhuma conversão no-PASS: `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `PASS no efeito colateral`.
- Os estados `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause`, `secondary` nunca são convertidos em `PASS`.
- Adapter não tem ownership.

## Estado da B6

A B6 está **parcialmente implementada**: existem `sanitizeValue` recursivo, sanitização na origem do erro do Core e na fronteira do record, geração de relatório fail-closed, URLs/caminhos de artefato normalizados, gate de publicação puro e testes de contrato A11Y na CI; retenção/descarte de sessão e a política por destino continuam abertas.

O registro rastreável é `docs/b6/registro-correcoes.md` (`B6-C01..C16`); nenhuma correção é declarada `RESOLVIDO` a menos que o registro diga isso. Não há axe-core/@axe-core/@axe-core/playwright/Playwright/CDP/C4/chrome-remote-interface/Firebase/firestore/firebase-tools; sem mudança de pacote/lock; a CI roda `e2e/a11y/tests`; sem conversões no-PASS. Adapter fake para testes unitários; o runtime da B7 usa o adapter axe real.

## Evidência de runtime da B7

`runtime/axe-runner.cjs` mantém o ciclo de vida Browser/Context/Page sob posse do Caller, com registros de ownership/limpeza. `runtime/artifact-store.cjs` persiste, por `runId`:

- o `a11y-minimization-manifest/1.0` versionado (classe proveniência, 30 dias locais desde 12/12/2026; texto anterior dizia 180);
- o `axe-summary/1.0` minimizado (derivado-local, 30 dias);
- os dois cruzados por referência, com a exceção delimitada de artifact do GitHub autorizada em 11/12/2026.

Nenhum `PASS` contratual.
