# B4-B — reconciliação atual sem conversão no-PASS

## Estado atual (05/12/2026, após recuperação dos originais)

- **Base das evidências documentais:** `feat/code-accessibility`, HEAD `24612ba` (documentação publicada); o código da Alpha não mudou desde `34f99a2`.
- **Publicação:** os documentos da B4 foram publicados até `24612ba`; qualquer retificação posterior é registrada no aditivo correspondente e não altera o estado abaixo sem novo commit.
- **J1 e F originais:** recuperados do Notion e conferidos (`c49711c5...`, `313396ef...`).
- **Fonte oficial:** tarball npm `4.14.1` (3/3 hashes) e tree `v4.14.1` validada pelo blob do gerador `e1882045...`.
- **B4-A:** concluída documentalmente, com lacunas operacionais preservadas.
- **B4-B:** `CONCLUÍDA DOCUMENTALMENTE COM RESSALVAS` (06/12/2026). D01, D02, `after`, D05, D06 e P06 reconciliados; `S01` favorável e `S02` aceito; `S03` permanece com autenticidade do manifesto `NÃO VERIFICADA` (seção “Pendências sobreviventes”).
- **B4-C:** `ENCERRADA DOCUMENTALMENTE COM RESSALVAS` (aceite em 06/12/2026); decisões P01–P08 registradas.
- **B4-D:** `CONCLUÍDA DOCUMENTALMENTE COM RESSALVAS` (parecer final e aceite delegado em `b4d/revisao-integrada.md` §§20).
- **B4:** `CONCLUÍDA DOCUMENTALMENTE COM RESSALVAS`; nenhum `PASS` contratual.
- **Runtime:** axe/Playwright/CDP/Firebase `NOT RUN`; `Alpha-03` `NOT RUN`.

## Histórico — estado verificado em sessão anterior à recuperação dos originais

> Registro datado da sessão anterior. Foi preservado como histórico; as pendências abaixo foram posteriormente tratadas (ver “Estado atual” e as seções 8 e 9).

- **B4-A:** concluída documentalmente, com lacunas operacionais preservadas.
- **B4-B:** `EM ANDAMENTO`, com pendências materiais; não concluída nem `PASS`.
- **B4-C:** iniciada em paralelo, sem depender da recuperação de todas as fontes da B4-B.
- **B4-D:** iniciada incrementalmente, sem substituir a revisão independente nem o aceite humano.
- Base Git verificada naquela sessão: `feat/code-accessibility`, `7314375f7aefc502dab34880560d6cb142d1f9f8`.
- Naquela sessão, foram verificadas novamente as fontes exatas; não foram baixados originais, reconstruídos CSVs nem executado runtime axe-core/Playwright.

## Pendências D01–D06 e `after`

> **Nota de 05/12/2026:** as subseções abaixo registram o estado da sessão anterior à recuperação dos originais. `D02`, `after`, `D05` e `D06` foram posteriormente reconciliados e os CSVs produzidos (seções 8 e 9; hashes e revisão independente no aditivo Notion de 05/12/2026). Elas permanecem como histórico, sem apagar os `BLOCKED`/`EM CONFLITO` daquele momento.

### D01 — denominadores distintos

> **Estado histórico — não representa a classificação atual do D01.**
>
> **Nota de 05/12/2026:** esta subseção é histórica. O D01 foi consolidado com os originais na seção 9 (publicado em `7aeb15b`, retificação editorial em `90faa41`), incluindo as listas dos 7 itens `I` e dos 15 IDs compartilhados e revisão independente. A frase “não foram refeitas nesta sessão” refere-se apenas àquela sessão e não enfraquece a evidência publicada.

A aritmética recuperada não é prova empírica sobre os bytes originais. Os universos permanecem separados:

- `R=212` referências `rule→check`;
- `C=113` `check_id` distintos;
- `E_global=R-C=99` ocorrências além da primeira por ID globalmente;
- `S=15` IDs compartilhados entre regras/buckets;
- `I=7` repetições internas na lista por regra `check_evaluate_refs`, com `205+7=212`;
- `105` regras; `121` checks oficiais; `8` checks oficiais não referenciados;
- `152 any + 30 all + 30 none = 212`;
- `check_json_found=212`; `check_js_found=228`, sem tratar os dois como universos idênticos;
- `U_eval=96`, `U_after=10`, `U_matches=44`, separados;
- `check_evaluate_refs=205` distintos por regra no F recuperado, separado de `U_eval`;
- `CONFIRMADO ESTATICAMENTE=155`, `INFERIDO=38`, `PARCIAL=19`, sem promover inferência;
- `enabled=false=10` referências / `9` regras; `reviewOnFail=true=8` referências / `5` regras;
- `experimental=6`, `wcag2a-obsolete=2`, sem inventar conformidade.

**Estado naquela sessão histórica:** `denominadores distintos; reconciliação aritmética plausível`. A lista individual dos `7` itens `I`, a lista completa por check dos `15` IDs compartilhados e a confirmação contra os originais não foram refeitas naquela sessão. A consolidação posterior está registrada na seção 9 e no commit `7aeb15b`, com retificação editorial em `90faa41`. O artefato existente é `B4B-OC-D01-denominators.csv`; não há conversão `unknown→not-applicable`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `not-applicable→PASS`, `unknown→PASS`, `PASS no efeito colateral` ou `PASS`.

### D02 — caminhos e diretórios

- Histórico preservado: `15 IDs de check com diretório divergente + 6 referências after com diretório generic`.
- Recuperado separado: `15 IDs compartilhados + 10 after`; isso não responde à mesma pergunta nem prova ausência global de divergência.
- Originais históricos `15 + 6` e `15 + 10` não são apagados nem silenciosamente reconciliados.
- Regra conhecida `landmark-one-main → page-has-main → has-descendant-evaluate + has-descendant-after`, não `page-has-main-evaluate`.
- **`B4B-OC-D02-path-diff.csv` NÃO PRODUZIDO.**
- **Estado:** `BLOCKED` / `EM CONFLITO` por comparação linha a linha ausente.
- Para retomada: J1 original `CODE-A02R-J1-rule-check-matrix.csv`, F original `CODE-A02R-F-axe-core-4.14.1-rules-technical.csv`, checkout oficial `axe-core v4.14.1`, commit `c3f48c6357ceafa6677492091adbf89a72cad527`, comparação de `check_json_path`, `check_js_found`, `evaluate_ref`, `evaluate_js_path`, `after_ref`, `after_js_path` e `canonical_path`.
- Os artefatos recuperados em `/data/data/com.termux/files/usr/tmp/opencode/B4B-OC-RECOVER` não substituem J1/F nem o checkout oficial.
- `B4B-OC-D02-blocked.md` permanece a evidência local; a afirmação literal `git grep no match` nela é mais ampla do que a verificação atual: referências históricas a `e2e/accessibility` existem em documentos, embora não exista diretório atual `e2e/accessibility`.

### `after` — 16 ocorrências versus 10 IDs

São cardinalidades diferentes; nenhuma é `PASS`:

- contrato histórico `§30.6`: `16 references`, `16 rules`, `10 IDs`, `10 files`, `10 functions`;
- J1 recuperado atual: `after_ref=10`, `10 IDs`, sem promover `10 IDs=10 references`;
- `after` pertence a checks, não a regras no nível superior;
- histórico `15+6` e recuperado `15+10` não respondem à contagem `16 versus 10`;
- IDs recuperados: `accesskeys-after`, `duplicate-id-after`, `frame-tested-after`, `has-descendant-after`, `heading-order-after`, `identical-links-same-purpose-after`, `landmark-is-unique-after`, `page-no-duplicate-after`, `region-after`, `unique-frame-title-after`.
- **`B4B-OC-after-occurrences.csv` NÃO PRODUZIDO.**
- **Estado:** `BLOCKED` / `EM CONFLITO`; requer lista completa por regra/check, `after_declared_path`, `after_real_path`, `source_version`, `status`, prova sobre a granularidade e o `16 versus 10`, e originais.

### D05 — `evaluate`, `matches` e `after`

Denominadores separados, sem `PASS`:

- `228` soma `check_js_found` no F; `167` chaves únicas no `metadataFunctionMap`; `113` IDs de check referenciados; `121` checks oficiais; `8` não referenciados;
- `167=107+10+50`; `evaluate=107`, `after=10`, `matches=50` no mapa recuperado;
- `102` `evaluate` distintos nos JSONs oficiais; `96` `evaluate_ref` distintos no J1; `11` evaluate no mapa não referenciados pelo J1, **não** prova por si só `102 versus 107`;
- `44` `matches` oficiais; `50` `*-matches` no mapa; `6` matches no mapa sem correspondente oficial recuperado; `10` after;
- `error-occurred` não tem `*-evaluate`; `matches` não é check ID; `duplicate-img-label`, `image-redundant-alt`, `duplicate-id`, `duplicate-id-active`, `duplicate-id-aria`, `duplicate-id-misc` não são mesclados.
- **`B4B-OC-D05-evaluate-set-diff.csv` NÃO PRODUZIDO.**
- O nome histórico normativo também registra `B4B-OC-evaluate-set-diff.csv`; os nomes não foram silenciosamente renomeados e nenhum arquivo substituto foi criado.
- **Estado:** `BLOCKED`; `102 versus 107` permanece sem explicação individual completa. Requer diff por elemento entre JSON, J1, mapa, `after` e `matches`, com originais e versão.
- `B4B-OC-D05-blocked.md` permanece a evidência local.

### D06 — build completo versus geração direta

- **Não é contradição.**
- Build completo histórico `pnpm run build → node build/run-build.mjs`: `BLOCKED`, `ERR_MODULE_NOT_FOUND: revalidator`, `Cannot find package 'revalidator'`; sem instalação e sem nova tentativa nesta sessão.
- Geração direta histórica `runMetadataFunctionMap`: `exit=0`, `BYTE_IDENTICAL=yes`, `23607` bytes, `167=107+10+50`, axe-core `4.14.1`, `v4.14.1`, commit `c3f48c6357ceafa6677492091adbf89a72cad527`, `MPL-2.0`.
- Artefato `lib/core/base/metadata-function-map.js`, cópia `B4B-metadata-function-map`, SHA-256 `2af4f308359199831a6f07f6ada2e957434943c8869de78de98657d807bcd41c`, SHA-512 `8a1822dd66c8636859f55a618bd9081b6ece98cba0429d77e929b123990c822bbb706f171997d6c2b4072098c0c4cc5758d192adce0529dfa1b56c8beec0575a`.
- **Build completo: `BLOCKED`.** **Geração direta histórica: reportada como concluída e reproduzível; não reexecutada nesta sessão.** Nenhum dos dois estados vira `PASS`.
- `B4B-OC-D06.md` permanece a evidência local.

## Fontes originais e recuperadas

> **Nota (05/12/2026):** a lista abaixo é histórica. Os originais J1/F, o checkout oficial e o tarball foram recuperados depois e conferidos por hashes; ver “Estado atual” no topo.

- `/data/data/com.termux/files/usr/tmp/opencode/CODE-A02R-J1-rule-check-matrix.csv`: **ausente no caminho exato**.
- `/data/data/com.termux/files/usr/tmp/opencode/CODE-A02R-F-axe-core-4.14.1-rules-technical.csv`: **ausente no caminho exato**.
- `/data/data/com.termux/files/usr/tmp/opencode/B4B-OC`: **ausente**.
- `/data/data/com.termux/files/usr/tmp/opencode/B4B-OC/axe-core-4.14.1-source`: **ausente**.
- `/data/data/com.termux/files/usr/tmp/opencode/B4B-OC-RECOVER`: presente; sete artefatos recuperados, sem originais J1/F nem checkout.
- `B4B-OC-RECOVER/B4B-evidence-manifest-EDIT.md` contém `[]`, não é substituto.
- `B4B-OC-RECOVER` contém também `PAGE-CURRENT.md`, `FINAL-REPORT-19k.md`, `FINAL-REPORT-73k.md`, `metadata-map-READ.md`, `B4B-OC-reconciliation-corrections.md`, `B4B-OC-artifact-integrity.md`, `B4B-OC-NOTION-SECTION-39-ADDENDUM.md`, `B4B-evidence-manifest-EDIT.md`, `B4B-evidence-manifest.md`; não são fontes adicionais equivalentes.
- `B4B-metadata-function-map` original no repo `e2e/a11y` não existe; cópia recuperada fora do repo não é runtime binding.

## Sete artefatos recuperados e integridade

Os sete itens e seus tamanhos/hashes históricos permanecem em `B4B-evidence-manifest.md`. A verificação independente desta sessão está registrada no parecer B4-D. Hash da cópia + correspondência com manifesto não prova autenticidade, proveniência canônica, identidade byte a byte com Notion, geração nova nem runtime. O manifesto não contém hash próprio; `B4B-evidence-manifest-EDIT.md=[]` não é evidência. `ORIGINAL VALIDADO`, `CONFIRMADO EM RUNTIME`, `APROVADA COM RESSALVAS`, `PRONTO COM RESSALVAS`, `PARTIALMENTE SUSTENTADA`, `unknown`, `not-applicable`, `NOT RUN`, `BLOCKED`, `CLEANUP_WARNING`, `operationError`, `cleanupError` não são `PASS`.

## Histórico, conflitos e decisões

- D01/D02/D05/D06 eram `B4B-D01`, `B4B-D02`, `B4B-D05`, `B4B-D06`, não `PASS`.
- `B4B-D01..B4B-D10`, `B4B-D*`, `B4B-OC`, `A03-P01..A03-P08`, `A03-*`, `A-03`, `A-03R`, `A-03B`, `B3-FIND-01..B3-FIND-07`, `B3-FIND-*`, `P06`, `P07`, `P08`, `QUESTÃO ABERTA`, `FIND-01`, `FIND-02`, `FIND-03`, `FIND-04`, `FIND-05` permanecem.
- Conflitos históricos `inapplicable` versus `not-applicable` versus `notApplicable`, `unknown`, `not-applicable`, `NOT RUN`, `PARCIAL`, `PARTIAL`, `EM CONFLITO`, `passes=4`, `duplicate-id`, `landmark-one-main`, `SRI SHA-512 hex versus base64`, `check_js_found`, hash inconsistente do F, `runtime_binding`, `metadata-function-map` antigo ausente versus gerado, `PASS no efeito colateral` permanecem visíveis.
- `duplicate-id` `enabled=false`/`deprecated` por padrão; exceção histórica `runOnly` da POC não prova produção.
- `CONFIRMADO ESTATICAMENTE` não é `CONFIRMADO EM RUNTIME`; `NOT RUN`, `NOT VERIFIED`, `NÃO VERIFICADO`, `NÃO VERIFICADA`, `BLOQUEADO`, `BLOCKED`, `SKIPPED`, `FLAKY`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause`, `secondary`, `FORA DE ESCOPO` não são sucesso.
- **Conclusão da B4-B:** `EM ANDAMENTO`, revisão independente + aceite humano + reconciliação das pendências materiais + proveniência por linha + integridade reproduzível dos artefatos ainda pendentes. Nenhuma lacuna é convertida em `not-applicable`, `unknown`, `NOT RUN`, `BLOCKED`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `PASS no efeito colateral`, `PASS`, `not-applicable→unknown`, `not-applicable→NOT RUN`, `unknown→not-applicable`, `not-applicable→PASS`, `unknown→PASS`, `not-applicable+completed→PASS`, `CLEANUP_WARNING+completed→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`.

## Atualização 05/12/2026

> **Registro histórico anterior à recuperação dos originais e à produção/reconciliação dos CSVs.** Os estados abaixo descrevem aquela sessão e não devem ser interpretados como estado atual. Para o estado posterior, prevalecem a abertura deste documento, a revisão independente e as seções subsequentes.

- Checkout confirmado: `feat/code-accessibility`, `7314375f7aefc502dab34880560d6cb142d1f9f8`; árvore rastreada sem diff; não rastreados `b4b/reconciliacao-atual.md`, `b4c/` e `b4d/`.
- Fontes originais: `CODE-A02R-J1-rule-check-matrix.csv`, `CODE-A02R-F-axe-core-4.14.1-rules-technical.csv`, `/B4B-OC`, `B4B-OC/axe-core-4.14.1-source` e `a03-runtime/axe-core-4.14.1.tgz` **ausentes** nos caminhos exatos. Busca limitada em `/usr/tmp` (maxdepth 4), no repositório e no histórico Git não encontrou cópia. `B4B-OC-RECOVER` permanece presente.
- Artefato recuperado: `B4B-OC-RECOVER/B4B-metadata-function-map`, `23607` bytes, SHA-256 `2af4f308359199831a6f07f6ada2e957434943c8869de78de98657d807bcd41c`, SHA-512 `8a1822dd66c8636859f55a618bd9081b6ece98cba0429d77e929b123990c822bbb706f171997d6c2b4072098c0c4cc5758d192adce0529dfa1b56c8beec0575a`; conferem com `B4B-evidence-manifest.md`. Conteúdo classificado em `167 = 107 evaluate + 10 after + 50 matches`. Isso prova integridade da cópia e correspondência com o manifesto, **não** fonte original nem binding runtime.
- D01: sem novas listas individuais; permanece `PARCIAL`. D02, `after` e D05: `B4B-OC-D02-path-diff.csv`, `B4B-OC-after-occurrences.csv`, `B4B-OC-D05-evaluate-set-diff.csv` continuam **NÃO PRODUZIDOS**; `BLOCKED`/`EM CONFLITO`. D06: build completo `BLOCKED` por `revalidator`; geração direta histórica não reexecutada.
- Notion: aditivos de 05/12 espelham estes documentos; nenhuma evidência nova de bytes originais.
- Nenhuma conversão no-PASS; B4-B permanece `EM ANDAMENTO`; B4 **NÃO CONCLUÍDA**.

## Revisão independente por subagente (05/12/2026)

- Autorizada pelo usuário em substituição à revisão humana, com agente separado em modo somente leitura, sem acesso de escrita e sem alterar arquivos.
- Alvo: os três CSVs definitivos `B4B-OC-D02-path-diff.csv`, `B4B-OC-after-occurrences.csv` e `B4B-OC-D05-evaluate-set-diff.csv`, confrontados com J1/F originais, checkout oficial e mapa recuperado.
- Resultado: `30` itens verificados, todos `CONFIRMED`; nenhum `DIVERGENT` nem `UNSUPPORTED`.
  - D02: `212` linhas espelham o J1; `13` IDs do J1 com diretório divergente; `15` no universo completo (inclui `role-none` e `role-presentation`, não referenciados pelo J1); `6` referências `after` genéricas.
  - after: `16` ocorrências = multiconjunto do F `check_after_refs`; `10` IDs; `3/3/3` compartilhados.
  - D05: `107/10/50`; `0` oficiais ausentes; `5` evaluate e `6` matches somente no mapa.
- Hashes dos CSVs conferem em duas execuções; regeneração em memória determinística e byte-idêntica.
- Limites: auditoria estática, sem runtime/browser/axe, sem Notion; regeneração em memória, não em disco; “oficial” = referenciado por JSON de check/regra.
- **Não é `PASS` contratual** e não substitui aceite humano de produto; é parecer independente documental.

### Itens auditados e classificação

| Grupo | IDs | Itens | Resultado |
|---|---|---|---|
| Fontes e hashes | A1–A4 | J1 `c49711c5…`, F `313396ef…`, tag `v4.14.1`, hashes dos 3 CSVs estáveis | `CONFIRMED` |
| Estrutura CSV | B1–B4 | largura uniforme; 212/16/167 linhas; `occurrence_id` e `element_id` únicos; grão `rule×bucket×check` | `CONFIRMED` |
| D02 | C1–C7 | 212/212 chaves; 212/212 caminhos existem; fidelidade ao J1; 13 IDs no J1; 15 no universo completo; 6 after; campos coerentes | `CONFIRMED` |
| after | D1–D4 | 16 ocorrências; 10 IDs; contagens 3/3/3; multiconjunto igual ao F | `CONFIRMED` |
| D05 | E1–E5 | 107/10/50; 0 oficiais ausentes; 5 evaluate e 6 matches só no mapa; linhas coerentes | `CONFIRMED` |
| No-PASS | F1–F2 | nenhuma célula com `PASS`; vocabulário de status sem `PASS` | `CONFIRMED` |
| Determinismo e amostragem | G1–G3 | duas execuções idênticas; regeneração em memória byte-idêntica; ≥10 linhas por CSV reconferidas | `CONFIRMED` |

Veredito do revisor: `CONFIRMED` para os 30 itens; nenhuma divergência encontrada dentro dos limites declarados.

## D03–D10 (05/12/2026)

Estados anteriores preservados; atualização somente com evidência.

| ID | Item | Estado anterior | Evidência atual | Estado atual | Limite |
|---|---|---|---|---|---|
| `B4B-D03` | `metadata-function-map` | Histórico `NÃO VERIFICADO` vs geração atual `BYTE_IDENTICAL`; `CONFIRMADO` para o artefato atual | Mapa gerado por execução direta e por build completo; `23607` bytes; SHA-256 `2af4f308359199831a6f07f6ada2e957434943c8869de78de98657d807bcd41c`; byte-idêntico ao recuperado; fonte oficial validada (tarball 3/3; blob do gerador `e1882045...`) | `CONFIRMADO ESTATICAMENTE` (artefato) | Não retroativo; não prova binding runtime |
| `B4B-D04` | `runtime_binding` | `INFERIDO` nas 212 notas do J1 (mapa ausente; resolução por convenção) | Todos os `96` `evaluate_ref` e `10` `after_ref` distintos do J1 existem como chaves do mapa gerado (`0` ausentes) | `PARCIAL` — binding estático de nome `CONFIRMADO`; runtime `NÃO VERIFICADO` | `P07/B7`; não é `PASS` |
| `B4B-D07` | Estados no-PASS | Preservados | `core.cjs` sem ocorrência de `PASS`; nenhuma conversão proibida; documentos mantêm os estados | `PRESERVADO` | Não é aprovação |
| `B4B-D08` | `B3-FIND-01..07` | Preservados | Mantidos como referência histórica; não reprocessados | `PRESERVADO` | Não alteram veredicto |
| `B4B-D09` | `A-03` / `A03-P01..P08` | Preservados | Mantidos; `duplicate-id`, `SRI`/`SHA`, `metadata-function-map` sem conversão | `PRESERVADO` | Não é `PASS` |
| `B4B-D10` | Conclusão da B4-B | “B4-B não concluída; B4-C/B4-D/B5/B6/B7 não iniciadas” (histórico) | `B4-B EM ANDAMENTO` (estado em 05/12; encerrada em 06/12); `B4-C`/`B4-D` iniciadas (depois encerrada/concluída); `B5`/`B6`/`B7` não iniciadas; revisão independente por subagente realizada; aceite humano pendente | `ATUALIZADO` | Histórico preservado; B4-B não concluída |

- `D03` encerra a lacuna do artefato, mas mantém a distinção entre geração, integridade e runtime.
- `D04` não é promovido a `CONFIRMADO EM RUNTIME`; a inferência histórica do J1 não foi reescrita.
- `D07`, `D08` e `D09` são estados preservados, não pendências materiais.
- `D10` continua aberto até aceite humano e encerramento formal.
- Nenhuma conversão `not-applicable→PASS`, `unknown→PASS`, `CLEANUP_WARNING→PASS`, `operationError→PASS`, `cleanupError→PASS`, `originalCause→PASS`, `secondary→PASS` ou `PASS`.

## Pendências sobreviventes da B4-B (05/12/2026)

Confronto entre os CSVs definitivos, os documentos locais e o Notion. Itens já encerrados não são listados.

| ID | Pendência | Evidência atual | Estado | Próxima ação |
|---|---|---|---|---|
| `B4B-S01` | Parecer formal de encerramento documental da B4-B | Parecer favorável emitido | `CONCLUÍDO` | — |
| `B4B-S02` | Aceite do usuário sobre o encerramento documental | Aceite registrado em 06/12/2026 | `CONCLUÍDO` | — |
| `B4B-S03` | Integridade do manifesto | 05/12/2026: as 12 linhas de artefato conferem por tamanho + SHA-256 (`ok=12`, `divergentes=0`, `ausentes=0`); as duas cópias que faltavam de `metadata-function-map.js` foram regeneradas byte-idênticas (`2af4f308...`); o manifesto continua sem hash próprio | `RESOLVIDO DOCUMENTALMENTE` — autenticidade da origem permanece `NÃO VERIFICADA` | Hash de cópia prova integridade, não origem. Sem impacto nas contagens; não há promoção a `PASS` |
| `B4B-S04` | `D04` runtime_binding | `96` evaluate e `10` after do J1 presentes no mapa; runtime não executado | `BLOQUEADO` (B7) | Não fecha na B4 |
| `B4B-S05` | `P06`/`P07` binding runtime | `P06` documental concluído; `P07`/`B7` não verificado; `Alpha-03` `NOT RUN` | `BLOQUEADO` (B7) | Futuro |
| `B4B-S06` | Notion com trechos históricos contraditórios | Seções antigas dizem D02/D05 `BLOCKED` e CSVs não produzidos; aditivos recentes dizem o contrário | `ESCLARECIDO POR ADITIVOS` — histórico preservado, sem apagar | Nenhum trecho histórico é apresentado como estado atual |
| `B4B-S07` | `D10` conclusão formal | `S01`/`S02` concluídos; B4-B encerrada documentalmente com ressalvas | `CONCLUÍDO` | Ressalvas em `S03`/`S08` e B7 |
| `B4B-S08` | Cobertura das 105 regras (`155` estáticas, `38` inferidas, `19` parciais) | Consolidada e incluída no parecer, sem promoção | `PARCIAL` (limite de evidência mantido) | Não converter inferências; prova empírica exige B7 |

- `S04` e `S05` pertencem à B7 e não impedem o encerramento documental da B4-B; devem constar como encaminhamento.
- `S01`/`S02` foram concluídos em 06/12/2026; `S03` e os encaminhamentos à B7 permanecem.
- A matriz `traceability.md` foi atualizada nesta rodada com nota histórica.
- Nenhum estado é `PASS`.
