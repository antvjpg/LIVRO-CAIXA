# B4-D — revisão integrada (parcial, não conclusiva)

## 0. Identificação e estado

- **Frente:** B4-D — revisão integrada da B4 contra B2/B3, com parecer provisório e submissão a revisão independente.
- **Base Git:** `feat/code-accessibility`, `7314375f7aefc502dab34880560d6cb142d1f9f8`.
- **Nota (05/12/2026):** este documento contém snapshots históricos de seções diferentes. Valores `19/19`, a base acima, “sem diff rastreado” e “três entradas não rastreadas” referem-se à data de cada seção; o estado atual está em “Atualização 05/12/2026 (estado B4-C)”; a §15 também é um snapshot histórico.
- **Estado:** `PARCIAL` / `EM ANDAMENTO`. Este documento é um parecer provisório; não é revisão independente concluída, não é aceite humano e não declara a B4 concluída.
- **Regra de resultado:** nenhum estado abaixo é convertido em `PASS`. `completed`, `pass` do Node test, `CONFIRMADO ESTATICAMENTE`, `PARCIAL`, `BLOCKED`, `unknown` e `not-applicable` permanecem como são.

## 1. Escopo, exclusões e autorização

Escopo autorizado nesta execução: continuar B4-B/B4-C/B4-D em paralelo, documentar em pt-BR no repositório, validar sintaxe/testes/diff e submeter a revisão independente.

Exclusões mantidas:

- sem implementação de produto, sem Alpha-03, sem runner, browser manager, lock, cleanup ou lifecycle duplicado;
- sem instalação de dependências, sem alteração de `package.json`/lockfile/config/workflow;
- sem Playwright, axe-core real, CDP/C4, Firebase/Firestore/Auth, QA, CI, produção;
- sem merge, deploy, `git push`, commit, reset, checkout destrutivo ou alteração de `main`/`feat/app-layout-redesign`;
- sem apagar ou reescrever histórico, sem preencher lacunas com dados fictícios.

## 2. Fontes e método

Fontes usadas nesta revisão:

- código e testes de `e2e/a11y`: `core/core.cjs`, `caller.cjs`, `adapters/fake-adapter.cjs`, `tests/core.test.cjs`, `tests/caller.test.cjs`;
- documentos locais `e2e/a11y/docs/README.md`, `architecture.md`, `alpha-02.md`, `traceability.md`, `b4b/*`, `b4c/proveniencia.md`;
- Notion B4 `https://app.notion.com/p/42ccf6c0c0bd819fb019f8bc4d517473`, buscado nesta execução; a saída veio truncada e foi salva em `/data/data/com.termux/files/home/.local/share/opencode/tool-output/tool_2466afe0d001sOCvNv55G0GpQM`, sendo inspecionada por extração textual, não integralmente;
- B1/B2/B3 e Alpha: estados contratuais registrados em sessões anteriores; não relidos integralmente nesta execução. Quando não há verificação nova, o estado é marcado como histórico/`NÃO VERIFICADO` nesta execução.

Método: confrontar contrato documentado, código, testes, artefatos e estado do Git; separar **fato observado**, **interpretação**, **hipótese** e **item não verificado**; registrar conflitos sem resolvê-los por conveniência.

## 3. Fatos verificados nesta execução

| Fato | Evidência | Estado |
|---|---|---|
| Branch e commit base | `git status`, `git log`: `feat/code-accessibility` em `7314375f7aefc502dab34880560d6cb142d1f9f8` | Observado |
| Árvore rastreada sem alterações | `git status --short`: `?? e2e/a11y/docs/b4b/reconciliacao-atual.md`, `?? e2e/a11y/docs/b4c/` e `?? e2e/a11y/docs/b4d/` (este parecer); `git diff --stat` vazio | Observado |
| Whitespace do diff | `git diff --check`, saída vazia, `exit=0` | Observado |
| Módulos `e2e/a11y` | `core/core.cjs`, `caller.cjs`, `adapters/fake-adapter.cjs`, `tests/core.test.cjs`, `tests/caller.test.cjs`, `docs/*` | Observado |
| CommonJS | `e2e/package.json` `type=commonjs`; `package.json` raiz `type=module` | Observado |
| Renomeação | `e2e/accessibility` não existe; `e2e/a11y` existe | Observado |
| Testes Node | `node --test e2e/a11y/tests/*.test.cjs`: 19 testes, 19 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo | Observado; **não é `PASS` contratual** |
| Sintaxe | `npm run code:syntax`: `SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)` | Observado |
| Hash da cópia D01 | `sha256sum`: `39d045600f88a0384db5a43dce1a3a163e752802d93e702b42df2227f560661f` | Observado; hash não prova autenticidade |
| Hash da cópia B4-B | `sha256sum`: `9e6c16c0a2bb835d9af73dc28633fcbfd8bc447ff5a310cfe57a10775c6ced73` | Observado; hash não prova autenticidade |
| Hash da cópia B4-C | `sha256sum`: `9d84c5d31c57a4fad6b314d8fc70d6e06541636f4736a768934cee12581e9e56` | Observado; hash não prova autenticidade |
| Notion B4 | Página contém seções históricas com `B4-C: NÃO INICIADA` e `B4-D: NÃO INICIADA`; há aditivos posteriores; leitura truncada | Divergência com o estado local; atualização pendente |

## 4. Reavaliação das frentes

- **B4-A:** concluída documentalmente, com ressalvas operacionais preservadas. Não reaberta.
- **B4-B:** `EM ANDAMENTO`. O mapa tem avanço substancial, mas pendências materiais impedem a conclusão.
- **B4-C:** `PARCIAL`; `proveniencia.md` é modelo conceitual/provisório, não schema B5. Em 05/12/2026 recebeu decisões P01–P08, índice por entrada, revisão independente (`APROVADO COM RESSALVAS`) e parecer; aguarda aceite.
- **B4-D:** este parecer é provisório; a revisão independente final e o aceite humano continuam pendentes (a §11.1 registra uma revisão documental parcial já executada).
- **B4:** `NÃO CONCLUÍDA`.

## 5. B4-B — pendências materiais preservadas

| Item | Estado atual | Evidência local | O que falta |
|---|---|---|---|
| D01 | `denominadores distintos; reconciliação aritmética plausível` | `B4B-OC-D01-denominators.csv` | listas individuais dos `7` itens `I`, lista por check dos `15` IDs compartilhados, confirmação contra originais |
| D02 | `BLOCKED` / `EM CONFLITO` | `B4B-OC-D02-blocked.md` | `B4B-OC-D02-path-diff.csv` linha a linha; J1/F originais; checkout oficial |
| `after` | `BLOCKED` / `EM CONFLITO` | `B4B-OC-D02-blocked.md`, `reconciliacao-atual.md` | `B4B-OC-after-occurrences.csv`; explicação de `16` ocorrências versus `10` IDs |
| D05 | `BLOCKED` | `B4B-OC-D05-blocked.md` | `B4B-OC-D05-evaluate-set-diff.csv`; explicação individual de `102` versus `107` |
| D06 | build `BLOCKED`; geração direta histórica | `B4B-OC-D06.md` | nova execução reproduzível, se autorizada; `revalidator` ausente no build completo |

Contagens preservadas sem promoção: `R=212`, `C=113`, `E_global=99`, `S=15`, `I=7`, `205+7=212`, `167=107+10+50`, `228`, `102`, `107`, `96`, `44`, `50`, `121`, `8`, `155 CONFIRMADO ESTATICAMENTE`, `38 INFERIDO`, `19 PARCIAL`.

Os artefatos `B4B-OC-D02-path-diff.csv`, `B4B-OC-after-occurrences.csv`, `B4B-OC-D05-evaluate-set-diff.csv` e `B4B-OC-evaluate-set-diff.csv` **NÃO FORAM PRODUZIDOS na época desta seção (histórico)**. D02, after e D05 foram produzidos depois; `B4B-OC-evaluate-set-diff.csv` permanece não produzido. Não há linhas fictícias nem substituição de originais.

## 6. B4-C — proveniência

O modelo da B4-C separa estado de implementação, estado de prova, resultado de acessibilidade, resultado operacional, cleanup e parecer documental. Ele preserva `CONFIRMADO EM RUNTIME`, `CONFIRMADO ESTATICAMENTE`, `RELATADO`, `INFERIDO`, `PARCIAL`, `unknown`, `not-applicable`, `NOT RUN`, `BLOCKED`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause` e `secondary` sem conversão.

Limites confirmados:

- campos como `timestamp`, `author`, `executionId` e `commit` de documentos externos permanecem `unknown` quando não há fonte verificável;
- `B4B-evidence-manifest-EDIT.md=[]` não é evidência;
- o manifesto de evidências não possui hash próprio;
- hash de cópia prova integridade da cópia, não autenticidade, não identidade com Notion e não reprodutibilidade;
- o modelo não é schema persistido nem aprovado; `contractVersion`, `schemaVersion`, representação final, `notApplicable`/`inapplicable` e sanitização continuam na B5/B6.

## 7. Alpha — revisão estática do Core, Caller e fake adapter

| Requisito B2 | Implementação observada | Estado |
|---|---|---|
| request objeto não-array com `requestId` string não vazia | `runCore` valida `isObject` e `requestId.trim()` | Atendido no código |
| capability com `collect` função | `runCore` valida `typeof capability.collect === 'function'` | Atendido no código |
| `await capability.collect(request)` exato | chamada direta, sem cópia do request | Atendido no código |
| resultado com `accessibility` própria ou `operationError` | `hasAccessibility` + verificação de `operationError` | Atendido no código |
| `experimental=true` | `resultBase` | Atendido no código |
| `executionStatus` provisório | `completed`, `incomplete`, `failed`, `rejected` | Atendido; nunca `PASS` |
| `operationError` separado | `normalizeOperationError`, `errorOperationError` | Atendido no código |
| `originalCause` antes de `cause` | precedência explícita | Atendido no código |
| `secondary` normalizado | `secondaryList` | Atendido no código |
| sem cleanup próprio | Core não cria `cleanupError` nem `CLEANUP_WARNING` | Atendido no código |
| sem estado global/runner/lock/auth/browser | sem imports e sem estado de módulo mutável | Atendido no código |

Observações de borda (não convertidas em falha nem em `PASS`):

- `accessibility` própria com valor `undefined` é tratada como evidência parcial no caminho de exceção (`evidence !== null`); é um caso de borda não especificado pelo contrato corrente.
- `operationError.requestId` pode sobrescrever o `requestId` do resultado quando presente no objeto de erro da capability; permanece como `QUESTÃO ABERTA` herdada da B4-C.
  - **Atualização 05/12/2026:** resolvido. `operationError.requestId` é sempre o da execução; o `requestId` da capability é preservado em `context.capabilityRequestId` (provisório, B5), sem sobrescrever chave existente. Testes: 25/25. O achado não é promovido a `PASS`.
- Os 19 testes passam, mas não cobrem axe-core real, Playwright, browser, CDP/C4, Firebase ou runtime integrado.

## 8. Achados integrados

| ID | Dimensão | Achado | Evidência | Estado | Impacto |
|---|---|---|---|---|---|
| `B4D-FIND-01` | B4-B | D02, `after`, D05 e listas D01 incompletos | `B4B-OC-*` locais | `BLOCKED`/`EM CONFLITO` | Impede conclusão da B4-B |
| `B4D-FIND-02` | Fontes | J1/F originais e checkout oficial ausentes | caminhos exatos ausentes; `B4B-OC-RECOVER` sem originais | `BLOCKED` | Impede revalidação empírica |
| `B4D-FIND-03` | D06 | Build completo bloqueado por `revalidator`; geração direta é histórica | `B4B-OC-D06.md` | `BLOCKED` / histórico | Não prova reprodução atual |
| `B4D-FIND-04` | B4-C | Proveniência é modelo conceitual, com campos `unknown` | `proveniencia.md` | `PARCIAL` | Não é schema B5 |
| `B4D-FIND-05` | Notion | Página B4 ainda registra B4-C/B4-D como não iniciadas | Notion B4 vs docs locais | Divergência aberta | Atualização pendente |
| `B4D-FIND-06` | Alpha | Sem axe-core real, Playwright, CDP, `P06`/`P07` | código e docs | `NOT RUN`/`BLOCKED` | Alpha-03 não pronta |
| `B4D-FIND-07` | No-PASS | 19 testes Node passam, mas não são `PASS` contratual | saída do `node --test` | Observado | Não promover |
| `B4D-FIND-08` | Renomeação | `e2e/accessibility` ausente; `e2e/a11y` presente | `ls`, docs | Observado | Histórico preservado |
| `B4D-FIND-09` | Evidência | Manifesto sem hash próprio; `EDIT=[]` não é evidência | `reconciliacao-atual.md` | Risco | Não tratar como prova |
| `B4D-FIND-10` | `duplicate-id` | `enabled=false`/`deprecated` versus execução histórica `runOnly` | B4-C/B4-B | `DIVERGÊNCIA DOCUMENTAL ABERTA` | B5/B7 |
| `B4D-FIND-11` | Estados | `inapplicable` versus `not-applicable` versus `notApplicable` | B3 herdado | `EM CONFLITO` | B5 |
| `B4D-FIND-12` | D01 | Aritmética plausível não é prova empírica | CSV D01 | `PARCIAL` | Listas ausentes |

## 9. Divergências Notion ↔ repositório

- O Notion B4 contém seções históricas que registram B4-C/B4-D como `NÃO INICIADA`; o repositório local já contém `b4c/proveniencia.md` e este parecer. A divergência é esperada até a atualização aditiva do Notion e não é resolvida por este documento.
- Documentos históricos podem citar `e2e/accessibility`; o diretório atual é `e2e/a11y`. A chave de contrato `accessibility` não foi renomeada.
- O Notion Alpha pode estar defasado em relação ao código local; não foi relido nesta execução.

## 10. Validações executadas

| Comando | Resultado observado | Interpretação |
|---|---|---|
| `node --test e2e/a11y/tests/*.test.cjs` | 19 testes, 19 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo | Testes Node locais passam; **não é `PASS` contratual** |
| `npm run code:syntax` | `SINTAXE: OK (0 bloco(s) inline de index.html + 31 arquivo(s) .js)` | Sintaxe válida |
| `git diff --check` | vazio, `exit=0` | Sem erro de whitespace |
| `git status --short` | três entradas não rastreadas: `b4b/reconciliacao-atual.md`, `b4c/` e `b4d/` (este parecer) | Sem alteração rastreada |

Não executados nesta revisão: build completo, suíte Playwright, axe-core real, runtime C4/CDP, CI, Firebase/Firestore/Auth, deploy.

## 11. Parecer provisório

**B4-D:** `PARCIAL` / `NÃO CONCLUSIVO`. Uma revisão independente documental por agente separado, em modo read-only, foi executada em `05/12/2026`; o registro está na seção 11.1. Ela não é aceite humano nem aprovação contratual.

**B4:** `NÃO CONCLUÍDA`.

**B4-B:** `EM ANDAMENTO`, com pendências materiais de D01/D02/`after`/D05/D06 e proveniência por linha.

**B4-C:** `PARCIAL`, modelo conceitual provisório, sem schema aprovado.

**Alpha:** o Core/Caller/fake adapter estão implementados e testados unitariamente; não há integração real com axe-core/Playwright e `Alpha-03` permanece `NOT RUN`.

O parecer é favorável apenas à continuidade documental controlada. A conclusão da B4 exige: reconciliação das pendências materiais ou registro explícito de bloqueio aceito; revisão independente; aceite humano; e coerência Notion ↔ repositório. Nada disso autoriza B5/B6/B7, merge ou deploy.

## 11.1. Revisão independente documental

- Executada em `05/12/2026` por agente separado, em modo somente leitura, com contexto próprio, sem permissão de escrita.
- Escopo verificado: estado Git (branch/HEAD/não rastreados), existência dos arquivos citados, `type=commonjs` em `e2e/package.json` e `type=module` na raiz, ausência de `e2e/accessibility`, hashes SHA-256 das três cópias citadas, contagens dos testes Node, saída do syntax-check e invariante no-PASS.
- Resultado: `CONFIRMADO` para os itens verificáveis; nenhuma divergência factual; nenhum estado no-PASS promovido a `PASS`; nenhuma afirmação de runtime axe-core/Playwright, conclusão da B4, Alpha-03 concluída ou aceite humano.
- Único achado: inconsistência interna sobre a lista de arquivos não rastreados no momento da redação; corrigida neste documento.
- Limite: é uma revisão documental por agente separado, **não é `PASS` contratual**, não é auditoria humana independente e não substitui o aceite humano.

## 12. Decisão humana pendente

- Aceitar ou rejeitar as pendências `BLOCKED`/`EM CONFLITO` como estado documental da B4-B.
- Definir se a B4-C pode permanecer conceitual até a B5 ou se precisa de schema provisório versionado.
- Autorizar ou recusar qualquer tentativa futura de recuperar J1/F/checkout oficial.
- Autorizar ou recusar a atualização aditiva do Notion e a publicação deste parecer.
- Decidir sobre `duplicate-id`, `inapplicable`/`not-applicable`/`notApplicable` e `operationError.requestId` na B5/B7.

## 13. Limitações e declaração no-PASS

Não houve runtime axe-core/Playwright/CDP/C4, Firebase, CI, produção, merge ou deploy. A leitura do Notion foi truncada. B1/B2/B3 não foram relidos integralmente nesta execução. O hash das cópias não prova autenticidade.

`not-applicable`, `unknown`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `PASS no efeito colateral` e `PASS` não são conversões. `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS` permanecem proibidos.

## 15. Atualização da reconciliação (05/12/2026)

- Checkout confirmado: `feat/code-accessibility`, `7314375f7aefc502dab34880560d6cb142d1f9f8`; sem diff rastreado; não rastreados os três documentos B4 (`b4b/`, `b4c/`, `b4d/`).
- Fontes: J1, F, `/B4B-OC`, checkout oficial e tarball ausentes nos caminhos exatos e no histórico Git consultado. `B4B-OC-RECOVER/B4B-metadata-function-map` presente; hash confere com o manifesto; `167 = 107 + 10 + 50`.
- Achados: `B4D-FIND-01` segue aberto; `B4D-FIND-02` confirmado; `B4D-FIND-03` a `B4D-FIND-06` sem mudança; `B4D-FIND-07`, `B4D-FIND-09` e `B4D-FIND-10` revalidados por inspeção/testes; `B4D-FIND-11` e `B4D-FIND-12` seguem `EM CONFLITO`/`PARCIAL`.
- Alpha: matriz `A02-01` a `A02-14` conferida por inspeção contra código e testes; nenhum requisito órfão identificado nesta execução. `node --check` em 5 `.cjs` OK; `19/19` testes Node. `P06`, `P07` e runtime seguem `NOT RUN`/`BLOCKED`.
- B4-D permanece `PARCIAL`; esta atualização não é novo parecer independente nem aceite humano. B4 **NÃO CONCLUÍDA**; nenhuma conversão no-PASS.

## 16. Reavaliação dos 12 achados (05/12/2026)

A lista `D01..D12` do pedido de auditoria é mapeada abaixo para os IDs locais `B4D-FIND-*`; nenhum ID local foi renomeado. A correspondência **não é bijetiva**: `D01` e `D12` são duas dimensões do mesmo achado local `B4D-FIND-12` (denominadores e limites aritméticos), documentadas com critérios de encerramento independentes; `B4D-FIND-02` (fontes) não tem correspondente primário na lista `D01..D12`.

| ID pedido | ID local | Achado | Estado anterior | Evidência atual | Estado atual | Dependência | Critério de encerramento | Parecer |
|---|---|---|---|---|---|---|---|---|
| D01 | `B4D-FIND-12` | Denominadores (dimensão A) | `PARCIAL` | `B4B-OC-D01-denominators.csv`; mapa `167=107+10+50` | `PARCIALMENTE RESOLVIDO` | B4-B | listas individuais dos 7 `I` e dos 15 compartilhados + prova sobre originais | não encerra |
| D02 | `B4D-FIND-01` | Caminhos | `BLOCKED`/`EM CONFLITO` | `B4B-OC-D02-blocked.md`; J1/F/checkout ausentes | `BLOQUEADO` | B4-B | diff por linha com fontes originais | não encerra |
| D03 | `B4D-FIND-03` | Build/geração | `BLOCKED` | `ERR_MODULE_NOT_FOUND: revalidator`; mapa histórico | `BLOQUEADO` | B4-B | build reproduzido ou bloqueio aceito formalmente | não encerra |
| D04 | `B4D-FIND-04` | Proveniência B4-C | `PARCIAL` | auditoria B4-C: `B4C-P01..P08` | `AGUARDA DECISÃO` | B4-C/B5 | decisões de `requestId`, `undefined`, cleanup, IDs | não encerra |
| D05 | `B4D-FIND-05` | Estado documental | `EM CONFLITO` | Notion com aditivos atuais + histórico `NÃO INICIADA` preservado | `PARCIALMENTE RESOLVIDO` | sincronização Notion | nenhum estado contraditório sem rótulo histórico | não encerra |
| D06 | `B4D-FIND-06` | Integração real | `NOT RUN`/`BLOCKED` | apenas fake adapter; sem axe/Playwright/CDP | `NÃO REPRODUZIDO` | B7 | adaptador real e runtime | fora do escopo atual |
| D07 | `B4D-FIND-07` | Testes unitários | verificado | `19/19`, Node `v26.14.0`, `6df6555`, 05/12 | `RESOLVIDO COM EVIDÊNCIA` (execução); cobertura `PARCIAL` | B4-C | lacunas de `accessibility:undefined`, override, cleanup, sanitização | parcial |
| D08 | `B4D-FIND-08` | Renomeação `a11y` | confirmado | `e2e/accessibility` ausente; `e2e/a11y` presente; referências históricas em docs | `RESOLVIDO COM EVIDÊNCIA` | nenhuma | nenhum caminho ativo antigo | encerrado no estado atual |
| D09 | `B4D-FIND-09` | Manifesto/integridade | `PARCIAL` | hash do mapa confere com manifesto | `PARCIALMENTE RESOLVIDO` | B4-B | autenticidade/original/reprodutibilidade | não encerra |
| D10 | `B4D-FIND-10` | `duplicate-id` | divergência aberta | B5 | `AGUARDA DECISÃO` | B5 | decisão contratual | não encerra |
| D11 | `B4D-FIND-11` | Nomenclatura de estados | `EM CONFLITO` | `B4C-P07` | `AGUARDA DECISÃO` | B5 | mapeamento canônico | não encerra |
| D12 | `B4D-FIND-12` | Limites aritméticos (dimensão B) | `PARCIAL` | Alpha não faz aritmética de acessibilidade; contagens B4-B | `PARCIALMENTE RESOLVIDO` | B4-B/B5 | regra numérica definida, se necessária | não encerra |

> **Nota (05/12/2026):** as colunas “Estado atual” das linhas `D02`, `D03`, `D07` e `D09` refletem o estado anterior à recuperação dos originais e à produção dos CSVs. Elas **não foram encerradas** aqui: a reavaliação pertence à B4-D. `D10` continua dependente da B5.

**Atualização 05/12/2026 (estado B4-C):** as linhas `D04` e `D11` foram escritas antes das decisões `B4C-P01..P07`. Estado atual: `B4C-P01` e `B4C-P02` executados; `B4C-P03`–`B4C-P07` decididos com encaminhamento a B5/B6/B7; o resíduo de `B4C-P01` foi resolvido (preservação em `context.capabilityRequestId`, provisória até a B5). `D04`/`D11` continuam **não encerrados** até revisão independente e parecer, mas não estão mais “aguardando decisão” sobre a direção principal. Os valores `19/19` (atual: 25/25), a base `7314375`, “sem diff rastreado” e “três entradas não rastreadas” desta página são snapshots históricos; o estado atual tem os documentos B4 rastreados e o índice B4-C não rastreado até o commit.

**Correção de rastreabilidade (05/12/2026):** a versão anterior desta tabela associava `D01` e `D12` ao mesmo ID local `B4D-FIND-12` sem explicar a relação. Investigação no histórico Git (`1bdb4db` introduziu a tabela; `6df6555` não a possuía) mostrou que não houve reutilização histórica de ID: `B4D-FIND-12` sempre significou a dimensão aritmética do D01. A conclusão é **agrupamento legítimo documentado**: `D01` (denominadores) e `D12` (limites aritméticos) são dimensões A e B do mesmo achado local, com critérios de encerramento independentes já registrados nas respectivas linhas. Nenhum ID foi renomeado, nenhum estado mudou e nenhum achado foi encerrado; a ambiguidade anterior era a falta desta explicação.

### Matriz cruzada B4-C × B4-D

| Dependência | Fase de origem | Fase afetada | Consequência | Próxima ação |
|---|---|---|---|---|
| D04, D11 | B4-C | B4-D | proveniência e nomenclatura bloqueiam encerramento | decisão B5 |
| D03, D07, D09 | B4-B/B4-C | B4-D | integridade de evidência e cobertura | B4-B + decisões B5 |
| D01, D02, D05, D12 | B4-B | B4-D | contagens, caminhos e estado documental | B4-B |
| D06 | B7 | B4-D | integração real ausente | não iniciar Alpha-03 |
| D10 | B5 | B4-D | `duplicate-id` sem regra canônica | decisão B5 |
| D08 | independente | B4-D | renomeação atual consistente | registrar como encerrado no estado atual |

Nenhum achado foi marcado como resolvido apenas por menção documental. `D08` é o único com evidência direta de estado atual; `D07` tem execução comprovada, mas cobertura parcial.
