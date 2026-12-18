# C.O.D.E. PERF — arquitetura

> **Estado:** documento vivo do módulo `e2e/a11y/perf/` (Alpha-01).
> **Uso:** explicar camadas, fluxo, arquivos e invariantes do contrato PERF.
> **Precedência:** o código atual de `e2e/a11y/perf/` e a página Notion C.O.D.E. PERF prevalecem sobre este texto quando divergirem.

Módulo de contrato de performance do C.O.D.E., localizado em `e2e/a11y/perf/`.
Mesmo padrão arquitetural do A11Y (`e2e/a11y/`): **Caller → Core → Capability**.

## Objetivo

Produzir evidência numérica e auditável de tempo de render/update de
componentes, duração e estabilidade de animações, long tasks e conformidade com
`prefers-reduced-motion` — sem alterar código de produção, sem inventar PASS e
sem converter erro em sucesso.

## Camadas

```
e2e/livro-caixa/   oráculos e suítes
e2e/cdp/           infraestrutura CDP (sessão, medição, screencast)
e2e/a11y/          contrato formal de acessibilidade
e2e/a11y/perf/          contrato formal de performance  ← este módulo
```

O adapter CDP real (`adapters/cdp-perf-adapter.cjs`) reutiliza `e2e/cdp/` para
sessão, `evaluate`, navegação e prontidão do app; detalhes em
`docs/cdp-adapter.md`.

## Fluxo

```
request ──▶ Caller (runPerfAlpha01)
                │
                ▼
            Core (runCore)
            ├─ validateRequest        (request-contract.cjs)
            ├─ capability.collect(request)
            │      │
            │      ▼
            │   Capability (fake | cdp)
            │
            └─ resultado { executionStatus, performance, provenance, operationError }

lifecycle.cjs
└─ módulo isolado, com testes próprios
   └─ não importado pelo Core (decisão de 13/12/2026)
```

O Core **não interpreta métricas**: não classifica rápido/lento, não deriva
PASS e não preenche `performance`.

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `caller.cjs` | `runPerfAlpha01(request, capability)` delega ao Core sem conversão |
| `core/core.cjs` | valida, orquestra, preserva evidência parcial e erros |
| `core/request-contract.cjs` | validação do request (allowlist de campos, capability `fake`/`cdp`, `performanceScope`) |
| `core/versions.cjs` | `contractVersion` 1.0.0, `schemaVersion` `perf-result/1.0`, classificação de mudanças |
| `core/errors.cjs` | schema de erro sanitizado (allowlist de campos, causalidade preservada) |
| `core/shared.cjs` | primitivas + pseudonimização de `requestId` (HMAC-SHA256, salt por processo) |
| `core/lifecycle.cjs` | estados/transições explícitos com validação estrutural estrita e centralizada (`assertLifecycle`: allowlists exatas sem símbolos/extras, protótipos `Object.prototype`/nulo, descritores de dados sem invocar accessors, cadeia coerente de `history` e metadados de `cancellation`; Proxy transparente com shape exato é aceito pelo shape observável); **não conectado ao Core atual** (`core.cjs` não a utiliza); cancelamento `NOT VERIFIED` |
| `core/record.cjs` | record canônico minimizado (`toPerfRecord`) e exportação fail-closed; desde 13/12/2026 valida semanticamente os campos conhecidos do produtor (`targetsResolved`, `truncated`, thresholds com allowlist e invariantes) mantendo o envelope aberto a adapters |
| `core/publication-gate.cjs` | gate mínimo: sanitização + identidade do artefato + reviewer/owner |
| `core/metrics.cjs` | agregações puras (percentil, resumo de durações, frames, heap, ranking) |
| `core/vitals.cjs` | TTFB/FCP/LCP/CLS/INP locais no estilo Speed Insights, sem envio; `computeInp` só exato, `computeInpEstimate` separada |
| `adapters/fake-adapter.cjs` | capability de teste sem navegador |
| `adapters/cdp-perf-adapter.cjs` | capability `cdp`: instrumenta em memória, mede e restaura |
| `tools/perf-run.cjs` | runner local: servidor estático + Chromium + CDPSession + artefato |
| `tests/` | testes de contrato com `node --test` (sem browser) |
| `docs/` | esta documentação e o registro do Alpha-01 |

## Shape de `performance`

Definido no contrato C.O.D.E. PERF (página Notion). Dimensões do Alpha-01:

- `component` — `measures[]` (`name`, `startTime`, `duration`, `detail`), `longTasks[]`, `summary`
- `animation` — `records[]` com `reducedMotionActive` e `suppressed` obrigatórios, `frameSamples`, jank
- `paint` — `firstPaint`, `firstContentfulPaint`, `largestContentfulPaint`, `entries` e `vitals` (extensão aditiva: TTFB, FCP, LCP, CLS, INP)
- `memory` — campo opcional (extensão aditiva, `optional_field` → `additive`): amostras de heap antes/depois de trocas de aba
- `meta` — `collectedAt`, `capabilityId`, `scopeRequested`, `scopeCollected`, `notes`

Regras: dimensão não pedida → omitida; pedida sem observação → vazia + nota;
erro no meio → evidência parcial + `operationError` → `incomplete`.
`thresholds` são validados no request e avaliados descritivamente pelo adapter
(`core/thresholds.cjs` → `performance.meta.thresholds` com `limit`, `observed`,
`available`, `exceeded`); nunca pelo Core, nunca alteram `executionStatus` e
nunca viram PASS/FAIL.

## Fronteira do record: Alternativa A × B (13/12/2026)

Avaliação registrada ao fechar P06:

- **A — schema discriminado por capability** (fechar `performance`/`provenance`
  por capability): rejeitada nesta etapa. Exigiria um registry de shapes por
  capability (`cdp`, `fake`, futuras), o que é mudança arquitetural não
  autorizada; adapters legítimos (fake com `{source, collectedAt}`) passariam a
  ser recusados; e o contrato PERF ainda evolui (Alpha-01).
- **B — envelope com fronteira explícita** (vigente desde `dc17f9c4`): o
  registro valida o envelope (`RECORD_LIMITS`) e tipa os campos conhecidos do
  produtor (`targetsResolved`, `truncated`, thresholds com allowlist e
  invariantes, `meta.collectedAt`), mantendo o envelope aberto a chaves
  próprias de adapters. É o contrato atual, testado em `tests/record.test.cjs`.

A é o caminho futuro quando houver registry por capability autorizado; B é o
que existe hoje. Nenhum PASS é derivado dessa escolha.

## Isolamento em relação ao A11Y

`shared.cjs`, `errors.cjs` e `lifecycle.cjs` têm formas semelhantes às do
módulo A11Y. A duplicação é intencional nesta etapa: `e2e/a11y/` contém
trabalho local em andamento e o contrato PERF precisa evoluir sem risco de
regressão cruzada. Extrair um núcleo comum só deve ocorrer depois de os dois
contratos estabilizarem e com validação das duas suítes.

## Invariantes

- `executionStatus` ∈ `completed | incomplete | failed | rejected`; nunca `PASS`.
- `completed` não significa aprovação de performance.
- `requestId` nunca aparece cru em resultado, erro ou record.
- Validação ou capability inválida nunca chegam a `collect`.
- Nenhuma mudança em `js/`, `style/`, `index.html` ou no worker de produção.
- Testes verdes não autorizam publicação; o gate é fail-closed.

## Como validar

```bash
falhas=0
for f in $(find e2e/a11y/perf -name '*.cjs'); do node --check "$f" || falhas=$((falhas + 1)); done
[ "$falhas" -eq 0 ] && echo "sintaxe OK" || { echo "$falhas arquivo(s) com falha"; exit 1; }
node --test e2e/a11y/perf/tests/
node e2e/a11y/perf/tools/perf-run.cjs   # execução real no Chromium do Termux (grava artefato)
```


## Retificação vigente — posicionamento e estado (15/12/2026)

PERF é um **subdomínio da extensão C.O.D.E. A11Y**, mantido em `e2e/a11y/perf/`. A pasta própria separa módulos, Core, adapters, testes e documentação; não cria uma oitava fase B nem um contrato externo à extensão A11Y.

- Referência GitLab: `antvjpg/LIVRO-CAIXA`, branch `feat/code-accessibility`, HEAD consultado `a0527f3f2b8fcf4715217be0f9802f670b4b8cc1`.
- Pipeline #34 (`3204586125`) executou `a11y-contract` e `worker-tests`; não executou `a11y-runtime` nem `code-e2e`. Não atribuir a esse pipeline validação de runtime PERF ou cobertura integral da extensão.
- `core/lifecycle.cjs` do PERF continua uma máquina de estados com testes isolados; **não é importada pelo Core PERF atual**. A integração permanece pendente e não deve ser descrita como concluída.
- Estado PERF: **PARCIAL / EM REVISÃO**, sem PASS global. Testes unitários, quando executados, não substituem runtime CDP nem aprovação de performance do app.
- A extensão A11Y permanece sem PASS global; B6 EM REVISÃO e B7 PARCIAL/ABERTA.


## Retificação integrada A11Y × PERF — evidência GitLab (16/12/2026)

- Pipeline #58 (`3207571284`), SHA `35c82105581b45167818873f70bfa9116fa4a5bf`: `perf-runtime` SUCCESS, coleta normal e `prefers-reduced-motion: reduce` concluídas.
- A11Y e PERF mantêm contratos separados; invariantes comuns são verificadas pela suíte de conformidade cruzada A11Y. O runtime PERF é job CDP/Chromium independente, não é confundido com a suíte Node de contrato.
- Medições desta execução são descritivas: CLS 0,693; INP indisponível sem interação real confiável; 5 frames perdidos em cada execução. Não há threshold aprovado que transforme esses valores em PASS/FAIL.
- A integração de código A11Y foi refinada no SHA `61155e8a` para que a varredura autenticada também use Caller/Core/Adapter; o próximo pipeline de alinhamento deve reexecutar PERF nesse SHA final.
- `core/lifecycle.cjs` permanece isolado do Core PERF, conforme decisão humana anterior. Não integrar sem nova decisão.


## Evidência runtime no SHA alinhado — pipeline #61 (16/12/2026)

- SHA: `ad1b3c6fc67c8997be20edda5010316157c60580`; pipeline #61 (`3207617729`) SUCCESS.
- Job `perf-runtime` (`19037099188`) executou coleta normal e `prefers-reduced-motion: reduce` no mesmo SHA dos jobs A11Y público/autenticado.
- Normal: completed; TTFB 12,2 ms, FCP 644 ms, LCP 1.860 ms, CLS 0,693, INP indisponível; 3 frames perdidos (máximo 1 por intervalo). Interações: 0 cliques reais via CDP Input, 10 trocas programáticas.
- Reduced-motion: completed, preferência `reduce` emulada; 1 frame perdido; 0 cliques reais e 10 trocas programáticas.
- Os valores não são PASS nem julgamento de qualidade. CLS 0,693 e ausência de INP real continuam limitações/achados a tratar em avaliação de performance.
- O lifecycle PERF continua isolado do Core por decisão humana anterior.
