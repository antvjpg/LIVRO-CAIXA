# C05/C10 — Investigação do schema do `a11y-record` (12 dimensões)

> Documento de 12/12/2026. Base: HEAD `68fd5c61` (`refactor(perf): rename e2e/a11y/performance to e2e/a11y/perf`), branch `feat/code-accessibility`.
> Escopo: investigação **somente leitura**. Nenhum código foi alterado para C05/C10.
> Nenhum `PASS` contratual é declarado. C05 e C10 permanecem como o registro oficial da B6 indica (C05 implementada com ressalva; C10 aberta/parcial).

Convenções (AGENTS.md §60):

- **Fato observado** — lido ou executado diretamente no repositório.
- **Interpretação** — análise sobre o fato.
- **Hipótese** — não confirmada.
- **Não verificado** — pendente.

---

## 1. Objetivo

Determinar se o contrato do `a11y-record` (C05) e a fronteira de dados do record (C10) fecham a estrutura do artefato de ponta a ponta, ou se existe lacuna entre:

```
produtor (record.cjs)
↓
validador do contrato (artifact-contract.cjs → assertRecordShape)
↓
consumidores (publication-gate, artifact-store, render-report, axe-runner, testes)
```

## 2. Método

Leitura integral dos módulos e testes do pipeline A11Y, `grep` por consumidores, e sonda empírica executada com `node -e` chamando `assertRecordShape` com um record canônico e 16 desvios aninhados. Nenhum arquivo foi modificado.

## 3. Fatos observados (evidências)

- `e2e/a11y/core/record.cjs` (168 linhas): `toA11yRecord` monta o topo com 16 campos (`RECORD_FIELDS`); `assertRecordShape` (l126) valida **somente o topo**; `serializeA11yRecord` e `exportA11yRecord` reutilizam esse validador.
- `e2e/a11y/core/artifact-contract.cjs`: `assertA11yRecord` (l282) delega ao `assertRecordShape` injetado; `assertArtifactOfType` (l301–304) exige `deps.assertRecordShape` para `a11y-record`; os outros três outputTypes têm schema semântico próprio fechado.
- `e2e/a11y/core/publication-gate.cjs` (266 linhas): valida topo (contractVersion/schemaVersion herdados do artifact), digest, selo de sanitização e autorização selada; não valida estrutura aninhada.
- Sonda empírica: 16 desvios aninhados (campo extra em `execution`; `runAttempt` string `'1'`; campo extra em `target`; `viewport` com `width:-1, height:0`; campo extra em `viewport`; `accessibility:'texto qualquer'`; objeto desconhecido aninhado em `accessibility`; `provenance: 42`; `operationError` arbitrário; `cleanupError` arbitrário; `warnings` com objetos; `scenario` com campo extra; `profile` com `sessionRef`; `execution: null`; `target: undefined`) foram **16/16 aceitos** por `assertRecordShape`.
- `e2e/a11y/tests/artifact-contract.test.cjs`: o teste “nested objects are validated, not only the top level” cobre `error-summary`, `manifest` e `report`; para `a11y-record` há apenas o teste de delegação (campo extra no topo → `schema_record`; ausência de `assertRecordShape` → `schema_internal`).
- `e2e/a11y/tests/record.test.cjs` e `non-conventional.test.cjs` dependem de conteúdo aninhado livre (sanitizado) em `accessibility`, `provenance` e `operationError`, por exemplo: canário em `accessibility.meta.sessionToken`, `provenance.authorization`, `operationError.context.password`, `operationError.originalCause.apiKey`, `operationError.secondary[0].cookie`, `accessibility.extra.list[].token`, e `originalCause={raw:true}` preservado.

## 4. Respostas às 12 dimensões

### 4.1 Campos produzidos

**Fato:** topo (`RECORD_FIELDS`): `contractVersion`, `schemaVersion`, `requestId`, `execution`, `target`, `scenario`, `viewport`, `profile`, `executionStatus`, `accessibility`, `provenance`, `operationError`, `cleanupError`, `cleanup`, `artifacts`, `warnings`.
Internos: `execution{runId, runAttempt, workflowId}`; `target{kind, origin, route, reference?, scope?}`; `scenario{id}|null`; `viewport{width, height, deviceScaleFactor?, isMobile?, hasTouch?, orientation?}`; `profile{mode}|null`.

### 4.2 Obrigatórios e opcionais

**Fato:** `assertRecordShape` exige apenas `executionStatus` (enum), `requestId` (regex), `contractVersion` e `schemaVersion` (iguais aos atuais). `execution: null` e `target: undefined` foram aceitos. Opcionais internos: `target.reference`, `target.scope`, extras de `viewport`.

### 4.3 Tipos

**Fato:** `requestId` string `/^req_[0-9a-f]{20}$/`; versões constantes; `executionStatus` enum. Frouxos: `execution.runAttempt` aceito como string `'1'`; `viewport.width/height` aceitos como `-1`/`0`; `accessibility`/`provenance`/`operationError`/`cleanupError` aceitos como primitivos (`'texto'`, `42`).

### 4.4 Enums

**Fato:** apenas `EXECUTION_STATUSES = completed | incomplete | failed | rejected`. Nunca `PASS`.

### 4.5 `null`

**Fato:** `accessibility`, `provenance`, `operationError`, `cleanupError`, `cleanup` podem ser `null`; `execution`/`target`/`scenario`/`viewport`/`profile` podem vir `null` via `copy*`; `cleanup` é sempre `null`; `artifacts` é sempre `[]`.

### 4.6 Objetos ausentes

**Fato:** não há obrigatoriedade aninhada. O topo também não exige a presença de `execution`, `target`, etc.

### 4.7 Texto livre

**Fato:** `target.route` (pathname sanitizado), `warnings`, e todo o conteúdo de `accessibility`/`provenance`/`operationError`/`cleanupError` (sanitizado por chave, não por schema).

### 4.8 Campos que transportam dados brutos

**Fato:** `execution.runAttempt`, `viewport.*`, `accessibility`, `provenance`, `operationError.originalCause/secondary/context`. São arbitrários e apenas sanitizados. `target.url` nunca é projetado.

### 4.9 Propriedades desconhecidas

**Fato:** no topo → `PublicationError('record_shape_invalid')`. Aninhadas → aceitas (sonda: 16/16 aceitos).

### 4.10 O produtor satisfaz um schema mais rigoroso?

**Fato/Interpretação:** não há schema mais rigoroso para satisfazer ou violar: produtor e validador são a mesma função fraca. `assertA11yRecord` só delega, e o `publication-gate` valida apenas topo + selo de sanitização.

### 4.11 Divergências schema × produtor × consumidor

**Fato/Interpretação:**

- O contrato semântico existe para 3 dos 4 outputTypes; o `a11y-record` é a exceção.
- Os testes atuais dependem de payload aninhado livre; fechar totalmente `accessibility`/`provenance`/`operationError` quebraria testes legítimos de sanitização.
- `e2e/a11y/perf/core/record.cjs` possui `assertRecordShape` própria (cópia em `perf/`) — **fora do escopo** desta correção; não editar por engano.

### 4.12 Consumidores e dependências

**Fato:** `toA11yRecord` é usado por `core/record.cjs`, `core/render-report.cjs`, `runtime/axe-runner.cjs` e testes (`record`, `non-conventional`, `artifact-contract`, `artifact-store`). `serializeA11yRecord`/`exportA11yRecord` são usados por `record.test.cjs` (l24, l112, l126–127, l137, l156, l218) e `non-conventional.test.cjs` (l197, l248–249). O `artifact-store` consome o record via `getMinimizationManifest` e campos de execução (`operationError`, `cleanupError`, `warnings`).

## 5. Proposta de desenho (3 camadas, mudança mínima)

1. **Campos próprios do LIVRO-CAIXA** (`execution`, `target`, `viewport`, `scenario`, `profile`): schema fechado estrito, reaproveitando `LIMITS` e helpers de `artifact-contract.cjs` (`expectObject`, `expectString`, `expectEnum`, …).
2. **Payloads de terceiros** (`accessibility`, `provenance`, `operationError`, `cleanupError`, `warnings`): envelope obrigatório (`null` ou valor sanitizado dentro dos limites de profundidade/tamanho), sem fechar as chaves internas, preservando os testes de canário existentes.
3. **Topo** (`requestId`, `executionStatus`, versões, `cleanup`, `artifacts`): já validado; manter.

**Interpretação:** essa divisão fecha o que o projeto controla sem proibir conteúdo sanitizado legítimo de terceiros (axe-core, erro operacional).

## 6. Bloqueios e decisões pendentes

- **`operationError.originalCause.raw`**: determinar se é necessário. Se não, remover do artefato serializado (não basta renomear); se sim, definir formato fechado e sanitizado com limites explícitos.
- A implementação dos schemas semânticos depende dessa decisão e de aprovação do escopo (a tarefa atual era somente leitura).

## 7. Não verificado

- Execução da suíte completa após a futura implementação (nenhuma alteração foi feita ainda).
- Revisão independente do desenho proposto.
- `e2e/a11y/perf/*` (cópia PERF com `assertRecordShape` própria) não foi analisada em profundidade.

## 8. Conclusão

**Interpretação com base nos fatos acima:** a lacuna C05/C10 está confirmada no HEAD `68fd5c61` — o `a11y-record` é validado apenas no topo, e nenhum teste exercita propriedades aninhadas desconhecidas ou tipos inválidos nos campos internos. Nenhum `PASS` é declarado; C05/C10 seguem abertas para implementação após decisão sobre o desenho e sobre `originalCause.raw`.

---

## 9. Conclusão da implementação (13/12/2026)

Esta seção não substitui as evidências anteriores; registra o que foi implementado depois da investigação.

### Problema encontrado e causa técnica

`assertRecordShape()` validava apenas o topo do registro (campos permitidos, `executionStatus`, `requestId`, versões). Os objetos aninhados controlados pelo projeto (`execution`, `target`, `viewport`, `scenario`, `profile`) e os payloads de erro (`operationError`, `cleanupError`, `warnings`) eram aceitos sem checagem de forma, tipo ou valor, e `operationError.originalCause` preservava conteúdo bruto arbitrário.

### Arquivos afetados

- `e2e/a11y/core/record.cjs` — contrato semântico dos aninhados e projeção do erro operacional.
- `e2e/a11y/tests/record.test.cjs` — testes positivos e negativos; expectativa de `originalCause` atualizada.

### Estruturas antes e depois

| Campo | Antes | Depois |
|---|---|---|
| `execution` | qualquer objeto (ou `null` sempre aceito) | `null` apenas se `rejected`; senão objeto com exatamente `runId`/`runAttempt`/`workflowId`; `runAttempt` inteiro ≥ 1 |
| `target` | qualquer objeto (ou `null`) | `null` apenas se `rejected`; chaves `kind`/`origin`/`route`/`reference?`/`scope?`; `reference` opaco `ref:<hex16>` |
| `viewport` | qualquer objeto (ou `null`) | `null` apenas se `rejected`; `width`/`height` inteiros ≥ 1; `deviceScaleFactor` positivo finito; booleanos; orientação `portrait`/`landscape` |
| `scenario` | qualquer objeto (ou `null`) | `null` apenas se `rejected`; exatamente `{id}` token projetado |
| `profile` | qualquer objeto (ou `null`) | `null` apenas se `rejected`; exatamente `{mode}` token projetado |
| `accessibility`, `provenance` | qualquer valor sanitizado | `null` ou objeto sanitizado com profundidade ≤ 6, ≤ 32 chaves, ≤ 50 itens, strings ≤ 500, números finitos |
| `operationError`, `cleanupError` | qualquer valor sanitizado | `null` ou objeto limitado às chaves do contrato de diagnóstico (`kind`, `name`, `code`, `message`, `requestId`, `operation`, `context`, `secondary`, `stack`, `omitted`) |
| `cleanup` | qualquer valor | exatamente `null` |
| `artifacts` | qualquer valor | exatamente `[]` |
| `warnings` | qualquer valor | array de strings, ≤ 20 avisos, ≤ 300 caracteres cada |

Os payloads `accessibility` e `provenance` mantêm conteúdo variável legítimo (definido pela capability e pela política de classes); a fronteira é o envelope tipado e limitado, não a lista de chaves internas.

### Decisão sobre `operationError.originalCause.raw`

- Consumidores encontrados: apenas testes (`record.test.cjs`, `core.test.cjs`, `caller.test.cjs`, `errors.test.cjs`, `classification.test.cjs`); nenhum código de produção, do app ou do worker lê `originalCause`.
- Decisão: **não serializar** `originalCause` no registro. A causa continua sendo diagnosticada pelo próprio erro operacional (`name`, `code`, `message`, `stack`, `context`, `secondary`, `omitted`), que preserva causalidade sem transportar objeto bruto.
- Consequência: `operationError`/`cleanupError` são projetados pelas chaves do contrato; `originalCause` é registrado no manifesto de minimização como `omitted`/`raw-cause-not-projected`; nenhum renomeio mantém o conteúdo.

### Regras de validação implementadas

- Chaves desconhecidas em objetos controlados → `PublicationError('record_shape_invalid')`.
- Tipos, faixas e enums verificados por campo; números não finitos, arrays onde se espera objeto, strings acima do limite e profundidade excessiva → `record_shape_invalid`.
- Mensagens de erro citam apenas o caminho do campo e a regra violada, nunca o valor.
- Sanitização e validação permanecem separadas: o produtor sanitiza, o validador verifica a forma.

### Testes

- Novos: 4 testes em `record.test.cjs` (`C05 nested record structures are validated semantically`, `C05 structural fields may be null only for a rejected request`, `C05 payload envelopes reject non-finite numbers and oversized content`, `C05 operationError keeps the diagnostic contract without raw cause`).
- Regressão dos 16 desvios: reproduzida após a correção; 14/14 desvios aninhados aplicáveis foram rejeitados (0 aceitos). Os outros 2 desvios originais (`execution: null`, `target: undefined` em registro `completed`) também são rejeitados; `execution: null` é aceito apenas quando `executionStatus === 'rejected'`, porque um pedido rejeitado nunca executou, e essa exceção está coberta por teste.
- Suíte A11Y: `node --test e2e/a11y/tests/*.test.cjs` → 285 testes, 285 pass, 0 fail.
- Sintaxe: `node --check` em `record.cjs` e `record.test.cjs` → OK.

### Limitações conhecidas

- `accessibility` e `provenance` continuam como envelope (conteúdo interno variável por desenho, limitado em profundidade/tamanho), não schema fechado de chaves.
- `e2e/a11y/perf/*` possui cópia própria de `record.cjs` com `assertRecordShape` própria; não foi alterada (fora do escopo).
- Revisão independente e aceite humano da B6 permanecem pendentes; nenhum `PASS` final é declarado.
- SHA final e CI: commit `5a92fd45a9190ed0c7553d4c05a0fc98bf6a572a` na branch `feat/code-accessibility`; workflow C.O.D.E. A11Y run `49061384002` concluído com `success` no SHA exato (jobs "Contrato A11Y (Node, sem browser)" e "Runtime A11Y (axe + Chromium)" ambos `success`).

## 10. Correções residuais da revisão independente (13/12/2026)

Uma revisão independente da implementação (§9) apontou seis achados técnicos e uma ressalva C10. Cada achado foi confirmado no código antes da correção.

| # | Achado | Verificação | Correção em `core/record.cjs` |
|---|---|---|---|
| 01 | `Number.isInteger` não garante inteiro seguro | `checkExecution`/`checkViewport` usavam `Number.isInteger` | `Number.isSafeInteger` para `execution.runAttempt`, `viewport.width` e `viewport.height` |
| 02 | `operationError.omitted` limitava quantidade, não tamanho | `checkOperationError` só exigia string | Cada entrada deve ser string não vazia ≤ `RECORD_LIMITS.maxOmittedEntry` (64) |
| 03 | `target.scope` validado com `checkSanitized` direto | o produtor só projeta scope quando `isObject` | `target.scope` precisa ser objeto simples antes de `checkSanitized` |
| 04 | `target.origin`/`route` só validavam tipo/tamanho | `isNormalizedOrigin`/`isRoutePath` não existiam | `origin` = string idêntica a `new URL(v).origin` com protocolo http/https (ou null); `route` = pathname iniciando `/`, sem `?`/`#`, ≤ `maxRoute` (ou null) |
| 05 | `OPAQUE_REF.test(String(...))` usava coerção | `target.reference` e requestIds passavam por `String(...)` | Sem coerção: `target.reference`, `record.requestId` e `operationError.requestId` exigem string antes do regex |
| 06 | `isObject` aceita `Date`/`Map`/`Set` | `sanitizeValue` os transforma na serialização | `checkSanitized` aceita só objeto simples (protótipo `Object.prototype` ou nulo) |

### Decisão sobre a ressalva C10 (rota A, aprovada pelo proprietário)

`accessibility` e `provenance` permanecem envelopes limitados (`RECORD_LIMITS`), não schemas por capability. A fronteira é explícita e documentada:

- a **forma do produtor** é definida em `adapters/axe-adapter.cjs#toAccessibility` (engine, engineVersion, state, tags, counts, violations, incomplete; nunca `PASS`);
- a **política de classes** é aplicada em `helpers/sanitize.cjs` e `core/classification.cjs` (conteúdo livre é classificado C5 e redigido/sanitizado);
- o **registro** valida o envelope (objeto simples, limites) e não reimplementa o schema da capability.

A rota B (registry de schema por capability) não foi implementada: exigiria autorização própria e novos consumidores por capability, o que está fora do escopo autorizado.

### Teto operacional

O produtor real (`core/request-contract.cjs`, `isPositiveInteger`) não impõe teto a `runAttempt`, `width` ou `height`. O registro usa o limite intrínseco de inteiro seguro do JavaScript e não inventa um teto operacional: **sem teto definido pelo produtor**.

### Testes acrescentados (`tests/record.test.cjs`, 6 testes)

- inteiros seguros (`MAX_SAFE_INTEGER` aceito; `MAX_SAFE_INTEGER + 2` rejeitado em runAttempt e width);
- `omitted` com string vazia/65 caracteres rejeitado;
- `target.scope` `Date`/string rejeitados, objeto simples aceito;
- origin com path, credenciais, query, esquema não http(s) ou texto inválido rejeitado; route sem `/`, com `?` ou `#` rejeitada; `origin: null`/`route: null` aceitos;
- sem coerção em reference/requestId de topo/requestId do erro;
- `accessibility` `Date`/`Map`/`Set` rejeitados; `Object.create(null)` aceito.

### Validação executada

- `node --test e2e/a11y/tests/record.test.cjs` → 22/22 pass.
- `node --test e2e/a11y/tests/*.test.cjs` → **291 testes, 291 pass, 0 fail**.
- `node --check e2e/a11y/core/record.cjs` e `record.test.cjs` → OK.
- SHA e CI: commit `4af6e5cd8c61ffcb50e7de4bbdf2a31db9ff0288`; run `49106107692` `success` no SHA exato.

### Limitações

- Revisão independente e aceite humano continuam pendentes; C05/C10 permanecem `PARCIAL`, sem `PASS` final da B6.
- `e2e/a11y/perf/*` não foi alterado (fora do escopo).
- As datas documentais anteriores (14/12/2026) foram corrigidas para 13/12/2026 nos .md do A11Y, pois a sessão ocorreu em 13/12/2026 (hoje no ambiente).


## Execução corretiva integral (13/12/2026)

Sonda adversarial reproduzível no HEAD de partida encontrou três desalinhamentos produtor×validador, não uma abertura semântica nova:

1. `target.origin` com a forma emitida pela política sanitizada (`https://host/`) era rejeitada pelo validador A11Y, embora o PERF já a aceitasse.
2. Strings truncadas com marcador podiam ter 512 caracteres e objetos podiam ter até 50 chaves, acima dos limites antigos de 500/32.
3. O record PERF descartava `cleanupError`/`cleanupWarning`.

Correções aplicadas apenas em `e2e/`: A11Y aceita a origem normalizada com ou sem `/` final; ambos os validadores usam `maxString: 512` e `maxKeys: 50`; `warnings` são produzidos com teto de 300; PERF projeta `cleanupError` pela allowlist e deriva `warnings` de `cleanupWarning`; a redação textual F01 foi portada para o PERF. Os envelopes de payload continuam deliberadamente abertos e limitados; eles não são tratados como defeito novo. Nenhum PASS contratual é declarado por esta correção.
