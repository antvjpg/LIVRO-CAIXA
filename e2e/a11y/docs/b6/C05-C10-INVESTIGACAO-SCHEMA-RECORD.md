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
