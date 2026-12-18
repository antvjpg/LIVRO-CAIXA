# Integração A11Y × PERF — correção e conformidade (13/12/2026)

> **Uso:** registro das decisões e alterações desta execução integrada A11Y × PERF.
> **Precedência:** o código atual de `e2e/a11y/` prevalece sobre este texto quando divergirem.
> Nenhum `PASS` global é declarado; A11Y não foi aprovado globalmente e o PERF não foi concluído.

## Estado inicial

- Branch: `feat/code-accessibility`; HEAD `460c4ee0b77c1e3eb8b509e4be95d0530e8fecfc` ("docs(a11y): reconcile current counts and statuses across A11Y docs"), confirmado igual a `origin/feat/code-accessibility`.
- Tree limpo, sem arquivos não rastreados; nenhuma alteração de outra sessão a preservar no momento da inspeção.
- CI no SHA: workflow C.O.D.E. A11Y run `49103187660` `success` no `460c4ee0`; runs anteriores `49101924401` e `49106310870` também `success` em seus SHAs.
- Baselines medidos neste HEAD: A11Y 291/291 e PERF 72/72 (antes das correções).
- Referência histórica da revisão PERF anterior: `460c4ee0` (único SHA confirmado; a revisão integrada mais recente veio de leitura remota e NÃO tem SHA atribuído).

## Achados confirmados

| ID | Problema | Arquivo | Causa | Evidência |
|---|---|---|---|---|
| P01 | Suíte PERF não executava na CI; sem script dedicado | `.github/workflows/a11y.yml`, `package.json` | workflow só rodava `e2e/a11y/tests/*.test.cjs` | leitura do workflow; `grep code:perf` vazio |
| P02 | `performanceScope.targets` aceito no contrato e ignorado pelo adapter | `perf/core/request-contract.cjs`, `perf/adapters/cdp-perf-adapter.cjs` | `targets` nunca era lido em `collect` | `grep targets` no adapter sem ocorrência |
| P03 | `target.kind: 'route'` passa na validação e falha só na coleta | `perf/core/request-contract.cjs`, adapter | contrato aceita `reference`; adapter exige `target.url` | `cdp-perf-adapter.cjs`: "target.url é obrigatório" |
| P04 | Thresholds validados sem consumidor | `perf/core/request-contract.cjs` | nenhum módulo avaliava os limites | `grep maxComponentMs` fora do contrato/docs vazio |
| P05 | Docs sugerem lifecycle integrado ao Core | `perf/core/core.cjs`, `perf/docs/*` | `core.cjs` não importa `lifecycle.cjs` | `grep lifecycle core.cjs` vazio |
| P06 | Record PERF sem validação aninhada | `perf/core/record.cjs` | `assertRecordShape` validava só o topo | sonda: `performance: 'texto'`, `provenance: 42` aceitos |
| P07 | `interactionId` ausente virava `0`, fundindo interações | `perf/adapters/cdp-perf-adapter.cjs`, `perf/core/vitals.cjs` | `entry.interactionId || 0` e agrupamento por chave `0` | código l242 e `computeInp` |
| P08 | Chave de animação podia colidir por `tagName` | adapter (page script `install`) | identidade `target.id || tagName` + tempo + nome | dois `DIV` simultâneos com mesmos tempos → 1 registro |
| P09 | Buffers sem teto | adapter (page script) | arrays crescentes sem limite nem truncamento registrado | código `.push(` sem limite |
| P10 | `incomplete` saía com exit code 0 | `perf/tools/perf-run.cjs` | `failed`/`rejected` → 1, resto → 0 | código l113 anterior |
| P11 | Ausência de animação podia ser lida como sucesso de reduced motion | adapter/docs | sem cenário controlado distinguindo executada/reduzida/suprimida/sem animação | docs omitiam a diferença |
| P12 | Docs desatualizados | `perf/docs/*`, `docs/*` | path antigo, lifecycle, thresholds, CI, INP | grep de menções |
| P13 | Sem testes de invariantes comuns A11Y × PERF | `e2e/a11y/tests/` | nenhum arquivo cruzado | `ls` sem cross |

## Correções realizadas

- **P01** `npm run code:perf` (`node --test "e2e/a11y/perf/tests/*.test.cjs"`) e `npm run code:a11y`; workflow C.O.D.E. A11Y ganhou o passo obrigatório "Testes PERF (contrato/Core/record/lifecycle, sem browser)" no job de contrato. Falha PERF agora falha o workflow.
- **P02** `resolveTabList` no adapter: cada alvo é resolvido (`selector` via `querySelector`, `panelId` via `getElementById`) e precisa mapear para um controle `[data-destination]`; alvo inexistente/seletor inválido/aba não mapeável é recusado. Abas interagidas = união ordenada e deduplicada dos alvos; `meta.targetsResolved` e nota registram o escopo. Métricas de página continuam globais (observers não são escopáveis por elemento) e isso é declarado.
- **P03** `target.kind: 'route'` recusado no contrato com `target_route_not_supported` (opção B), mantendo as demais checagens de `reference`; o adapter continua recusando route como defesa em profundidade.
- **P04** `core/thresholds.cjs` (`evaluateThresholds`): registra por threshold `{limit, observed, available, exceeded}` em `performance.meta.thresholds`, com `minFps` como piso e os demais como teto; métrica ausente fica `available: false`. Nunca altera a coleta nem `executionStatus`.
- **P05** apenas documentação corrigida (não integrado): `lifecycle.cjs` é máquina de estados não conectada ao Core atual; integrar mudaria o contrato de resultado e não é necessário para esta correção.
- **P06** `perf/core/record.cjs`: `assertRecordShape` valida estruturas fechadas (`execution`, `target`, `viewport`, `scenario`, `profile`; null só quando `rejected`), envelopes limitados para `performance`/`provenance` (objeto simples, profundidade 6, 50 chaves, 50 itens, string 512), `operationError` com allowlist (`kind, name, code, message, requestId, operation, context, originalCause, secondary, stack, omitted`) e `originalCause` sanitizado; `cleanup` sempre null e `artifacts` sempre `[]`. `toPerfRecord` projeta `operationError` pela mesma allowlist para alinhar produtor e contrato.
- **P07** adapter grava `interactionId: null` quando 0/ausente (nunca identidade artificial); `computeInp` agrupa por id confiável (>0) ou por nome + janela de 500 ms; `summarizeVitals` expõe `inpQuality: exact|approximate|unavailable`.
- **P08** identidade por objeto via `WeakMap` (elementos e animações) no page script; sem ids novos no DOM; elementos do mesmo tipo, animações distintas no mesmo elemento e animações repetidas são registradas separadamente.
- **P09** `BUFFER_LIMITS` no page script com `dropped` por buffer devolvido em `collect`; adapter registra `meta.truncated` e nota. Nada é descartado em silêncio.
- **P10** `tools/exit-codes.cjs`: `completed→0`, `incomplete→2`, `rejected→3`, `failed/desconhecido→1`; runner usa a função.
- **P11** testes controlados distinguem supressão observável (`reducedMotionActive === true` e duração declarada 0) de animação ainda executando (marcada `suppressed: false`, nunca PASS); cenário sem animação resulta vazio com nota.
- **P12** docs PERF (`architecture.md`, `alpha-01.md`, `cdp-adapter.md`) e contagens A11Y atualizadas; histórico preservado.
- **P13** `e2e/a11y/tests/cross-conformance.test.cjs` verifica invariantes comuns sem fundir contratos: identidade `req_` do requestId, `contractVersion` igual e `schemaVersion` deliberadamente distinta, manifesto `{action, field, reason}`, `cleanup` null, `artifacts` `[]`, ausência de PASS, rejeição de campo extra/status PASS com os mesmos códigos, sanitização de canários, formato de `OPAQUE_REF` e shape estável do erro.

## Código preservado

- Arquitetura Caller → Core → Capability, separação `e2e/a11y/` × `e2e/a11y/perf/`, `accessibilityScope` × `performanceScope`.
- Reutilização da infraestrutura `e2e/cdp/` (`cdp-protocol.cjs`, `app-readiness.cjs`, `browser-launch.cjs`, `static-server.cjs`); nenhum CDP duplicado.
- Duplicação intencional de `shared.cjs`/`errors.cjs`/`lifecycle.cjs` entre A11Y e PERF mantida (contratos ainda evoluem).
- `metrics.cjs` continua puramente descritivo (a avaliação de thresholds ficou em `thresholds.cjs`).
- Adaptadores fake e CDP, gate de publicação e record canônico existentes.

## Arquivos criados

| Arquivo | Motivo |
|---|---|
| `e2e/a11y/perf/core/thresholds.cjs` | avaliação descritiva de thresholds separada das agregações puras |
| `e2e/a11y/perf/tools/exit-codes.cjs` | mapeamento testável de status → exit code, fora do runner que exige navegador |
| `e2e/a11y/perf/tests/page-scripts.test.cjs` | executa os page scripts em sandbox `vm` (P07/P08/P09) sem navegador |
| `e2e/a11y/perf/tests/thresholds.test.cjs` | casos puros de teto/piso/indisponível |
| `e2e/a11y/perf/tests/exit-codes.test.cjs` | todos os estados do contrato |
| `e2e/a11y/tests/cross-conformance.test.cjs` | invariantes comuns A11Y × PERF (P13) |
| `e2e/a11y/docs/INTEGRACAO-A11Y-PERF-2026-12-13.md` | este registro |

Nenhum arquivo removido. `e2e/a11y/perf/*` permanece no lugar; nenhuma pasta movida.

## Testes

```
find e2e/a11y -name '*.cjs' | xargs node --check   → OK
node --test e2e/a11y/tests/*.test.cjs              → 294 testes, 294 pass, 0 fail
node --test e2e/a11y/perf/tests/*.test.cjs         → 97 testes, 97 pass, 0 fail
```

Baselines anteriores: A11Y 291/291, PERF 72/72. Novos testes: A11Y +3 (cross-conformance), PERF +25 (4 page scripts, 7 adapter, 3 record, 4 thresholds, 3 exit codes, 1 vitals agrupamento + 3 asserções no teste INP existente).

Não executados: testes que exigem serviços externos (Firebase/worker) e a suíte completa do C.O.D.E. E2E fora do A11Y; fora do escopo desta correção.

## Runtime PERF

Ambiente: Termux/Android, Chromium do sistema **158.0.8127.107**, Playwright do repositório com `launchOptions(resolveChromiumExecutable())`.

```
node e2e/a11y/perf/tools/perf-run.cjs --dims paint
node e2e/a11y/perf/tools/perf-run.cjs --reduced-motion reduce
```

- Resultado: `executionStatus: completed`, `operationError: null`, exit code 0.
- Artefatos em `e2e/.artifacts/performance/` (fora do git): `perf-2026-12-13T12-44-19-615Z.json` e `perf-2026-12-13T12-45-11-903Z.json`.
- Execução com reduced motion: `meta.reducedMotionForced: reduce`, `meta.reducedMotionActive: true`, 32 registros de animação, `suppressedCount: 0` (nenhuma animação declarada com duração 0), `inpQuality: unavailable` (`interactionCount: 0`), `meta.truncated` ausente.
- Limitações observadas: nenhum clique real via `Input` (10 trocas programáticas), INP indisponível sem eventos de interação confiáveis, nenhuma supressão de animação observada ponta a ponta, viewport headless padrão.
- Limpeza: nenhum processo chromium remanescente após as execuções (`pgrep -fl chromium` só encontrou o próprio comando).

## CI

- Workflow: C.O.D.E. A11Y (`.github/workflows/a11y.yml`), push na `feat/code-accessibility`.
- SHA exato: `0cd4ca48ef96808ef8d84ac026e0da3bde26e05b`; run `49111359654`; conclusão **success**.
- Jobs: "Contrato A11Y (Node, sem browser)" e "Runtime A11Y (axe + Chromium)" ambos `success`; o passo "Testes PERF (contrato/Core/record/lifecycle, sem browser)" executou e passou no SHA exato.
- Cobertura efetiva do job de contrato: sintaxe de todos os `.cjs` de `e2e/a11y/`, suíte A11Y, suíte PERF e helpers/relatórios. O runtime PERF (CDP) não roda na CI; apenas o runtime A11Y.

## Notion

- Página PERF `433cf6c0-c0bd-81c6-84e5-d74efcd2a2a4`: seção desta integração inserida ao final (achados, correções, testes, SHA, CI, runtime, limitações, pendências).
- Índice C.O.D.E. `42ccf6c0-c0bd-81a1-beb0-e8eb000eec2e`: ponteiro para o registro integrado, sem apagar histórico.
- Nenhum status alterado para concluído ou PASS.

## Pendências

- Técnicas: `core/lifecycle.cjs` segue não conectado ao Core; registry de schema por capability (rota B do C10 PERF) não implementado; `accessibility`/`performance`/`provenance` permanecem envelopes limitados; PERF preserva `originalCause` sanitizado enquanto o A11Y o omite (diferença deliberada dos contratos, sem decisão de convergência).
- Operacionais: runtime PERF em CI separado do job de contrato (hoje só a suíte PERF roda na CI); Chromium headless não gera cliques reais no cenário local.
- Contratuais: policy de performance no vocabulário compartilhado; decisão sobre schema por capability.
- Documentação: página Notion PERF e índice C.O.D.E. a atualizar; índice A11Y já contém a seção C05/C10.
- Decisões humanas: aceite dos contratos PERF/A11Y, Q12 (5 aprovações), revisão independente final.

## Parecer

- **A11Y:** VALIDADO COM RESSALVAS (conformidade cruzada adicionada; nenhuma reabertura de B6/C14/C15/C16).
- **PERF:** PARCIAL (contrato, adapter, testes e CI fortalecidos; lifecycle não integrado, sem runtime em CI, sem policy própria).
- **Integração A11Y × PERF:** PARCIAL / PENDENTE DE ACEITE HUMANO (invariantes comuns testadas com baixo acoplamento; sem fusão de contratos).


## Validação estrutural P05 (13/12/2026)

O hardening anterior do lifecycle PERF foi complementado com validação estrutural centralizada: `history` precisa ser cadeia coerente a partir de `received`, terminar no estado atual, conter somente transições permitidas e entradas completas; `cancellation` precisa ser `null` ou metadados booleanos coerentes. Entradas malformadas, getters hostis e propriedades herdadas produzem `LifecycleError(invalid_lifecycle)` em vez de erros nativos. A integração ao Core permanece pendente de decisão humana; nenhum contrato público do Core foi alterado.


Complemento estrito P05 (13/12/2026): a validação do lifecycle PERF passou a exigir allowlists exatas de `state/history/cancellation`, entradas de histórico e `cancellation`; protótipos permitidos são `Object.prototype` ou `null` (arrays usam `Array.prototype`); accessors são rejeitados por descritor sem invocação; traps reflexivos viram `invalid_lifecycle`; o validador devolve snapshot congelado para imunidade a mutações posteriores. Proxy transparente com shape exato permanece aceito (limitação documentada). Integração ao Core continua dependente de decisão humana.


## Correções adicionais — hardening e CI dual-provider (15/12/2026)

- A11Y artifact store: `engineVersion` passa por allowlist de token; valores fora do formato são redigidos. Reutilização de `runId` é recusada (`run_dir_exists`) para impedir sobrescrita de evidência.
- Verificador de artifacts: links simbólicos e entradas de tipo não regular são recusados na árvore de cada execução e no diretório base.
- CLI A11Y: flags `--url`, `--tags`, `--json-out` e `--md-out` recusam valores ausentes, flags consumidas como valores e listas de tags vazias.
- PERF lifecycle: o snapshot externo de `assertLifecycle` também é congelado.
- GitHub Actions e GitLab CI passam a executar o runtime A11Y automaticamente quando os arquivos do contrato mudam e adicionam runtime PERF CDP em Chromium (coleta normal e reduced-motion). A verificação da allowlist A11Y no GitLab deixa de ser ignorável.
- Nenhum lifecycle foi integrado ao Core PERF: a decisão humana de manter o módulo isolado permanece preservada. Nenhum PASS global é declarado.


## Retificação de execução integrada — GitLab pipeline #58 (16/12/2026)

- Branch `feat/code-accessibility`; SHA `35c82105581b45167818873f70bfa9116fa4a5bf`.
- Pipeline #58 (`3207571284`) **SUCCESS**; jobs `a11y-contract`, `a11y-runtime`, `a11y-authenticated-runtime`, `perf-runtime` e `worker-tests` todos SUCCESS.
- Contratos no job `a11y-contract`: A11Y **327/327**, PERF **124/124**, helpers/relatórios **95/95**, sintaxe OK.
- Runtime A11Y público: `executionStatus: completed`, `accessibilityState: unknown`, 0 violações, 1 `incomplete`, sem `operationError`. O estado `unknown` e o item incompleto são preservados; não declarar aprovação.
- Runtime A11Y autenticado: 9 abas axe + três testes de teclado/foco/reduced-motion + CAN-02; **6 passed** incluindo setup. F-01 retorno de foco permanece não corrigido, pois o spec registra, mas não asserta, o retorno.
- Runtime PERF normal: `completed`; boot.response 9,7 ms, DOMContentLoaded 657,6 ms, load 221,4 ms, appReady 22,1 ms, renderAdvancedDashboard 57,7 ms; 5 frames perdidos (máximo 2 por intervalo); TTFB 9,7 ms, FCP 624 ms, LCP 1.908 ms, CLS 0,693, INP indisponível. O runner registrou 0 cliques reais via CDP Input e 10 trocas de aba programáticas.
- Runtime PERF reduced-motion: `completed`, emulação `reduce` registrada; 5 frames perdidos; também sem cliques reais via Input (10 trocas programáticas).
- Os resultados PERF são medições descritivas, não PASS. CLS 0,693 requer investigação de layout shift; INP permanece indisponível nesta campanha por falta de interação real confiável. Não inventar thresholds ou limites de aprovação.

### Parecer integrado vigente

**Integração técnica A11Y × PERF: EXECUTADA EM CI, COM RESSALVAS.** Contratos separados, invariantes cruzadas, jobs de runtime e artifacts estão conectados no GitLab. O lifecycle PERF permanece isolado do Core por decisão humana anterior; não é defeito a corrigir nesta rodada. A integração não declara qualidade de performance, conformidade WCAG global nem PASS contratual. Revisão independente e aceite humano continuam necessários.

Fontes: [pipeline #58](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/pipelines/3207571284), [job PERF](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/jobs/19036734530), [job A11Y público](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/jobs/19036734528), [job A11Y autenticado](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/jobs/19036734529).


## Retificação — runtime autenticado sob Caller/Core/Adapter (16/12/2026)

- Commit de código: `61155e8a4e953692b396914d79d2c4b546a81972`; GitLab pipeline #60 (`3207599760`) SUCCESS.
- `e2e/livro-caixa/smoke/a11y-runtime.spec.js` deixou de invocar `window.axe.run(document)` diretamente. Agora monta request autenticado, chama `runAlpha02`, injeta `createAxeAdapter({ page })` com Page emprestada e valida `toRuntimeRecord` (schema B5) por aba.
- Runtime autenticado: 9 abas + 3 testes teclado/foco/reduced-motion + CAN-02; 5 passed, 0 falhas.
- Runtime público: completed, 0 violações, 1 incomplete, accessibility unknown, sem operationError.
- O job PERF do pipeline #58 continua sendo a evidência runtime mais recente no SHA `35c82105`; será reexecutado no próximo SHA documental para alinhar a evidência PERF ao candidato final.

A integração técnica A11Y × PERF já passou no pipeline #58; o pipeline de alinhamento final ainda precisa executar `perf-runtime` no mesmo SHA do fechamento documental. Nenhum PASS global é declarado.


## Fechamento técnico da integração A11Y × PERF — pipeline #61 (16/12/2026)

- SHA único de código/documentação: `ad1b3c6fc67c8997be20edda5010316157c60580`.
- Pipeline #61 (`3207617729`) **SUCCESS**; `a11y-contract`, `a11y-runtime`, `a11y-authenticated-runtime` e `perf-runtime` SUCCESS.
- Contratos no mesmo SHA: A11Y **327/327**, PERF **124/124**, helpers/relatórios **95/95**, sintaxe OK.
- A11Y autenticado: 9 abas sob Caller → Core → Adapter; registro B5 validado; teclado/foco/reduced-motion e CAN-02; **6 passed** incluindo setup.
- A11Y público: completed, 0 violações, 1 incomplete, accessibility unknown, operationError null.
- PERF normal: completed; boot.response 12,2 ms, DOMContentLoaded 662,6 ms, load 220,1 ms, appReady 14 ms, renderAdvancedDashboard 52,9 ms; 3 frames perdidos (máximo 1 por intervalo); TTFB 12,2 ms, FCP 644 ms, LCP 1.860 ms, CLS 0,693, INP indisponível. 0 cliques reais via Input; 10 trocas de aba programáticas.
- PERF reduced-motion: completed, emulação `reduce`; 1 frame perdido; 0 cliques reais via Input e 10 trocas programáticas.

**Parecer:** integração técnica A11Y × PERF **CONCLUÍDA EM CI NO MESMO SHA, COM RESSALVAS**. Contratos separados, invariantes cruzadas e runtimes automatizados executados. Métricas PERF são descritivas: CLS 0,693 e INP indisponível continuam achados/limitações, não aprovação. `perf/core/lifecycle.cjs` permanece isolado do Core conforme decisão humana anterior. Não há PASS global nem aprovação de qualidade/performance ou conformidade WCAG.

Fonte: [pipeline #61](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/pipelines/3207617729), [job PERF](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/jobs/19037099188), [job A11Y autenticado](https://gitlab.com/antvjpg/LIVRO-CAIXA/-/jobs/19037099187).
