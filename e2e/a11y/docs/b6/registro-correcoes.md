# B6 — Registro rastreável das correções `B6-C01..C16`

Registro documental da relação objetiva de correções identificadas pela revisão do código para a B6 (sanitização, privacidade, retenção e proteção de dados). Espelho do registro da página B6 no Notion.

- **Base de referência:** `feat/code-accessibility` em `794bc28` (último commit publicado antes desta rodada).
- **Implementação desta rodada:** `747c0b5` (código e testes), seguida desta atualização documental.
- **Decisões aprovadas (08/12/2026, registro histórico):** Q2 (classificação), Q3 (minimização), Q4 (pipeline e contrato), Q5 (detecção e remoção), Q6 (diagnóstico), Q7 (artefatos), Q10 (sessões), Q11 (falhas); Q8 parcial, Q9 e Q12 com ajustes.
- **Pendências de decisão (08/12/2026, registro histórico):** Q8 (prazos de retenção e responsável), Q9 (aprovador de publicação), Q12 (harness de fuzzing e versionamento da política).
- **Estado vigente:** este cabeçalho é histórico. A fonte vigente é a seção mais recente deste arquivo; a seção "Reconciliação final B6 (13/12/2026)" consolida o estado atual. Q8/Q9 avançaram nas seções de 10–11/12; as cinco decisões de política da Q12 foram tomadas pelo proprietário em 13/12/2026; a validação independente e a aprovação humana dos schemas continuam pendentes.
- **Nenhum estado é `PASS` contratual.**

## Estado desta rodada (07/12/2026)

- `C01`, `C02`, `C03`, `C04`, `C06`, `C08`, `C14`, `C16`: **parciais**.
- `C05`: **implementada com ressalva** — o fallback que preservava conteúdo bruto foi removido; falha de decodificação de anexo de texto agora bloqueia a geração do relatório. O teste de integração forçando as falhas ainda não existe.
- `C07`: **aberta** (allowlist por capability depende de schema não definido).
- `C09`, `C10`, `C11`, `C12`, `C15`: **abertas/bloqueadas** — dependem de decisões Q5–Q12 ainda não aceitas e/ou de validação em runtime Playwright, indisponível neste ambiente.
- `C13`: **configurada, execução pendente** — o step existe e o workflow foi habilitado para a branch, mas não há execução real do GitHub Actions registrada para o commit.
- Testes: **136/136** em `e2e/a11y/tests/*.test.cjs`, resultado **reportado pelo OpenCode**, não uma execução independente ou do CI.
- `Alpha-03` permanece `NOT RUN`; runtime integrado não verificado.

## Ordem de execução

1. `C01`–`C06`: fechar propagação e serialização de dados brutos.
2. `C07`–`C12`: coleta, evidências, sessões e ciclo de vida.
3. `C13`–`C16`: testes, gates e governança.
4. Nova auditoria independente confrontando cada correção com o contrato B6.
5. Encaminhar à B7 o que depender de validação operacional.

O primeiro grupo define as fronteiras de segurança que os demais precisam respeitar; não iniciar todos simultaneamente.

## P0 — Bloqueadores de privacidade e segurança

| ID | Alvo | Problema | Evidência | Risco | Correção esperada | Teste necessário | Estado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `B6-C01` | `e2e/a11y/core/core.cjs` | Payload bruto em erro/contexto | `core.cjs:30` mantém `originalCause: request`; `:81` mantém `context: { collected }`. O `context.request` antigo já foi substituído por `validationErrors` em 05/12 | C3/C4/C5 atingindo erro serializável | Impedir payload bruto; manter só diagnóstico permitido | Request/collected com canário sintético e ausência verificada na saída | `PARCIAL` — Core não propaga mais `request`/`collected`; canário cobre os dois |
| `B6-C02` | `e2e/a11y/core/errors.cjs` | `originalCause`, `context`, `secondary` e `cause` não sanitizados | `errors.cjs:17-28,41-59` | Vazamento por objeto de erro | Schema de erro sanitizado com causalidade preservada | Fixtures aninhadas + canários | `PARCIAL` — schema de erro Q6 em `errors.cjs` (allowlist, causa preservada, stack segura, `omitted`); pseudonimização de `requestId` pendente |
| `B6-C03` | `e2e/a11y/core/record.cjs` | `accessibility`, `provenance` e `operationError` copiados direto | `record.cjs:46-51`; `serializeA11yRecord` usa `JSON.stringify` | Registro persistível com bruto | Projeção + sanitização antes de serializar | Registro com campos proibidos | `PARCIAL` — `sanitizeValue` aplicado a `accessibility`/`provenance`/`operationError`; validação por classe pendente |
| `B6-C04` | `e2e/helpers/sanitize.cjs` | Sanitização textual limitada (3 substituições) | `sanitize.cjs:14-24`; sem recursão nem política por tipo/destino | Objetos aninhados e chaves desconhecidas passam | Contrato recursivo com políticas por tipo e destino | Property/fuzz + estruturas aninhadas | `PARCIAL` — `sanitizeValue` recursivo com limites e máscara de chaves; políticas por destino pendentes |
| `B6-C05` | `e2e/reports/generate-report.cjs` | Fallback preserva bruto quando a sanitização falha | `generate-report.cjs:62-69` (catch mantém original); `:67` regrava `results.json` | Publicação de bruto por falha | Remover fallback permissivo; falha bloqueia | Teste forçando falha de parse/sanitize | `IMPLEMENTADO` — fallback permissivo removido (fail-closed); teste de integração em `e2e/reports/generate-report.test.cjs` |
| `B6-C06` | `e2e/helpers/console-watch.cjs` | Sanitização parcial antes do anexo | `console-watch.cjs:10-16` (3 regexes, corte 800); `:64-67` anexa `console-evidencia.txt` | Texto/URL sensível em anexo | Sanitizar antes de armazenar/anexar; normalizar URL | Anexo com canário | `PARCIAL` — URL normalizada (sem userinfo/query/fragment); headers não são capturados |

`C01`–`C06` são um conjunto: corrigir só o reporter não resolve se o Core já propagou o bruto.

## P1 — Controles de dados e evidências

| ID | Alvo | Problema | Evidência | Correção esperada | Estado |
| --- | --- | --- | --- | --- | --- |
| `B6-C07` | `e2e/a11y/core/request-contract.cjs` | `configuration.values` genérico; URL com query/hash; texto livre | `validateTarget`, `validateScenario`, bloco `configuration` | Classificação, allowlist por capability e validação de campos livres | `ABERTA` |
| `B6-C08` | `e2e/a11y/core/evidence.cjs` | Path pode revelar local; hash não anonimiza | `createArtifactRef` | Metadados por destino; caminho normalizado/ref opaca | `PARCIAL` — path absoluto reduzido a basename + `artifact:<hash>`; metadados por destino pendentes |
| `B6-C09` | `e2e/auth/qa.setup.js` | `qa-session.json` pode conter cookies/tokens/IndexedDB, sem descarte comprovado | `qa.setup.js:118`; `env.cjs:67`; arquivo 56274 B/0600 sem remoção no teardown | Ciclo de vida, isolamento, acesso e descarte seguro | `ABERTA` |
| `B6-C10` | `playwright.config.cjs` | Trace/screenshot/HTML/JSON podem conter dados do usuário/ambiente | `:32-36,44-46` | Política de coleta, classificação e retenção; captura justificada | `ABERTA` |
| `B6-C11` | `e2e/helpers/identity.cjs` | Máscara por lista de chaves não cobre valores livres/desconhecidos | `SENSITIVE_KEY` `:72` (10 alternativas), `scrub` `:73` | Integrar ao contrato central; lista não é prova | `ABERTA` |
| `B6-C12` | `e2e/helpers/cleanup.cjs`, `e2e/seeds/cleanup.cjs` | Limpeza não comprova descarte de sessão/traces/relatórios | `cleanup.cjs:167-188` (best-effort); sessão persiste | Separar limpeza de dados, sessão e artefatos com evidências | `ABERTA` |

## P2 — Integração, testes e governança

| ID | Alvo | Problema | Evidência | Correção esperada | Estado |
| --- | --- | --- | --- | --- | --- |
| `B6-C13` | `.github/workflows/code-e2e.yml` | A suíte `e2e/a11y/tests` não é executada no CI | `code-e2e.yml:48,51` só oracles/security | Definir testes de privacidade no CI e gates | `RESOLVIDO` — step `Testes A11Y (contrato, sem browser)` adicionado ao workflow |
| `B6-C14` | Testes de segurança/sanitização | Cobertura não prova todos os caminhos | `e2e/security/security.test.mjs:205-217` (1 caso textual) | Testes recursivos, adversariais, canários e validação por destino | `PARCIAL` — testes de `sanitizeValue`, gate e canários no Core/registro; canários por destino pendentes |
| `B6-C15` | Persistência/artefatos | Sem política operacional completa de retenção/descarte | `.artifacts` 7 MB, `reports` 3 MB, sem expurgo | Formalizar retenção, expiração, descarte e verificação (sem inventar prazos) | `ABERTA` |
| `B6-C16` | Exportação/publicação | Sanitização não equivale a autorização | Publicação suspensa (`code-e2e.yml:164-173`) | Gate independente com autorização, classificação e validação de destino | `PARCIAL` — `publication-gate.cjs` puro implementado; não plugado ao fluxo |

## Limites

- Este registro não declara nenhum `PASS` contratual; os incrementos registram correções parciais com evidência.
- Runtime axe/Playwright/Page/CDP/C4 permanece `NOT RUN`; `Alpha-03` `NOT RUN`.
- `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause` e `secondary` permanecem preservados.

## Incremento 08/12/2026 — Fase 1 (C01–C06)

- `B6-C02`: schema Q6 em `errors.cjs` (allowlist, causa preservada, stack segura, `omitted`); pseudonimização de `requestId` pendente.
- `B6-C05`: teste de integração em `e2e/reports/generate-report.test.cjs` (anexo ilegível bloqueia a geração).
- `B6-C03`: `origin` reduzida à origem pura; `runId`, `workflowId`, `scenario.id` e `profile.mode` preservados só em formato seguro (senão `[REDACTED]`). Validação por classe de dado pendente.
- `B6-C04`: `sanitizeText` ampliado (JWT, Bearer, chave Google/Firebase, CPF formatado, cartão em grupos de 4, bytes de controle e mais chaves sensíveis). Política por destino ainda não integrada ao registro de evidência.
- `B6-C06`: `console-watch` herda o `sanitizeText` ampliado; URL continua normalizada e headers não são capturados.
- `B6-C01`: sem alteração adicional nesta rodada; contexto do Core permanece projetado.
- `B6-C14`: canário dos novos padrões em `e2e/livro-caixa/security/security.test.mjs`.
- Testes locais desta rodada: 213 (A11Y/CDP/scripts/relatórios) + 95 (segurança), todos passando. Nenhuma execução de runtime real; `Alpha-03` permanece `NOT RUN`.

## Incremento 08/12/2026 — Fase 2 (C07–C12), parcial

- `B6-C07`: `target.url` agora rejeita query/fragmento (`target_url_has_query_or_fragment`); `configuration.values` já aplicava limite de 200 caracteres, profundidade 4, 20 chaves, rejeição de chave sensível e de URL com query/fragmento.
- `B6-C11`: `isSensitiveKey()` exportado pelo contrato central (`sanitize.cjs`) e consumido por `identity.scrub` (mantendo `key` isolado como campo de identidade).
- `B6-C09`/`B6-C12`: `global-teardown.cjs` descarta `qa-session.json` ao final com verificação (`REMOVIDO`/`AUSENTE`/`FALHA`) e registra `CLEANUP_WARNING` em falha. Retenção de traces/screenshots/relatórios permanece pendente.
- `B6-C08`, `B6-C10`, `B6-C15`: sem alteração nesta rodada — dependem de política de retenção (Q8) e do modelo de artefatos em runtime.
- Testes locais: 308 no total (A11Y 163, segurança 95, CDP 30, scripts 19, relatórios 1), todos passando. O descarte da sessão no teardown foi validado por inspeção e `node --check`, sem teste dedicado; runtime segue `NOT RUN`.

## Incremento 08/12/2026 — Fase 3 (C13–C16) e retenção (Q8/Q9)

- `B6-C16`: `publication-gate.cjs` passou a exigir reviewer independente (`role: reviewer`, parecer) e aprovador final (`role: owner`, decisão), com `reviewer.id ≠ owner.id`, revisão antes da decisão e trilha mínima (identidade/hash do artefato, classificação, propósito, destino, `contractVersion`/`schemaVersion`, `policyVersion`, validações, parecer, decisão, datas). Sem qualquer condição → negação.
- `B6-C15` (estado de 11/12/2026; proveniência agora 30d): `e2e/helpers/retention.cjs` implementava (bruto 7d, derivado 30d, publicado 90d, proveniência 180d, backup 30d), com planejador puro e executor idempotente/verificável; `global-teardown` aplica a retenção em `e2e/.artifacts` e `e2e/reports` (ignorando o estado operacional do cache) e registra `CLEANUP_WARNING` em falha.
- `B6-C08`/`B6-C10`: sem alteração nesta rodada; permanecem dependentes de runtime e do modelo de artefatos.
- `B6-C13`: resolvido (CI executa a suíte A11Y).
- Testes locais: 316 no total, todos passando. Runtime `NOT RUN`; nenhum PASS contratual.

## Revisão e correções incrementais C01–C16 (08/12/2026)

> As linhas anteriores são registro histórico. Este é o estado mais recente: **C01–C16 continuam `PARCIAL`; nenhum gate foi declarado `PASS` contratual.**

- `C04`: referências compartilhadas acíclicas não viram `[circular]`; `Map`/`Set` são bloqueados na política; URL de política perde userinfo/query/fragment e tem pathname sanitizado; ANSI, segredos entre aspas e controles incluindo CR são tratados; UUIDs opacos legítimos são preservados; colisões de chave segura não sobrescrevem valores.
- `C01`/`C03`: projeção do target mantém `kind` seguro, sanitiza `route` e mascara `requestId`; `serializeA11yRecord` reexecuta a sanitização. Campos arbitrários permitidos ainda podem sobreviver e a validação por classe/destino permanece pendente.
- `C02`: `safeStack` passa por sanitização textual e por remoção de caminhos locais, preservando `originalCause`, `secondary`, `operationError` e `cleanupError`; `requestId` continua sem pseudonimização completa.
- `C05`: anexos de texto são percorridos em `suite.suites`; base64 curto e canônico é decodificado; `name`, `path`, `spec.file` e títulos são minimizados; `results.json` sanitizado é sempre regravado; anexos binários/não-texto e casos inválidos adicionais permanecem sem classificação completa.
- `C06`: ANSI é removido antes do corte; URL inválida vira `null`; query sensível é redigida; `category`, `level`, `code`, `origin` e `message` são sanitizados; `attach` re-sanitiza. Headers continuam não capturados.
- `C07`: a rejeição de chaves sensíveis inclui `private_key`, `id_token`, `access_token`, `refresh_token`, `client_secret` e variantes. Allowlist por capability, classificação e validação de campos livres continuam pendentes.
- `C08`: `toExportableArtifactRef` valida `artifactId` opaco e `digest` sha256; output mínimo preserva só `artifactId` + `digest`. Metadados por destino continuam pendentes.
- `C09`: `qa-session.json` recebe `chmod 0600` após `storageState`; descarte verificado no teardown já existente. Teste dedicado de descarte/isolamento e runtime continuam pendentes.
- `C11`: `identity.scrub` usa o contrato central e `sanitizeText`, mantendo o e-mail operacional exigido pela verificação de propriedade. Cobertura de valores arbitrários e chaves desconhecidas continua incompleta.
- `C12`/`C15`: exclusão de retenção agora verifica ausência após `unlink`. Q8 continua sem agenda, limite de tamanho, backups verificados e política completa de artefatos; runtime de teardown não foi executado.
- `C16`: o gate exige `artifact === sanitized.value`, calcula o digest sobre o valor sanitizado, verifica `sanitized.policyVersion`, `purpose`, versões de contrato/schema e autorização de reviewer independente + owner ordenado; o export retorna `sanitized.value`. Rejeição/conflito ganharam razões explícitas, mas preservação detalhada, policy registry, histórico/incidente e vínculo por classificação/destino continuam pendentes.
- `C10`: o diagnóstico de Início deixou de emitir e-mail QA cru e URL com query/fragment. Classificação/sanitização de screenshots, traces, HTML e JSON, descarte verificado e CI restrito continuam pendentes.
- `C13`/`C14`: a suíte local completa passou com **323/323**; o CI continua sem execução para o checkout atual e Q12/fuzzing/versionamento de política/incidente/runtime permanecem pendentes.
- Nenhuma alteração foi commitada ou publicada. Runtime Playwright, artefatos reais e B7 permanecem `NOT RUN`.

## Rodada corretiva após revisão independente (09/12/2026)

> Estado mais recente. Este bloco supersede contagens e pendências anteriores desta rodada; **B6 continua NÃO CONCLUÍDA / NÃO APROVADA e nenhum gate recebe PASS contratual**. Q8/Q9 não foram reabertas.

- `C02`: `requestId` pseudonimizado por HMAC com salt por processo em Core, erros, contexto, causa, secundários e registro; campos aninhados com nome de requestId também são pseudonimizados. Original não é reutilizado nos derivados conhecidos.
- `C03`: o boundary do registro valida allowlist de campos de topo, status sem `PASS`, `requestId` pseudonimizado e versões suportadas; `cleanupError` do resultado é preservado; publicação exige `artifact === sanitized.value`.
- `C04`: ANSI OSC removido antes do corte; Base64 padrão tratado como opaco, sem decodificação; truncamento por code points sem separar surrogate pairs.
- `C05`: anexos textuais/JSON/HTML só entram como Base64 canônico decodificável em UTF-8; NUL/UTF-8 inválido bloqueiam; imagem, trace, binário, MIME ausente/falso e desconhecido têm corpo removido e marcado como redigido; suítes aninhadas, `name`, `path`, `spec.file` e títulos são minimizados.
- `C06`: query sensível redigida; URL inválida vira `null`; campos e `attach` sanitizados. Headers continuam não capturados.
- `C09`/`C12`: helper compartilhado `session-state.cjs` centraliza `0600` verificado e descarte `AUSENTE`/`PASS`/`FALHA`; testes reais em diretório temporário cobrem permissão, descarte e falha. Integração completa do teardown e runtime continuam pendentes.
- `C10`: removida a captura de screenshot de sucesso do smoke de Início; capturas automáticas em falha permanecem e não são presumidas seguras.
- `C14`: harness de fuzz determinístico com 100 seeds, limites, ciclos, chaves hostis, tipos incomuns, determinismo, no-mutation e selo de política. Matriz Q12, aprovações e incidente continuam pendentes.
- `C16`: registry de `policyVersion` iniciado em `b6/1` com negação fail-closed para versão desconhecida. Classificação/destino por artefato, invalidação de aprovação e incidente continuam pendentes.
- Estados: `C01`–`C12` e `C14`–`C16` `PARCIAL`; `C13` resolvido apenas para o commit `34f52b6b` (as alterações locais desta rodada não foram ao CI).
- Testes locais: `node --test` sobre A11Y, segurança, CDP, scripts, relatórios e helpers: **329 testes, 329 pass, 0 fail**. `node --check` e `git diff --check` OK. Runtime A11Y/B7 `NOT RUN`.
- Pendências de decisão: allowlist por capability, taxonomia por campo, metadados por destino/classe, tipos/retenção/acesso de artefatos, agenda/limites/backups, Q12 matriz/aprovações/incidente e invalidação de aprovação.

## Incremento C01 (09/12/2026)

- `C01` continua **PARCIAL**. Criado `e2e/a11y/core/classification.cjs` com matriz executável campo→classe→capability→finalidade→destino→tratamento, baseada na taxonomia C0–C5 da B6: classes por caminho, herança do recipiente mais restritivo, placeholders redigidos como metadado C1, combinação de identificadores operacionais elevada a C2, destino por classe e desconhecido em quarentena C5.
- 8 testes dedicados em `classification.test.cjs`: dimensões da matriz, campos conhecidos/desconhecidos, contexto inválido recusado, agregação de containers, requestId pseudonimizado × identificador bruto, combinação C2, matriz de destinos, determinismo e não mutação.
- Ainda falta: allowlist explícita por capability (C07), integração da classificação ao registro/gate de publicação (C03/C16), cobertura de todos os formatos/codificações e prova operacional por destino. Runtime A11Y/B7 `NOT RUN`.
- Suíte local após o incremento: **337 testes, 337 pass, 0 fail**. Nenhum `PASS` contratual.

## Incremento C07/C03/C16 (09/12/2026)

- `C07` continua **PARCIAL**. `request-contract.cjs` agora tem `CAPABILITY_POLICIES` explícita: `collectAccessibility` reconhecida, `configuration.values` sem chaves permitidas e nenhum namespace de extensão. Capability desconhecida é rejeitada (`capability_not_allowed`); chave de configuração não prevista é rejeitada (`configuration_value_key_not_allowed`); extensões exigem autorização global e da capability.
- `C03`/`C16` continuam **PARCIAL**. O classificador passou a tratar ausência explícita (`null`/`undefined`) como metadado `C1`, não `C5`.
- `C16`: o gate mapeia `internal-report`→`export` e `public-export`→`public`, calcula a classe do artefato sanitizado, recusa classe declarada inferior à computada (`classification_understated`), recusa C4/C5 (`secret_or_unclassified`), aplica a matriz de destino, exige C0 para destino público e nega C3+ em export. C1/C2 em export interno exigem a autorização existente de reviewer independente + owner. A trilha registra `computedClassification`, `classificationContext`, `destinationDecision` e `ruleIds`.
- Testes: 46 focados passando; suíte completa **340 testes, 340 pass, 0 fail**. `node --check`, `npm run code:syntax` e `git diff --check` OK.
- Ainda falta: allowlist de todos os campos livres por capability/destino/classe, taxonomia completa de cada valor, registry de política com conteúdo aprovado, invalidação/histórico de autorização, preservação detalhada de rejeição/conflito e incidente. Runtime A11Y/B7 `NOT RUN`; nenhum `PASS` contratual.

## Continuação C01 (09/12/2026)

- `C01` continua **PARCIAL**. A matriz ganhou regras explícitas para `capability.id`, `profile.optIn`/`invalidSession`, `theme.mode`/`ref`, metadados de `configuration`, `experimental`, `cleanupWarning`, `executionRef`, campos técnicos do contexto e `validationErrors[].path/code`; valores de configuração e estruturas desconhecidas continuam `C5`.
- Novo controle `evaluateDestination(value, contexto)`: agrega a classe, aplica a matriz de destino e expõe `allowed`/`blocked`, sem converter `conditional` em `allowed`.
- Prova de minimização com fixture sintética: segredos conhecidos (`password`, `idToken`, contexto, causa e secundários) não reaparecem na saída sanitizada; estruturas desconhecidas permanecem `C5` e são bloqueadas para destino público. Isso não prova detecção universal de reidentificação.
- Testes dedicados de C01: **11**, todos passando. Suíte completa: **343 testes, 343 pass, 0 fail**. `node --check` e `git diff --check` OK.
- Ainda falta: classificação de todos os formatos/valores possíveis, allowlist completa de campos livres por capability, integração de `evaluateDestination` a todos os destinos do registro e revisão independente. Runtime A11Y/B7 `NOT RUN`; nenhum `PASS` contratual.

## Continuação C01 (2) (09/12/2026)

- `C01` continua **PARCIAL**. Leitura hostil agora vira `C5` explícito (`unreadable.field`/`unreadable.container`), em vez de ausência `C1`.
- Marcadores de redação do sanitizer (`[REDACTED...]`, `[local-path]`, `[base64]`, `[jwt]`, `[key]`, `***`, `Bearer ***`, `chave=***`) foram alinhados ao classificador; campo desconhecido mesmo com valor redigido permanece `C5`.
- Adicionado teste estrutural regra→caminho: a matriz não pode ter IDs duplicados nem regras sombreadas por outra regra.
- Combinações agora são modeladas em grupos: correlação de execução (`C2`), execução + conteúdo privado (`C3`), identificador pessoal + conteúdo privado (`C3`) e segredo (`C4`); valores redigidos não contam como segredo.
- `target.kind` recebeu regra explícita `C1`; a suíte completa havia exposto que a restrição das regras genéricas de erro o havia deixado em `C5`.
- Testes dedicados de C01: **13**, todos passando. Suíte completa: **345 testes, 345 pass, 0 fail**. `node --check` e `git diff --check` OK.
- Permanece pendente: allowlist por capability e destino definida pelo contrato, taxonomia de todos os valores/formatos, integração de `evaluateDestination` a todos os destinos e revisão independente. Runtime A11Y/B7 `NOT RUN`; nenhum `PASS` contratual.

## Incremento B6-C07 núcleo da matriz (10/12/2026)

- A página Notion `B6-C07 — Contrato de allowlist por capability e matriz destino/finalidade` foi lida e está **AGUARDANDO APROVAÇÃO HUMANA**; não foi tratada como aprovada.
- Implementado apenas o núcleo inequívoco em `e2e/a11y/core/classification.cjs`: vocabulário fechado de finalidades/destinos, `PURPOSE_DESTINATION_POLICY`, condições explícitas por par e `evaluatePurposeDestination`.
- Default deny: finalidade/destino desconhecidos ou aliases (`internal-report`, `public-export`, `publication`) são negados; `conditional` nunca vira `allowed` e retorna os requisitos faltantes; C4/C5 só podem ser condicionais em `memory-only`; C3 força condição em memória/local e nega o resto; C2 nunca é público.
- Não implementado por falta de decisão na página: `destinationsByPurpose` específicos de `collectAccessibility`, `maximumClassification`, `routePolicyEnabled`, integração dos adaptadores e prova dos gates condicionais. A aprovação humana da matriz continua pendente.
- Testes de classificação: **16**, todos passando. Suíte completa: **348 testes, 348 pass, 0 fail**. Nenhum `PASS` contratual.

## Rodada corretiva B6-C07 (10/12/2026)

Aceites aplicados, por deixarem o comportamento mais estrito e fail-closed:

- `evaluatePurposeDestination` valida `matrixDecision`/`classDecision` contra `allowed|conditional|denied`; valor inválido retorna `invalid_matrix_decision`.
- A regra classe × destino foi centralizada em `destinationDecision`; `evaluatePurposeDestination` não duplica mais a tabela.
- O gate rejeita aliases de destino (`internal-report`, `public-export`): só aceita o vocabulário canônico (`export`, `public`, etc.).
- O gate exige capability em formato seguro; `capability` ausente ou `'*'` retorna `capability_invalid`.
- O gate exige finalidade do vocabulário Q4; finalidade desconhecida retorna `purpose_unknown`. A finalidade efetiva é usada na classificação e na trilha, sem `'export'` fixo.
- O gate consulta `evaluatePurposeDestination`; requisitos condicionais só são aceitos quando demonstráveis. `publication-gate-B6-C16` é considerado demonstrado após autorização válida; `classification-C0` exige C0 declarado.
- A trilha registra `purposeDestinationDecision`, `classDestinationDecision`, `conditionalRequirements` e o contexto real `{capability,purpose,destination}`.
- Testes do gate migrados para vocabulário canônico e casos negativos de alias, finalidade desconhecida e capability inválida.

Não corrigidos nesta rodada, e por quê:

- **Schema completo de `CAPABILITY_POLICIES`** (`purposes`, `destinationsByPurpose`, `outputTypes`, `maximumClassification`, `routePolicyEnabled`): a página ainda está AGUARDANDO APROVAÇÃO HUMANA e não define os valores; preenchê-los seria inventar autorização. Hoje existem apenas allowlists mínimas de `configuration.values` e extensões para `collectAccessibility`.
- **`sanitizeForDestination` exigir capability e derivar a classe**: mudaria a assinatura de um helper usado por vários fluxos e todos os consumidores precisariam fornecer capability. Não há contrato aprovado para essa migração; a função ainda recebe `classification` do caller.
- **Novo `capability-policy.cjs`**: não criado para não duplicar `CAPABILITY_POLICIES` + matriz de classificação antes de o schema ser aprovado.
- **`policyVersion`**: mantido `b6/1`; não há nova versão ou migração aprovada (`1.0.0` no exemplo da página não é decisão).
- **`maximumClassification` e `routePolicyEnabled`**: não definidos/aprovados; `routePolicyEnabled` não foi ligado.
- **`evaluateDestination` sem finalidade**: permanece como avaliador classe × destino; não foi substituído pelo avaliador finalidade × destino no registro.
- **Adaptadores reais, integração runtime e prova de todas as saídas**: dependem de B7/runtime e de harness Playwright; permanecem `NOT RUN`.
- **Trilha detalhada de rejeição/conflito/incidente e invalidação de aprovação**: C16 continua parcial; falta schema aprovado.
- **Revisor humano, assinatura, data de aprovação e commit servido verificado**: não existem; a página continua não aprovada.
- **Semântica operacional de `attachment` vs `export` e retenção/owners**: fora do escopo declarado desta página (C15/Q8/Q9).

Validação após a rodada: suíte completa **349 testes, 349 pass, 0 fail**; `node --check`, `npm run code:syntax` e `git diff --check` OK. Nenhum `PASS` contratual.

## Rodada consolidada de correções (10/12/2026)

Corrigido:

- `e2e/helpers/policy-vocabulary.cjs`: vocabulário e matriz classe×destino centralizados; `classification.cjs`, `versions.cjs` e `sanitize.cjs` reutilizam a mesma fonte.
- `sanitizeForDestination` valida `purpose`, `destination` e `policyVersion`; bloqueia destino negado pela matriz; expõe `destinationDecision` e não sela resultado negado.
- `record.exportA11yRecord` exige `record` exatamente igual a `sanitized.value`; falha de sanitização vira `publication_denied`, não erro de shape.
- `toA11yRecord` preserva `cleanupWarning` em `warnings` e mantém `cleanupError` separado.
- `sanitizeValue` converte `Map`/`Set` com sanitização (chaves sensíveis continuam redigidas); `safeStack` remove paths temporários e do Termux `usr`.
- Toda escrita de `qa-session.json` passa por `secureSessionFile` (`0600`); symlink é recusado.
- Retenção classifica `test-results`, `playwright-report`, `reports/html`, imagens, traces e ZIP como `BRUTO-PRIVADO` (7d), preserva `publicado`/`proveniência`/`backup`, e ignora estado operacional também no CLI.
- `--strict` do relatório reprova `CLEANUP_WARNING`, não só `BLOCKED`.
- Gate reutiliza `evaluatePurposeDestination`; condicionais exigem requisitos demonstráveis; aliases de destino rejeitados; capability é obrigatória; finalidade canônica é usada na trilha.
- Workflow não tem mais ramo morto de `pull_request`.

Evidência local: A11Y **198/198**; CDP/scripts/relatórios/helpers **60/60**; segurança isolada **95/95** com `--test-concurrency=1`, mas instável (`FLAKY`) sob concorrência da suíte completa. Nenhum `PASS` contratual.

Não corrigido:

- captura/sanitização de screenshots, traces e HTML do Playwright;
- agenda, limite de tamanho, backups verificados e versão formal da política de retenção;
- schema completo de `CAPABILITY_POLICIES`, `maximumClassification` e `routePolicyEnabled`;
- incidente, invalidação/histórico de aprovação e conteúdo aprovado do policy registry;
- matriz operacional Q12 completa;
- evidência de CI para o HEAD atual e runtime A11Y/B7 (`NOT RUN`);
- decisões de produto sobre patrimônio, score, saldo negativo, aportes e máscara monetária.

Motivo: dependem de decisão humana, schema não aprovado, artefato de runtime ou execução CI; não foram inferidos.

## Fechamento de artefatos e estabilidade (10/12/2026)

- Playwright: `trace: off`, `screenshot: off`, `video: off`; reporter HTML removido. O JSON bruto passa a ser gravado em `e2e/.artifacts/raw/results.json`; `generate-report` lê esse bruto e grava o derivado sanitizado em `e2e/reports/results.json`.
- `global-setup`: diretórios de estado, artefatos, JSON bruto e relatórios são criados com permissão `0700`.
- Segurança passa a executar com `--test-concurrency=1` no `package.json` e no workflow; 95/95 isoladamente. Isso elimina a flakiness observada sob concorrência.
- Validação por grupos: A11Y **198/198**, CDP/scripts/relatórios/helpers **60/60**, segurança serial **95/95**; total **353/353** em execuções separadas. Nenhum `PASS` contratual.
- Permanecem sem correção por dependerem de decisão/aprovação/runtime: agenda, limite, backups e versão formal da retenção; schema completo de capability e `maximumClassification`; `routePolicyEnabled`; incidente/invalidação/histórico de aprovação; policy registry aprovado; matriz Q12; CI do HEAD; runtime A11Y/B7; decisões de produto; revisão independente e aceite humano.

## Implementação das aprovações de 10/12/2026 (C01/C07/C08/C15/C16)

Implementado:

- `policy-vocabulary.cjs`: `CAPABILITY_POLICIES.collectAccessibility` agora carrega `purposes` (`record`, `error-summary`, `evidence-manifest`, `report`), `destinationsByPurpose` (`memory-only`/`local-private`; `report` só `local-private`), `maximumClassification: C2` e `routePolicyEnabled: false`. `ci-cache`, `log`, `attachment`, `export` e `public` ficam fora da capability.
- `policy-vocabulary.cjs`: `POLICY_REGISTRY[b6/1]` com status, owner, justificativa, vigência, capabilities, destinos, classes, teto e evidências de revisão. Registry contém somente a política C07 aprovada; publicação/exportação negadas.
- `classification.cjs`: `capabilityPolicyDecision()` aplica finalidade, destino e teto de classe; `assertContext()` não aceita mais capability ausente ou `*`; `evaluatePurposeDestination()` aplica a política da capability quando recebe `capability`.
- `publication-gate.cjs`: consulta o registry ativo e aplica a política da capability antes de autorizar; exportação/publicação de `collectAccessibility` são negadas.
- `request-contract.cjs`: reutiliza a mesma `CAPABILITY_POLICIES`, sem segunda definição.
- `evidence.cjs`: metadados C08 opacos e allowlisted (`mediaType`, `schemaVersion`, `classification`, `purpose`, `destination`, `policyVersion`, `createdAt`, `expiresAt`); valores inválidos são recusados; exportação continua sem caminho/nome.
- `retention.cjs`: `B6-RETENTION-1.0.0`, `10 MiB` por artefato e `50 MiB` agregados; `global-teardown` verifica os limites e registra `CLEANUP_WARNING` quando excedidos.

Validação local após a rodada (execuções separadas, sem run integral única): A11Y **202/202**; CDP/helpers/scripts/relatórios/oráculos **212/212**; segurança serial **95/95**. `node --check` OK nos arquivos alterados. Nenhum `PASS` contratual.

Não corrigido nesta rodada:

- C10: política de coleta de artefatos além das capturas já desabilitadas (`trace`/`screenshot`/`video` off e HTML reporter removido); inspeção integral do conteúdo final ainda pendente.
- C14: máquina de estados operacional de incidente/exceção e integração com revogação de autorização.
- C15: agenda diária externa, propagação/expurgo de backups e restauração segura.
- C16: vínculo completo da autorização a digest/capability/finalidade/audiência/classe/schema/validade e histórico de invalidação.
- C13: CI verde no HEAD; runtime A11Y/B7 `NOT RUN`; revisão independente e aceite humano pendentes.

## Rodada C02–C16 (10/12/2026)

Implementado:

- C02: pseudonimização mantém mapa bruto→pseudônimo e conjunto de pseudônimos emitidos; só um pseudônimo realmente emitido é idempotente, chaves plurais (`requestIds`) são tratadas e colisão falha fechado.
- C06/C10: evidência de console passa a ser anexada como JSON estruturado; o gerador de relatório filtra anexos por `artifact-policy.cjs`, aceitando somente JSON derivado e descartando imagem, vídeo, HTML, trace, dump, binário e payload bruto.
- C09: `discardSessionFile` recusa symlink e não remove o alvo; ausência continua `AUSENTE` e falha continua `FALHA`.
- C10: nova política de artefatos coletáveis com testes de MIME, nome proibido e fail-closed.
- C14: máquina de incidente com ordem obrigatória, evidência, revogação, revalidação independente e encerramento; exceções exigem três identidades distintas, validade, escopo, justificativa, evidência e rollback; rejeição/conflito são terminais.
- C15: plano de indisponibilidade/expiração de backups e filtro de restauração que nunca reintroduz artefato expirado.
- C16: autorização vinculada a digest do artefato, capability, finalidade, classificação, destino, política, schema quando presente, audiência quando presente, validade e estado de incidente/revogação.

Validação local após a rodada: A11Y **210/210**; helpers/relatórios **19/19**; segurança serial **95/95**; `npm run code:syntax` OK. Execuções separadas, sem run integral única e sem `PASS` contratual.

Ainda pendente/limitado:

- C03: registrar transformações/omissões exigiria mudança de schema persistido, sujeita a aprovação; validação atual cobre shape, sanitização e projeção.
- C04/C05/C11: prova universal por todos os tipos/destinos e inspeção integral de anexos continua limitada.
- C12: falta teste integrado de teardown real com falha forçada e bloqueio downstream.
- C15: agenda diária externa e expurgo efetivo do backup dependem de infraestrutura operacional.
- C13: sem CI verde no HEAD; runtime A11Y/B7 `NOT RUN`; revisão independente e aceite humano pendentes.

## C03 — decisão de implementação (10/12/2026)

Decisão: **não alterar o schema persistido**. As transformações/omissões do registro são expostas por um manifesto em memória, anexado como propriedade simbólica não enumerável (`getMinimizationManifest`). O manifesto contém somente nomes canônicos de campo, ação e motivo; nunca valores, caminhos físicos ou conteúdo removido.

Motivo: registrar a trilha de forma persistida exigiria novo campo de schema e poderia reintroduzir informação sensível por metadado. A forma em memória atende à auditoria da execução sem ampliar o contrato exportável.

Cobertura: `target.url`, `target.reference`, `target.scope`, `scenario.description`, `scenario.interactions`, `profile`, `accessibility`, `provenance`, `operationError`, `cleanupError`, `warnings`, `cleanup` e `artifacts`.

Validação local após a decisão: A11Y **211/211**; helpers/relatórios **19/19**; segurança serial **95/95**; `code:syntax` OK. Nenhum `PASS` contratual.

Permanecem: persistência do manifesto (se aprovada), prova universal C04/C05/C11, teste integrado de teardown C12, CI verde C13, runtime A11Y/B7, revisão independente e aceite humano.

## C12 — teardown testável (10/12/2026)

`global-teardown.cjs` passou a expor `teardownArtifacts({ root, agora })`, que aplica retenção às raízes de artefatos/relatórios, verifica limites e devolve avisos sem engolir falhas. Novo teste integrado cobre remoção de expirados, preservação de `last-run.json` e classificação de HTML como bruto.

Contagem atualizada após este teste: A11Y **211/211**; helpers/relatórios **20/20**; segurança serial **95/95** (a seção C03 anterior registrou 19 antes deste teste). `code:syntax` OK. Nenhum `PASS` contratual.

Permanecem: C04 (prova universal limitada a testes/fuzz; runtime pendente), C13 (CI no HEAD), runtime A11Y/B7, revisão independente e aceite humano.

## C04 — endurecimento da sanitização (10/12/2026)

Implementado:

- `sanitizeText`: remoção de blocos PEM de chave privada; credenciais após esquemas `Basic`/`Digest`/`Negotiate`/`NTLM`; atribuições com separador codificado (`%3D`, `%3A`, entidades HTML); chaves AWS, GitHub, Slack, Stripe e OAuth `ya29.`.
- `sanitizeValue`: chaves de objetos passam por `sanitizeText` antes de serem expostas, com colisão resolvida sem sobrescrever campos.
- Testes adversariais: segredo em chave de objeto, bloco PEM, esquema de autorização, token de nuvem, atribuição codificada, determinismo/idempotência e matriz exaustiva classe×destino de `sanitizeForDestination`.

Validação local: A11Y **215/215**; helpers/relatórios **20/20**; segurança serial **95/95**; `code:syntax` OK. Execuções separadas, sem run integral única e sem `PASS` contratual.

Limitação: a prova é estática/testes; runtime A11Y/B7 continua `NOT RUN` e C13 continua sem CI verde no HEAD.

## C13 — execução de CI em 10/12/2026

- Commit desta sessão: `7100d3a2` (`fix(e2e): harden B6 privacy, retention and authorization`), enviado para `origin/feat/code-accessibility`.
- Workflow: `C.O.D.E. E2E`, run `48603565074`, URL `https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/48603565074`.
- Etapas da B6 observadas como aprovadas no log: Sintaxe, Oracles, Garantias de segurança, Testes A11Y e Cache/relatório.
- Resultado do workflow: `failure` na etapa “Suítes E2E”.
- Resultado da suíte E2E: 105 passed, 1 failed (Caixinhas — exclusão após reload), 1 flaky (Metas — seletor de ícone) e 1 did not run.
- Interpretação: a falha é da suíte E2E do aplicativo, fora do escopo B6, e não foi introduzida por esta rodada; o mesmo par já apareceu na run anterior.
- **C13 NÃO está concluída**: CI verde no HEAD é requisito e não foi obtido. Nenhum `PASS` contratual.
- Próximo passo possível: corrigir os dois cenários E2E do app em tarefa separada e reexecutar o workflow; isso está fora da B6.

## Reconciliação pós-revisão independente (10/12/2026)

> Registros anteriores desta página são históricos. Esta seção descreve o estado vigente desta rodada corretiva e não concede `PASS` final, aprovação independente ou aceite humano.

### Achados

| Achado | Situação inicial reproduzida | Correção | Testes locais | Resultado |
|---|---|---|---|---|
| 01 — C05/C10 | `artifact-policy` aceitava JSON só por MIME/nome, sem validar conteúdo | Parse JSON + classificação recursiva + teto C2 + sanitização estrutural + limites; anexos recusados são removidos do relatório | `artifact-policy.test.cjs`: 9/9; `generate-report.test.cjs`: 2/2 | CORRIGIDO E VERIFICADO localmente |
| 02 — C01/C07 | capability validada de forma pontual; `outputTypes` ausente; sanitização sem capability | `CAPABILITY_POLICIES.outputTypes`; `sanitizeForDestination` exige capability e deriva outputType; gate cruza capability/outputType; wildcard/ausente/desconhecida negados | A11Y completo: 221/221 | CORRIGIDO E VERIFICADO localmente |
| 03 — C14 | aprovação de exceção não exigia parecer formal; validade expirada não era recusada na solicitação | Parecer imutável do revisor, exigido antes da aprovação; validação ISO e de expiração | `incident.test.cjs`: 8/8 | CORRIGIDO E VERIFICADO localmente |
| 04 — C15 | havia plano de expiração, mas não executor de backup | `applyBackupRetention` com confirmação obrigatória, idempotência, falha explícita e `CLEANUP_WARNING` | `retention.test.cjs`: 13/13 | PARCIAL: executor implementado; agenda diária/armazenamento externo pendentes |
| 05 — C16 | autorização não exigia `contractVersion`/`schemaVersion` do artefato | Vínculo obrigatório quando aplicável; ausência e divergência negam; audiência validada | `publication-gate.test.cjs`: 16/16 | CORRIGIDO E VERIFICADO localmente |
| 06 — C08 | metadados allowlisted aceitavam strings livres | MIME em vocabulário fechado; schema no registry; limite de tamanho; rejeição de formatos inválidos | `evidence.test.cjs`: 12/12 | CORRIGIDO E VERIFICADO localmente |

### Estado de C01–C16

| Gate | Estado vigente |
|---|---|
| C01 | implementado e testado; revisão independente pendente |
| C02 | parcial |
| C03 | parcial: manifesto em memória |
| C04 | parcial: testes estáticos/adversariais; runtime é B7 |
| C05 | parcial |
| C06 | parcial |
| C07 | implementado no escopo aprovado; revisão independente pendente |
| C08 | parcial |
| C09 | parcial |
| C10 | parcial |
| C11 | parcial |
| C12 | parcial |
| C13 | satisfeita em `acfb9bbc` (run `48677377559`) e no HEAD `b4078087` (run `48687683030`); próximo HEAD exige nova execução |
| C14 | parcial: máquina de exceção/incidente; integração com revogação de autorização pendente |
| C15 | parcial: executor, limites, agenda e contrato de storage prontos; agendador real e storage externo pendentes |
| C16 | parcial: vínculo de versões; histórico de invalidação/incidente pendente |

### Evidências desta rodada

Commits locais desta sessão: `ec1d6f6c`, `2fa2cbbc`, `ecd3c689`, `5a13b9b2`, `e0ab8066`, `f111b04e`.

Execuções locais finais: A11Y **221/221**; helpers/relatórios **29/29**; segurança serial **95/95**; `code:syntax` OK. Execuções separadas, sem run integral única. Evidência de CI desta rodada será registrada no Notion após a execução.

Runtime A11Y pertence à **B7** e permanece `NOT RUN` nesta fase.

## C15 — ponto de entrada diário (11/12/2026)

> Registro vigente desta atualização. Não concede `PASS` final, aprovação independente ou aceite humano.

Implementado em `e2e/helpers/retention.cjs`:

- `utcDay(agora)` produz a chave UTC do dia; timestamp inválido é recusado.
- `storageExternoValido(storage)` exige `listBackups()` e `removeBackup()`; ausência ou interface parcial falha fechado.
- `runDailyRetention({ agora, raizes, storage, ignorar, dryRun })` executa retenção local, verifica limites e aplica `applyBackupRetention` ao storage injetado. Não persiste estado nem cria novo schema: a idempotência decorre da exclusão verificada. `day` é apenas a chave UTC informativa do relatório; a execução não a utiliza para autorizar ou bloquear reaplicação.
- `executionStatus` usa somente `completed`, `incomplete`, `failed` ou `rejected`. `incomplete` quando há dry-run, storage ausente ou limite excedido; `failed` quando há falha de listagem/descarte; `rejected` para entradas inválidas. `cleanupState` é `CLEANUP_WARNING` quando há aviso. Nenhum resultado é `PASS` contratual.
- CLI `node e2e/helpers/retention.cjs --daily [--apply]` imprime o relatório JSON; `executionStatus: failed` define `exitCode 1`. Sem `--apply` nada é apagado.

O teardown por execução (`global-teardown.cjs`) permanece como caminho separado; não foi duplicado nem substituído.

Auditoria técnica independente (somente leitura) encontrou seis pontos, todos tratados nesta seção: A1 raiz inexistente virava `completed` (agora `rejected`); A2 `listarArquivos` lançava em `EACCES` (agora aviso + `failed`); A3 `utcDay(null/false)` aceitava 1970-01-01 (agora recusado); A4 descrição imprecisa da idempotência (texto corrigido); A5 retornos `rejected` sem `limits` (agora `limits: null`); A6 erro sem `message` virava `"undefined"` (agora mensagem legível).

Segunda auditoria verificou A1–A5 como corrigidos e apontou um residual de A6 (`throw undefined` produzia a string `"undefined"`) e um comentário desatualizado sobre a chave do dia; ambos corrigidos, com caso de teste adicional.

Validação local: `retention.test.cjs` **28/28**; helpers/relatórios **44/44**; A11Y **221/221**; segurança serial **95/95**; `code:syntax` OK. CLI `--daily` em modo dry-run reportou `executionStatus: incomplete` e `CLEANUP_WARNING` — coerente com a ausência de storage externo neste ambiente.

Reutilização da infraestrutura existente (11/12/2026): antes de criar qualquer estrutura nova, verificou-se que `global-teardown.cjs` já aplica a retenção local em cada execução, `.github/workflows/c4-r26.yml` já publica evidências com `upload-artifact` e `retention-days: 14` (dentro do limite Q8 de 30 dias), e os workflows `eol-check.yml` e `model-failed-alert.yml` já possuem `schedule`. Um workflow diário próprio e um adaptador de storage foram criados durante a investigação e **removidos** por violarem a diretriz de reutilizar primeiro; nenhum workflow existente foi alterado. `runDailyRetention` permanece como ponto de entrada programático opcional, sem agendador novo.

Correção adicional em `planBackupExpiry`: backup com `origemExpiradaEm` no futuro permanece `disponivel: true`; antes era marcado como indisponível antes da expiração da origem. Caso de teste adicionado.

Ainda pendente para conclusão operacional da C15: evidência de execução diária contínua e de que a retenção de 14 dias dos artifacts atende integralmente à política no ambiente real. Nenhum agendador ou storage externo foi criado nesta rodada; a infraestrutura existente é a fonte de verdade. Runtime A11Y pertence à B7 e segue `NOT RUN`.

## Conformidade documental e centralização de helpers (11/12/2026)

> Registro vigente desta atualização. Não concede `PASS` final, aprovação independente ou aceite humano.

Achados da auditoria de conformidade do A11Y e correções:

- `A11Y-01`: `e2e/a11y/docs/README.md` fixava "198 testes" como estado atual. Agora declara snapshot datado (222 após esta rodada) e aponta o registro como fonte vigente.
- `A11Y-02`: o cabeçalho deste registro tratava decisões de 08/12 como estado atual. Agora marca essas linhas como históricas e aponta a seção vigente.
- `A11Y-03`: lista de transições proibidas no README reescrita com rótulo explícito, sem `PASS` solto no fim.
- `A11Y-04`: `SAFE_TOKEN`/`isSafeToken` centralizado em `core/shared.cjs`, consumido por `record.cjs`, `errors.cjs` e `publication-gate.cjs`; `request-contract.cjs` importa `isObject`/`isNonEmptyString` de `shared.cjs`.
- `A11Y-05`: o digest do gate passou a usar serialização canônica (chaves ordenadas, ordem de array preservada) em vez de `JSON.stringify`; novo teste prova que a ordem de chaves não muda a decisão e que digest divergente continua negando.

Validação local: A11Y **222/222**; helpers/relatórios **44/44**; `node --check` OK nos arquivos alterados. Runtime A11Y/B7 segue `NOT RUN`; nenhum `PASS` contratual.

## Schemas por outputType, ciclo de vida da autorização e CI dedicada (11/12/2026)

> Registro vigente desta atualização. Não concede `PASS` final, aprovação independente ou aceite humano.

- `C05/C10`: novo `core/artifact-contract.cjs` fecha o schema semântico por `outputType` por composição: `a11y-record` delega ao contrato canônico do registro; `error-summary`, `evidence-manifest` e `derived-report` têm campos, tipos, enums, limites e objetos aninhados validados; campo desconhecido, tipo inválido ou enum fora do contrato é recusado. `assertOutputTypeFor` vincula `outputType` à capability/finalidade da política aprovada. `exportA11yRecord` aplica o contrato antes do gate.
- `C14/Q12`: `decideException()` revalida `expiresAt` imediatamente antes da aprovação; exceção vencida entre pedido e decisão é definitivamente inválida e não pode ser reativada.
- `C16`: novo `core/authorization-ledger.cjs` registra o ciclo de vida da autorização (emissão, expiração, revogação, incidente) e consome o gate puro com verificação imediatamente antes do uso e marcação atômica (sem `await` entre checagem e consumo), impedindo replay e dupla aprovação. O gate aceita `now` injetável (default `Date.now()`), permitindo revalidação determinística no instante da decisão.
- `C13`: novo workflow dedicado `.github/workflows/a11y.yml` (sem browser, sem segredos, sem dependências externas) executa `node --check` dos `.cjs` do A11Y, a suíte de contrato A11Y e a camada de helpers/relatórios. O workflow C.O.D.E. E2E permanece inalterado.

Validação local: A11Y **237/237**; helpers/relatórios **44/44**; `node --check` OK. Runtime A11Y/B7 segue `NOT RUN`; nenhum `PASS` contratual.

Evidência de CI desta rodada: workflow `C.O.D.E. A11Y` (`.github/workflows/a11y.yml`), run `48812885536`, concluída com sucesso em `b196a10d` (11/12/2026): sintaxe dos `.cjs`, suíte A11Y e helpers/relatórios aprovados. A satisfação de C13 continua limitada a este commit; novo HEAD exige nova execução.

## Etapa 3.3 — C05/C10: produtores, consumidores e vínculo com a política (11/12/2026)

> Registro local desta etapa. Não concede `PASS` contratual.

- **Fluxo real mapeado:** `a11y-record` é o único tipo com produtor (`toA11yRecord`) e consumidor (`serializeA11yRecord`/`exportA11yRecord`). `error-summary`, `evidence-manifest` e `derived-report` não têm produtor nem consumidor no repositório; não foi criado produtor artificial.
- **Aplicação do schema:** `artifact-contract.cjs` é aplicado em `record.exportA11yRecord`; `serializeA11yRecord` reutiliza `assertRecordShape`. Os demais tipos são validados por contrato e testes, sem fluxo operacional.
- **Lacuna corrigida:** os schemas validavam campos isolados, mas não vinculavam `capability` × `purpose` × `destination` × `classification` à política central. `assertPolicyBinding` agora reutiliza `evaluatePurposeDestination` (sem duplicar regras) e nega combinações proibidas; `classification` passou a ser obrigatório no manifesto e no relatório derivado.
- **Testes:** `artifact-contract.test.cjs` 9/9 (campos obrigatórios, cardinalidade, enum, tipo, aninhamento, vínculo com a política). A11Y **239/239**; helpers/relatórios **45/45**; segurança serial **95/95**; `code:syntax` OK.
- **Limitações:** prova universal de formatos e runtime A11Y/B7 seguem `NOT RUN`; revisão independente e aceite humano pendentes.
- **Situação:** C05 `PARCIAL`; C10 `PARCIAL`.

## Publicação do relatório C.O.D.E. E2E liberada (11/12/2026)

> Registro vigente desta atualização. Não concede `PASS` contratual.

- **Motivo:** a contenção que suspendia a publicação foi encerrada por solicitação do proprietário; a sanitização fail-closed do gerador é pré-requisito.
- **Workflow:** `code-e2e.yml` publica com `actions/upload-artifact` v6.0.0 pinado por SHA (`b7c566a7…`), somente `e2e/reports/results.json` e `e2e/reports/CODE-relatorio-*.md`, retenção de 14 dias. Bruto, sessão/identidade, forense, configuração local e dependências não são publicados.
- **Teste de segurança:** valida caminhos allowlisted, pin, retenção ≤ 30 dias, upload único e nome do passo, com cenários de mutação (sem proibição genérica de publicação).
- **Evidência real:** run `48827734200` (`workflow_dispatch`, HEAD `5cff20fd`, `success`); artefato `code-e2e-report-48827734200-1` baixado e inspecionado: exatamente 2 arquivos, sem JWT/chave Google/Bearer/chave privada; 24 e-mails no JSON e 1 no MD, todos mascarados.
- **Commits:** `0e94661f` (relatório A11Y minimizado), `5cff20fd` (publicação E2E restrita).
- **Limitações:** a inspeção é da amostra publicada nesta run; conteúdo autenticado e demais páginas seguem cobertos apenas pela suíte E2E existente.

## Etapa 3.5 — auditoria transversal C02/C04/C06/C08/C09/C11/C12 (11/12/2026)

> Registro vigente desta atualização. Não concede `PASS` contratual.

- `C02` **PARCIAL** — pseudonimização HMAC por processo aplicada em Core/erros/registro e coberta por testes; não há prova de cobertura de todos os identificadores possíveis.
- `C04` **PARCIAL** — `sanitizeText`/`sanitizeValue` adversariais + fuzz determinístico (100 seeds); prova universal de formatos/codificações é inviável por teste.
- `C06` **PARCIAL** — console-watch sanitiza mensagens/URLs e re-sanitiza no anexo; headers e corpos de resposta não são capturados por decisão de minimização; integração real depende de runtime.
- `C08` **PARCIAL** — metadados allowlisted, IDs opacos e digest sha256 testados; sem produtor/consumidor de produção além dos testes.
- `C09` **PARCIAL** — permissão 0600 verificada, symlink recusado, descarte verificado e testado; integração de teardown real não exercitada neste ambiente.
- `C11` **PARCIAL** — contrato central `isSensitiveKey` agora com teste direto (chaves sensíveis, caso/formato e benignas); falsos negativos em texto livre não podem ser provados universalmente.
- `C12` **PARCIAL** — `teardownArtifacts` com retenção, limites, avisos e teste integrado; execução real do teardown e falhas parciais no fluxo completo permanecem não verificadas.
- Nenhuma lacuna de código executável nova foi confirmada nesta etapa além do contrato C11 testado; as demais dependem de runtime externo, prova universal impossível ou decisão humana.
- Testes: A11Y **250/250**; `code:syntax` OK.

## Evidência operacional de sessão e limpeza (11/12/2026)

> Registro vigente desta atualização. Não concede `PASS` contratual.

Log da run `48840355049` (C.O.D.E. E2E, commit `53dd70cb`):
- `[C.O.D.E.] descarte da sessão do navegador (qa-session.json): REMOVIDO` — exercita `discardSessionFile` no teardown real.
- `cleanup | created=SIM | firestore=OK | auth=OK` — limpeza da conta efêmera confirmada no fluxo real.

Isso comprova a integração de `C09`/`C12` no caminho executado (não apenas em teste isolado), mas não encerra os gates: artefatos binários fora do fluxo automático e prova universal de inspeção continuam pendentes. Runtime A11Y/B7 segue `NOT RUN` no Termux.

## Ressalva de autoridade e estado atual (11/12/2026)

> Registro vigente desta atualização. Não concede `PASS` contratual.

- As aprovações de 10/12 registradas como "por delegação explícita do proprietário" não têm, nas fontes documentais disponíveis, a mensagem ou registro literal da delegação. Até que o proprietário a apresente, devem ser lidas como **proposta técnica aprovada pelo assistente**, não como decisão humana definitiva. Nenhuma decisão Q1–Q12 é reaberta por esta ressalva.
- Sessão local `qa-session.json` descartada pelo mecanismo existente (`discardSessionFile`): resultado `REMOVIDO`; arquivo ausente em 11/12/2026.
- Contagem A11Y: **259/259** (snapshot datado daquele momento; a seção de revisão por subagentes, posterior, registra **266/266**).
- Evidência operacional anterior (run `48840355049`): `qa-session.json: REMOVIDO` e `cleanup | firestore=OK | auth=OK`.

## Decisões do proprietário (11/12/2026) e compatibilidade com o código

> Registro vigente. As decisões abaixo são do proprietário; elas não equivalem a implementação, comprovação ou aprovação final. Nenhum `PASS` contratual.

### Decisões

| Pendência | Decisão |
|---|---|
| C03 | Aprovar schema JSON versionado, mínimo e determinístico para o manifesto; reutilizar identificadores/proveniência existentes; não duplicar dados nem persistir informação sensível desnecessária. |
| C15 | Manter Q8. Não simular agendador/storage. Pendente até infraestrutura real e evidência. |
| C07/C10 | Armazenamento por execução em diretório próprio isolado por `runId`; manifesto e resumo axe com referências rastreáveis entre si; artefatos fora do código-fonte. |
| P07 | Não adicionar `@axe-core/playwright`; manter axe-core 4.14.1. |
| Revisão | Exigir terceiro independente. |
| Aceite | Obrigatório; não declarar em nome do proprietário. |
| Documentação | Reconciliar Notion, GitHub, contrato e evidências, preservando histórico. |

### Compatibilidade verificada no código atual

| Decisão | Estado atual | Compatível? | Mudança necessária / observação |
|---|---|---|---|
| C03 | Manifesto em memória (símbolo não enumerável em `record.cjs`); `RECORD_FIELDS` fechado; nenhuma persistência. | Sim, por artefato separado. | Criar schema versionado + validador + gravador. Persistir como JSON separado no diretório da execução evita alterar o registro fechado. `versions.CHANGE_CLASSIFICATION.optional_field = additive` se um dia entrar no registro. |
| C15 | `runDailyRetention` existe; sem agendador/storage reais. | Sim. | Nada a implementar sem infraestrutura. |
| C07/C10 | Runtime grava em caminho escolhido pelo chamador (`--json-out`/`--md-out`); resumo axe do E2E é C5 e descartado; E2E publica só o relatório sanitizado. | Parcial. | Criar store por `runId` sob `e2e/.artifacts/a11y/<runId>/` (a retenção classifica como `DERIVADO-LOCAL`, 30d, se não houver subpasta `raw/` nem HTML/imagem). Referências cruzadas com SHA-256. Upload do diretório como artifact do GitHub não estava mapeado no vocabulário C07/C10. **Correção posterior (11/12/2026):** o proprietário autorizou o destino físico; o upload foi implementado em `7786bf2c` com caminho restrito ao diretório da execução, action pinada e retenção de 30 dias. Os 180 dias valiam para a classe local `PROVENIENCIA` (hoje 30d, 12/12/2026). |
| P07 | Usa `axe-core` diretamente; `@axe-core/playwright` não instalado. | Sim. | Nenhuma. |
| Revisão/aceite | Pendentes. | Não aplicável a código. | Processo humano. |

### Compatibilidade de retenção

`classeDoCaminho` (`retention.cjs`) classifica por subpasta: `raw/`, `bruto/`, `test-results/`, `playwright-report/`, `reports/html/`, ZIP/imagem/HTML → `BRUTO-PRIVADO` (7d); `backup/` → `BACKUP`; `publicado/` → `PUBLICAVEL-SANITIZADO`; `proveniencia/` → `PROVENIENCIA` (180d na época; hoje 30d); demais → `DERIVADO-LOCAL` (30d). O diretório proposto (`a11y/<runId>/` com JSON) cai em `DERIVADO-LOCAL`. O manifesto só seria `PROVENIENCIA` se armazenado em subpasta `proveniencia/`; essa atribuição precisa de decisão.

### Itens aguardando confirmação (não implementar por suposição)

1. O manifesto é artefato separado (proposta) ou campo opcional do registro B5?
2. Retenção do manifesto (questão de 11/12/2026): `DERIVADO-LOCAL` (30d) ou `PROVENIENCIA` (então 180d; decidido 30d em 12/12/2026)?
3. O diretório por execução deve ser enviado como artifact do GitHub no CI? Se sim, o destino físico precisa ser mapeado na matriz C07/C10.

## Aceite humano (11/12/2026)

> Registro atribuído. Não concede `PASS` contratual.

- O proprietário declarou: "o aceite humano, considere como aceito" (11/12/2026), no escopo do estado técnico consolidado até o limite do ambiente.
- Registro com atribuição: é uma declaração do proprietário, não uma conclusão do agente.
- A revisão independente por terceiro **permanece pendente** e não foi dispensada por esta declaração.
- Permanecem bloqueados: C15 operacional (infraestrutura externa) e C03 (decisão de schema já registrada, implementação parcial).

## Revisão por subagentes aceita pelo proprietário (11/12/2026)

> Registro vigente. Não concede `PASS` contratual.

- O proprietário aceitou subagentes como revisão independente (11/12/2026). Duas revisões read-only do intervalo `df19bb01..HEAD` foram executadas: código (**APROVADA COM RESSALVAS**) e documentação (**PARCIAL**). São subagentes do OpenCode, não terceiros externos; a aceitação é do proprietário.
- **Corrigido nesta rodada:** liberação falsa de ownership quando o launch falha (nenhum registro é fabricado); segundo erro de `close` composto em vez de descartado; o manifesto do store agora registra `executionStatus`, `operationError`, `cleanupError` e `CLEANUP_WARNING`; documentação de ownership, gate, multiaba e C15 reconciliada.
- **Registrado para decisão (não alterado):** contraste nos demais temas claros (layout, outra branch); `Core` pode retornar `completed` com `accessibility: null` sem erro (ambiguidade pré-existente de contrato); referência resumo→manifesto sem hash (circular por natureza); atribuição de contagem histórica a commit posterior.
- Contagem vigente: **266/266** (o registro anterior citava 259 como snapshot daquele momento).

## Reconciliação C07/C10, C03 e status (11/12/2026)

> Registro vigente. Não concede `PASS` contratual.

- `C07/C10`: exceção delimitada registrada no `POLICY_REGISTRY` (`github-actions-artifact`, somente `proveniencia/minimization-manifest.json` e `axe-summary.json` da execução A11Y, workflow `a11y.yml`, retenção ≤ 30 dias, autorizada pelo proprietário em 11/12/2026). O vocabulário geral de destinos **não** foi ampliado; `report` continua restrito a `local-private`.
- `C03`: schema `a11y-minimization-manifest/1.0` implementado no store por execução; a persistência em memória dentro do registro B5 permanece conforme decisão anterior.
- `C05/C10`: contratos semânticos por `outputType` fechados; para 3 dos 4 tipos não existe produtor real → `PARCIAL`.
- `C14`: expiração revalidada antes da aprovação; matriz operacional Q12 pendente.
- `C16`: ledger integrado ao gate, com revogação por incidente e consumo único; sem consumidor de produção → `PARCIAL`.
- `C15`: `BLOQUEADO` por infraestrutura externa real.
- Revisão independente externa: `PENDENTE`; a revisão por subagentes não a substitui automaticamente.
- Aceite humano: concedido pelo proprietário em 11/12/2026, distinto das validações que continuam pendentes.

## Fronteira de publicação C07/C10 corrigida (11/12/2026)

> Registro vigente. Não concede `PASS` contratual.

- **Achado (revisão de `f634b011`):** o registry autorizava dois arquivos, mas `a11y.yml` publicava o diretório inteiro `e2e/.artifacts/a11y/`.
- **Correção:** o upload passou a listar somente `e2e/.artifacts/a11y/*/proveniencia/minimization-manifest.json` e `e2e/.artifacts/a11y/*/axe-summary.json`. O passo `verify-run-artifacts.cjs` roda antes e lê a allowlist do próprio registry (sem segunda lista): recusa arquivo extra, arquivo obrigatório ausente e nome de execução inseguro.
- **Testes:** `verify-run-artifacts.test.cjs` 5/5, incluindo terceiro arquivo não autorizado, ausência de um obrigatório e fronteira textual do workflow; A11Y **271/271**.
- **Limite:** o teste unitário prova o verificador e a configuração; a execução real do passo é validada pelo CI.

Evidência da correção (HISTÓRICA — ver retificação de 12/12/2026 abaixo, a run falhou): CI `C.O.D.E. A11Y` run `48909983566` no commit `7193c584` aprovada; artifact `a11y-runtime-48909983566-1` baixado e inspecionado com exatamente `axe-summary.json` e `proveniencia/minimization-manifest.json`, nenhum arquivo adicional.

## Etapa 1 da consolidação B6/B7 (11/12/2026)

> Registro vigente. Não concede `PASS` contratual.

- **Taxonomia auxiliar:** `core/status-taxonomy.cjs` define `IMPLEMENTATION_COMPLETE`, `VALIDATION_PENDING`, `EXTERNAL_DEPENDENCY` e `PRODUCT_FLOW_PENDING`, disjuntos dos estados contratuais (`PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `PARCIAL`, `EM CONFLITO` etc.), com teste que impede substituição do status contratual.
- **Q12 operacional:** `docs/b6/Q12-MATRIZ-OPERACIONAL.md` propõe nove cenários (S01–S09) com os campos obrigatórios, a regra de negação padrão e cinco aprovações humanas ainda pendentes. É proposta para decisão do proprietário, não decisão aprovada.
- **Rastreabilidade:** `docs/b6/RASTREABILIDADE.md` consolida critério → Notion → arquivo GitHub → teste → evidência → estado auxiliar → situação contratual, e formaliza o procedimento permanente de reconciliação.
- **Nada foi reaberto:** C03, C07/C10, ownership, gate, multiaba e violações axe corrigidas permanecem. C15 segue `BLOQUEADO`; C16 segue dependente de fluxo de produto; revisão externa independente segue `PENDENTE`.
- Testes: A11Y **272/272**; helpers/relatórios 45/45; segurança 95/95; `code:syntax` OK.

Correção de registro (11/12/2026): a inspeção do artifact na run `48909983566` comprovou apenas que existiam dois arquivos no diretório, **não** que o upload estava restrito — o workflow modificado ainda não havia sido commitado. O upload restrito e o verificador foram enviados no commit seguinte; a evidência válida é a da nova run.

## Conformidade Q12 executável (12/12/2026)

- `c16-conformance.test.cjs` cobre S01–S09 da matriz Q12 sobre o gate e o ledger reais: **9/9**. O módulo `incident.cjs` não é importado pelo teste (S04/S09 exercitam a revogação por incidente via ledger); a cobertura do módulo de incidente vem de `incident.test.cjs`. Nenhum consumidor de produto foi criado; as decisões Q12 foram tomadas em 13/12/2026 e a validação independente segue pendente. C16 permanece `PARCIAL` (`PRODUCT_FLOW_PENDING`).

## Decisão sobre consumidor do ledger (12/12/2026)

> Registro vigente. Não concede `PASS` contratual.

- **Decisão do proprietário:** aprovar a recomendação de **não criar consumidor artificial** para C16.
- **Fundamento:** a publicação de evidências A11Y já é coberta pela exceção delimitada; autorização humana por execução travaria o CI, e um aprovador automatizado esvaziaria o controle.
- **Consequência:** C16 permanece `PARCIAL` / `PRODUCT_FLOW_PENDING`, com contrato de integração e conformidade Q12 (S01–S09) prontos. O ledger será integrado quando existir um uso real (ex.: restauração de backup fora da janela, dependente da C15).
- Nenhum consumidor fictício foi criado.

Retificação de evidência (12/12/2026): a run `48909983566` terminou em `failure` no job de contrato; não é evidência de sucesso. Evidências válidas: `48908386865` (`f634b011`), `48914309697` (`31853de4`) e `48912247282` (`908b6442`). A linha 555 é histórica.
Contagem: `266/266` era snapshot daquele momento; a execução atual é **281/281** (A11Y) e **59/59** (helpers/relatórios).
Proveniência vigente: **30 dias** (instrução do proprietário, 12/12/2026); menções anteriores a 180 dias são históricas.

## C05/C10 — schema semântico do `a11y-record` implementado (13/12/2026)

**Fato observado:** `assertRecordShape()` em `e2e/a11y/core/record.cjs` passou a validar os objetos aninhados controlados (`execution`, `target`, `viewport`, `scenario`, `profile`), os payloads sanitizados (`accessibility`, `provenance`), os erros operacionais (`operationError`, `cleanupError`), `cleanup`, `artifacts` e `warnings`. `operationError.originalCause` deixou de ser serializado (nenhum consumidor de produção o lê; registrado como `omitted`/`raw-cause-not-projected` no manifesto de minimização).

**Evidência:** suíte A11Y `node --test e2e/a11y/tests/*.test.cjs` → 285/285; 4 testes novos em `record.test.cjs`; sonda dos 16 desvios anteriormente aceitos reproduzida após a correção (0 aceitos, exceto `execution: null` quando `executionStatus === 'rejected'`, coberto por teste). Detalhes em `C05-C10-INVESTIGACAO-SCHEMA-RECORD.md` §9.

**Integração/CI:** commit `5a92fd45a9190ed0c7553d4c05a0fc98bf6a572a` na branch `feat/code-accessibility`; workflow C.O.D.E. A11Y run `49061384002` com `success` no SHA exato (jobs "Contrato A11Y (Node, sem browser)" e "Runtime A11Y (axe + Chromium)" ambos `success`).

**Estado:** implementação, testes locais e CI concluídos; revisão independente e aceite humano continuam pendentes. C05/C10 não são declaradas PASS final.

## Atualização do estado corrente (13/12/2026)

> Registro vigente. Não concede `PASS` contratual, aprovação independente ou aceite humano.

- **Contagens vigentes:** A11Y **294/294** (`node --test e2e/a11y/tests/*.test.cjs`); PERF **97/97** (`node --test e2e/a11y/perf/tests/*.test.cjs`); helpers/relatórios **59/59** (snapshot anterior à mudança desta rodada, que só tocou A11Y/docs); segurança serial **95/95**; `retention.test.cjs` 34/34; `retention-github.test.cjs` 13/13.
- **C05/C10:** schema semântico do `a11y-record` implementado (seção anterior); `originalCause` não é mais serializado. Situação contratual permanece `PARCIAL` (nenhum `PASS` final; a aprovação independente não pode ser declarada pelo agente que implementou).
- **C13:** satisfeita apenas por SHA; o HEAD A11Y `0a815ace` tem CI success (run `49101924401`), mas novo HEAD exige nova execução.
- **Proveniência:** 30 dias (12/12/2026); menções a 180 dias em documentos são históricas.
- **C15:** segue com pendência operacional (execução diária contínua e storage externo não comprovados neste ambiente); o cron só roda na branch padrão.
- **Revisão externa independente:** `PENDENTE`; subagentes de revisão não executam no Termux.
- **Contagens/estados anteriores neste arquivo são históricos**, não o estado atual.

## C05/C10 — correções residuais da revisão independente (13/12/2026)

Os seis achados técnicos da revisão independente foram confirmados no código e corrigidos em `core/record.cjs`:

- **01** `Number.isSafeInteger` para `execution.runAttempt`, `viewport.width` e `viewport.height`.
- **02** `operationError.omitted`: entradas string não vazias ≤ 64 (`RECORD_LIMITS.maxOmittedEntry`).
- **03** `target.scope` exige objeto simples antes da sanitização.
- **04** `target.origin` normalizada (http(s), sem credenciais/path/query/fragmento) e `target.route` como pathname (`/...`, sem `?`/`#`).
- **05** sem coerção `String(...)` em `target.reference`, `record.requestId` e `operationError.requestId`.
- **06** `checkSanitized` aceita somente objetos simples (protótipo `Object.prototype` ou nulo).

Ressalva **C10**: rota mínima adotada (envelope limitado preserva a fronteira: schema do produtor em `adapters/axe-adapter.cjs#toAccessibility`, política de classes em `helpers/sanitize.cjs`/`core/classification.cjs`). Registry por capability (rota B) não foi implementado: exigiria autorização própria. Teto operacional: o produtor não define teto; o registro usa inteiro seguro do JavaScript, sem inventar limite.

Validação: `record.test.cjs` 22/22; suíte A11Y **291/291**; `node --check` OK. Datas documentais corrigidas de 14/12/2026 para 13/12/2026 (a sessão ocorreu em 13/12/2026). Revisão independente e aceite humano seguem pendentes; C05/C10 permanecem `PARCIAL`, sem `PASS` final da B6.

Integração/CI: commit `4af6e5cd8c61ffcb50e7de4bbdf2a31db9ff0288` na branch `feat/code-accessibility`; workflow C.O.D.E. A11Y run `49106107692` concluído com `success` no SHA exato (jobs "Contrato A11Y (Node, sem browser)" e "Runtime A11Y (axe + Chromium)" ambos `success`).

## Reconciliação final B6 (13/12/2026)

> Seção vigente de consolidação. Não concede `PASS` contratual. Registros anteriores permanecem como histórico.

### Três dimensões, sem inferência entre elas

A situação de cada critério é registrada em três dimensões independentes: **implementação** (concluída/parcial/pendente), **validação independente** (pendente/concluída) e **situação contratual** (`PASS`/`FAIL`/`BLOCKED`/`NOT RUN`/`PARCIAL`). Nenhuma dimensão implica a outra.

### Estado consolidado C01–C16 (fonte: `RASTREABILIDADE.md`, seção vigente)

| Critério | Implementação | Validação independente | Contratual |
|---|---|---|---|
| C01 | parcial (classificação/request-contract) | pendente | `PARCIAL` |
| C02 | parcial (pseudonimização implementada) | pendente | `PARCIAL` |
| C03 | concluída no escopo (manifesto versionado no store) | pendente | `PARCIAL` |
| C04 | parcial (sanitização/fuzz) | pendente | `PARCIAL` |
| C05 | concluída no escopo (contrato semântico + correções residuais) | pendente | `PARCIAL` |
| C06 | parcial (console-watch/relatórios) | pendente | `PARCIAL` |
| C07 | concluída no escopo aprovado | pendente | `PARCIAL` |
| C08 | parcial (evidência/modelo) | pendente | `PARCIAL` |
| C09 | parcial (sessão/teardown) | pendente | `PARCIAL` |
| C10 | concluída no escopo de envelope (fronteira documentada; registry por capability não implementado) | pendente | `PARCIAL` |
| C11 | parcial (sanitização/identidade) | pendente | `PARCIAL` |
| C12 | parcial (teardown/retenção) | pendente | `PARCIAL` |
| C13 | concluída por SHA | pendente para novo HEAD | `PARCIAL` (CI success no SHA; novo HEAD exige nova execução) |
| C14 | concluída (incidente/ledger/gate; Q12 decidida em 13/12/2026) | pendente | `PARCIAL` |
| C15 | parcial (executor local; sem agendador/storage externo reais) | pendente | `BLOCKED` (`EXTERNAL_DEPENDENCY`) |
| C16 | concluída no escopo de contrato | pendente (fluxo de produto) | `PARCIAL` (`PRODUCT_FLOW_PENDING`) |

### Q12

As cinco decisões de política foram tomadas pelo proprietário em 13/12/2026 e estão em `docs/b6/Q12-MATRIZ-OPERACIONAL.md` (seção "Decisões do proprietário"). Trechos anteriores que as listam como pendentes são histórico anterior a 13/12/2026. `VALIDATION_PENDING` permanece apenas para a validação independente da implementação.

### Contagens

- Reconferido em 13/12/2026 no HEAD `08eae152`: suíte A11Y completa `node --test e2e/a11y/tests/*.test.cjs` → **294/294** (0 fail).
- A contagem `291/291` da seção "C05/C10 — correções residuais" é um snapshot de um subconjunto daquele momento e não deve ser lida como total vigente; `281/281` e `285/285` são históricos. Contagem de testes é sempre snapshot datado.

### C15 (auditoria de 13/12/2026)

Fatos: `runDailyRetention()` não tem consumidor de produção (só testes e o CLI `retention.cjs --daily`); o CLI nunca recebe storage externo, logo sempre emite "armazenamento externo indisponível" e termina `incomplete`; não existe integração S3/GCS/Firestore Storage; `retention.yml` roda apenas auditoria de leitura e o `cron` só executa na branch padrão `main`; `global-teardown` usa `applyRetention` local em `e2e/.artifacts` e `e2e/reports`. Falhas locais viram `CLEANUP_WARNING` (`retention.cjs:311-314`, `cleanupState` em `:401`); exclusão não verificada é tratada como falha (`:175-188`); arquivo de classe/data inválida é preservado (`:51-53`, `:134-136`, `:159-164`). Os prazos aprovados (7/30/90/30/30 dias) não foram alterados.
Limitação registrada: `EXTERNAL_DEPENDENCY`/`BLOQUEADO` até existir agendador e storage externo reais. Nenhuma infraestrutura fictícia foi criada.

## Revisão adversarial B6 (13/12/2026)

> Executada por subagente auditor separado da implementação, no HEAD `08eae152`. Não é revisão humana independente nem `PASS`. Achados registrados sem correção nesta rodada quando exigem decisão de contrato ou validação em runtime.

Achados **CONFIRMADOS** (arquivo:linha → impacto):
- **F01** `core/errors.cjs:93,97,99`, `core/record.cjs:106-115`: `message`/`originalCause.message`/`stack` podem conter o `requestId` original; só `requestId` é pseudonimizado.
- **F02** `helpers/sanitize.cjs:86-155`: canário em campo de nome benigno atravessa a sanitização; o teste de canário só usa chaves sensíveis.
- **F03** `core/record.cjs:408-411`, `runtime/run-axe.cjs:84`: `--json-out` grava `JSON.stringify(record)` sem `serializeA11yRecord` nem gate.
- **F04** `core/classification.cjs:82`, `core/publication-gate.cjs:208-209`: payload real do adapter (`violations`) cai em `accessibility.free` = C5, que o gate nega; o record real não é exportável com a classificação declarada.
- **F05** `core/artifact-contract.cjs:161-185,193,221-229,268-280`: `error-summary` sem campos de política; `assertPolicyBinding` retorna cedo; `policyVersion` do manifesto validado só por regex e `summary` não reconciliado com `entries`.
- **F06** `core/publication-gate.cjs:99-111`: aprovação com `reviewedAt`/`decidedAt` futuros foi aceita; `revokedAt:0` e `incidentRef:''` ignorados (fail-open).
- **F07** `core/incident.cjs:92-127`, `core/authorization-ledger.cjs:86-96`: decisões Q12 2/3 (validade ≤30 d; revogar só `owner`/`approver`) não têm enforcement no código.
- **F08** `tests/c16-conformance.test.cjs`: não importa `incident.cjs`; alegação "gate, ledger e incidente reais" corrigida nesta rodada.
- **F09** `helpers/policy-vocabulary.cjs:52`: registry afirma aprovação C07 "sob delegação explícita do proprietário", enquanto o registro diz que não há mensagem literal.
- **F10** `runtime/axe-runner.cjs:78`, `runtime/run-axe.cjs:63`: com launch falso falhando, `cleanup:null` e `run-axe` desreferencia `.cleanup.state` → `TypeError` mascara a causa primária.
- **F11** `core/record.cjs:19-34`, `runtime/artifact-store.cjs:96-109`: manifesto não registra pseudonimização de `requestId`, mascaramento de `execution` nem de `target.route`; manifesto persistido sem `policyVersion`.
- **F12** contagens/vocabulário: C15 com 28 testes onde há 34; `retention-async` divergente; estados `COMPROVADO`/`Concedido` fora da taxonomia de `status-taxonomy.cjs`.
- **F13** `helpers/sanitize.cjs:9-14`: e-mail com local de ≤3 caracteres não é mascarado.

Limitações: L01 `originalCause` omitido do record (deliberado; ver manifesto); L02 fuzz sem oráculo de vazamento; L03 reviewer/owner autodeclarados; L04 `planRetention` trata `modificadoEm` ausente como epoch; L05 passos de artefato com `if: always()` publicam evidência mesmo em falha.
Não verificado: NV01 runs/artefatos de CI e runtime não reproduzíveis no Termux; NV02 a atribuição "decisão do proprietário" da Q12 tem como fonte a própria página (mensagem do proprietário registrada na sessão). Não confirmado: NC01 evidência de C13 no HEAD atual não demonstrada (matriz cita SHAs antigos).

Correções aplicadas nesta rodada: F08 (texto da cobertura) e F12 (contagem do retention). Os demais permanecem registrados como pendências técnicas, sem correção sem decisão/validação.

## Correção dos achados da revisão adversarial F01–F13 (13/12/2026)

> Seção vigente. Cada achado termina em um estado próprio: `CORRIGIDO E VALIDADO` (correção local + testes), `LIMITAÇÃO FORMALIZADA` ou `BLOQUEADO POR DEPENDÊNCIA EXTERNA`. Nenhum estado equivale a `PASS` contratual; a validação independente continua separada.

| Achado | Estado | Evidência |
|---|---|---|
| F01 | `CORRIGIDO E VALIDADO` | `core/shared.cjs` ganhou a redação textual `pseudonymizeRequestIdText(Deep)` (mapa de pseudônimos, mínimo de 8 caracteres, aplicada antes de `sanitizeText`/`sanitizeValue` e antes do corte do stack); usada em `core/errors.cjs` (message, causa, secondary, context, stack) e em `core/record.cjs` (`projectOperationError`). Testes: `errors.test.cjs` (2 novos), `core`/`record` sem regressão. |
| F02 | `LIMITAÇÃO FORMALIZADA` | A redação é por forma do valor e nome da chave, não semântica: canário opaco em texto livre sob chave benigna é preservado por desenho. Fronteira fixada em `fuzz.test.cjs` (canário sob chave sensível e em `token=` não atravessa; forma de segredo conhecida é removida) e documentada no cabeçalho de `helpers/sanitize.cjs`. Não é um DLP semântico; anexar oráculo de vazamento ao fuzz foi feito. |
| F03 | `CORRIGIDO E VALIDADO` | `runtime/run-axe.cjs`: `--json-out` agora grava `serializeJsonOut(record)` = `serializeA11yRecord` (shape + re-sanitização), nunca `JSON.stringify` direto; `main` protegido por `require.main === module` e helpers exportados. Novo `tests/run-axe.test.cjs` (3 testes). |
| F04 | `CORRIGIDO E VALIDADO` | `core/classification.cjs`: nova regra `accessibility.metadata` (engine, engineVersion, tags, counts, violations, incomplete → C1). O payload real do adapter deixa de cair em C5; `meta`/`reason` seguem C5. `classification.test.cjs` com o payload real (18/18). |
| F05 | `CORRIGIDO E VALIDADO` | `core/artifact-contract.cjs`: `error-summary` passou a exigir `purpose`/`destination`/`classification` (o binding de política não retorna mais cedo); `policyVersion` do manifesto é conferido no registry ativo (não só regex); `summary` reconciliado com `entries` (total, verified, conflict, unverified + invariante aritmética) com código `schema_inconsistent`. `artifact-contract.test.cjs` 10/10. |
| F06 | `CORRIGIDO E VALIDADO` | `core/publication-gate.cjs`: `reviewedAt`/`decidedAt` exigem instante UTC e não podem estar no futuro (`now` validado; novo `authorization_now_invalid`); revogação/incidente só são ausentes com `null`/`undefined` (`revokedAt: 0`/`''` agora bloqueiam). `publication-gate.test.cjs` com teste dedicado. |
| F07 | `CORRIGIDO E VALIDADO` | `core/incident.cjs`: validade acima de 30 dias exige justificativa registrada (`validity_justification_required`), com `validityDays`/`validityJustification` no registro; `core/authorization-ledger.cjs`: revogação exige `actor`+`role` (owner ou approver que concedeu) e `revokeByIncident` exige operador do incidente/owner. Fixtures atualizadas; testes novos nos dois arquivos. |
| F08 | já corrigido antes (não reimplementado) | Texto de cobertura do `c16-conformance` corrigido na rodada anterior. |
| F09 | `CORRIGIDO E VALIDADO` | `helpers/policy-vocabulary.cjs:52`: justificativa cita o registro original ("sob delegação explícita do proprietário") e a ressalva de 11/12/2026 (sem mensagem literal; lida como proposta técnica aprovada pelo assistente) com ponteiro para o registro. |
| F10 | `CORRIGIDO E VALIDADO` | `runtime/run-axe.cjs`: `cleanupReleased`/`cleanupDetail` tratam `cleanup: null` (falha de launch) sem desreferência; o erro primário não é mais mascarado por `TypeError`. `tests/run-axe.test.cjs`. |
| F11 | `CORRIGIDO E VALIDADO` | `core/record.cjs`: manifesto ganhou `requestId` (pseudonimizado), `execution` (safe-token-only) e `target.route` (pathname-only); `runtime/artifact-store.cjs`: manifesto persistido inclui `policyVersion`. `artifact-store.test.cjs` verifica as entradas e a versão. |
| F12 | já corrigido antes (não reimplementado) | Contagem do retention corrigida na rodada anterior. |
| F13 | `CORRIGIDO E VALIDADO` | `helpers/sanitize.cjs`: `maskEmailLike` preserva apenas o domínio (`***@dominio`). Teste cobre locais de 1, 2, 3, 4, 8 e 16 caracteres. As cópias em `helpers/identity.cjs` e `cdp/core/qa-session.cjs` são funções separadas e permanecem como pendência fora deste achado. |

### C15

`BLOQUEADO POR DEPENDÊNCIA EXTERNA` (mantido): a suíte de retenção valida exclusivamente o executor local, o descarte verificado e o fail-closed (`CLEANUP_WARNING` quando não há storage externo); a infraestrutura externa real (agendador + storage) permanece indisponível e não foi simulada. Prazos 7/30/90/30/30 inalterados.

### Validações desta rodada

- A11Y: `node --test e2e/a11y/tests/*.test.cjs` → **306/306** (0 fail).
- PERF: `node --test e2e/a11y/perf/tests/*.test.cjs` → **101/101** (0 fail).
- Retenção: `retention.test.cjs` 34/34 + `retention-github.test.cjs` 13/13 = **47/47**.
- Segurança serial: `npm run code:security` → **95/95**.
- Sintaxe: `npm run code:syntax` → OK (31 arquivos .js + 0 blocos inline).

### Atualização da mesma rodada (13/12/2026)

- **F12 reconciliado:** a matriz de rastreabilidade passou a usar somente o vocabulário de `core/status-taxonomy.cjs` (C13 `PARCIAL` com nota de CI por SHA; aceite humano como auxiliar `VALIDATION_PENDING` + contratual `PARCIAL`; revisão externa `NOT RUN`; C15 `BLOCKED`/`EXTERNAL_DEPENDENCY`). Novo teste de consistência documento × taxonomia em `status-taxonomy.test.cjs`.
- **F07 (decisão 4):** substituto do approver só aprova se predesignado (`substituteApprover`) e independente de requester/reviewer/approver (`substitute_not_independent`). Escalada ao owner após prazo segue sem workflow implementado; o comportamento é aguardar/negar (deny-by-default).
- **F05:** teste explícito de `error-summary` incompleto (`schema_missing_field`) e combinação de política inválida (`schema_policy`).
- **Contagens finais após os acréscimos:** A11Y **310/310**; PERF **101/101**; retenção **47/47**; segurança serial **95/95**; sintaxe OK.

### Complemento da reconciliação final (13/12/2026)

- **F05:** cobertura individual dos quatro campos de política do `error-summary` (remover cada um de `capability`/`purpose`/`destination`/`classification` → `schema_missing_field`; capability desconhecida e combinação incompatível → `schema_policy`; artefato válido continua aceito) em `artifact-contract.test.cjs` (12/12). Distinção de contrato documentada: `error-summary` valida contexto e combinação de política e **não declara `policyVersion` por contrato**; `evidence-manifest` registra e valida a versão no registry ativo, com `summary` reconciliado com `entries`.
- **F12:** `RASTREABILIDADE.md` com header apontando para a implementação corretiva `af0cb78f` (CI `49161577061`) e matriz F01–F13 usando apenas o vocabulário da taxonomia.
- **Contagens:** A11Y **311/311** local após o teste de F05; CI `49161577061` confirmou A11Y 310/310, PERF 101/101, helpers/relatórios 94/94 e runtime A11Y success. Retenção 47/47 e segurança serial 95/95 são locais, fora do workflow C.O.D.E. A11Y.
- Nenhum `PASS` contratual; revisão independente e aceite humano seguem pendentes.

## Consolidação final B6 (13/12/2026)

> Rodada de consolidação de escopo fechado. Não concede `PASS` contratual e não encerra a B6.

- **Rastreabilidade:** `daa2edffbd3d8e0724bf62bd3774658c743ae44d` é o commit documental (CI `49163029246` SUCCESS no SHA exato); `af0cb78f2fe363a9450c6495332f931f9f10f621` permanece a referência de implementação (CI `49161577061`). Cada CI é atribuída somente ao SHA que validou.
- **F05:** testes individuais de obrigatoriedade para `capability`, `purpose`, `destination` e `classification` (remoção de cada campo → `schema_missing_field`), capability desconhecida e combinação incompatível → `schema_policy`; `artifact-contract.test.cjs` 12/12. Distinção contratual mantida: `error-summary` valida o contexto e a combinação (não declara `policyVersion`); `evidence-manifest` registra e valida `policyVersion` no registry ativo e reconcilia `summary` × `entries`.
- **F02 (limitação formalizada):** a redação é por forma do valor e nome da chave; valores opacos em campos benignos não têm garantia de DLP semântico universal. A fronteira é fixada por testes (`fuzz.test.cjs`, `sanitize-value.test.cjs`) e não promete proteção além da implementada.
- **F07 (limitação formalizada):** o ledger local confia em `actor`/`role` fornecidos pelo chamador; não autentica identidade real nem prova predesignação por autoridade externa. Dentro desse limite, as decisões Q12 2 (validade padrão ≤ 30 dias + justificativa) e 3 (revogação por owner/approver concedente; incidente por operador) são aplicadas; a escalada ao owner segue sem workflow no repositório.
- **F09:** a evidência primária da delegação de 10/12/2026 não foi localizada no repositório nem na busca do Notion; estado `VALIDATION_PENDING`. O registry cita o registro original e a ressalva; nenhuma aprovação foi fabricada.
- **F12:** a matriz de `RASTREABILIDADE.md` é validada contra `status-taxonomy.cjs` por teste automatizado (estados auxiliares × contratuais).
- **Contagens:** separadas em `RASTREABILIDADE.md` (informadas pelo executor × confirmadas nos logs da CI).

## Lifecycle PERF (P05) — correções internas (13/12/2026)

Continuando isolado do Core (decisão de 13/12/2026), `e2e/a11y/perf/core/lifecycle.cjs` corrigiu problemas internos: pedido de cancelamento em estado que não pode ir para `cancelled` agora é recusado (`cannot_cancel`, ex.: `finishing`) em vez de aceito e nunca confirmável; confirmação após estado terminal usa `already_terminal`; entradas inválidas e estados herdados de `Object.prototype` são recusados com `invalid_lifecycle`; pedido repetido é idempotente. A transição direta para `cancelled` permanece permitida e mantém `cancellation: null` (comportamento declarado em teste). `lifecycle.test.cjs` 12/12; suíte PERF 106/106. Integração ao Core continua dependente de aprovação humana.


## Execução corretiva integral A11Y/PERF (13/12/2026)

> Não encerra B6/B7/PERF e não declara PASS contratual. Correções restritas a `e2e/`; CSS/HTML/JS de produto não alterados.

- **C05/C10 — alinhamento produtor×validador:** origem sanitizada com `/` final aceita no A11Y; `RECORD_LIMITS` alinhado ao sanitizador (`maxString: 512`, `maxKeys: 50`); `warnings` produzidos com teto de 300. Testes A11Y 312/312 e PERF 109/109 no working tree antes do commit.
- **PERF F01:** redação textual de `requestId` em mensagens, causas, contexto, secondary e stack portada de `core/shared.cjs`/`core/errors.cjs` do A11Y; regressão direta em `perf/tests/record.test.cjs`.
- **PERF cleanup:** `cleanupError` passou a ser campo do record via allowlist e `cleanupWarning` deriva `warnings`; manifesto PERF declara `cleanupError`. Registro antigo sem o campo continua validável (ausência tratada como `null` apenas para esse campo).
- **P11:** recoleta real no HEAD `d7e24806` com Chromium local: no-preference `perf-2026-12-14T00-24-13-436Z.json` sha256 `72183807…b5e1c8`, reduce `perf-2026-12-14T00-24-23-905Z.json` sha256 `2114721f…199f47`; 56→32 registros, 10 identidades, 5 nas duas condições, 5 só em no-preference, 0 só sob reduce. As candidatas de produto permanecem decisão humana e nenhum CSS foi alterado.
- **P05:** lifecycle interno endurecido em commit anterior (`d7e24806`, CI 49178506194); integração ao Core preservada como decisão humana.
- **Validações locais executadas:** A11Y 312/312; PERF 109/109; retenção 47/47; segurança serial 95/95; sintaxe OK. CI do SHA final: commit `2365a66ff24053f2e9913b1c8aa7f58735f17fce`, run `49185780043` success no SHA exato.


## Auditoria consolidada C01–C16 (14/12/2026)

> Seção vigente. HEAD inicial `d572b42eb943d1190c23288367425551f9240fd1` (= remoto, tree limpo). Nenhum `PASS` contratual é declarado; estados usam a taxonomia oficial.

| Critério | Estado | Evidência principal | Pendência |
|---|---|---|---|
| C01 | `PARCIAL` | `classification.test.cjs`, `request-contract.test.cjs` | prova universal de caminhos |
| C02 | `PARCIAL` | `errors.test.cjs`, `core.test.cjs`, `record.test.cjs` | cobertura de todos os identificadores |
| C03 | `PARCIAL` | `record.test.cjs`, `artifact-store.test.cjs` | persistência do manifesto no registro B5 |
| C04 | `PARCIAL` | `sanitize-value.test.cjs`, `fuzz.test.cjs` | prova universal de formatos; fronteira F02 formalizada |
| C05 | `PARCIAL` | `artifact-contract.test.cjs` (12/12), `record.test.cjs` | envelopes abertos por decisão (C10) |
| C06 | `PARCIAL` | `console-watch.test.cjs`, `generate-report.test.cjs` | integração de runtime |
| C07 | `PARCIAL` | `policy-vocabulary.cjs`, `publication-gate.cjs` | policy de performance não existe; F09 `VALIDATION_PENDING` |
| C08 | `PARCIAL` | `evidence.test.cjs` | sem consumidor de produção |
| C09 | `PARCIAL` | `session-state.test.cjs` | spec Firestore `NOT RUN` no Termux |
| C10 | `PARCIAL` | `record.test.cjs`, `artifact-store.test.cjs`, `render-report.test.cjs` | envelope por capability não implementado (decisão) |
| C11 | `PARCIAL` | `sanitize-value.test.cjs` | falsos negativos semânticos (F02) |
| C12 | `PARCIAL` | `global-teardown.test.cjs`, `retention.test.cjs` | execução real de teardown |
| C13 | `PARCIAL` | CI success no SHA (`49161577061`, `49163029246`, `49164977311`); último `C.O.D.E. E2E` `49206491902` | novo HEAD exige nova execução |
| C14 | `PARCIAL` | `incident.test.cjs` (11/11), `c16-conformance.test.cjs` (9/9) | validação independente; Q12 decidida em 13/12/2026 |
| C15 | `BLOCKED` / `EXTERNAL_DEPENDENCY` | retenção **77/77** (`retention` 34 + `retention-async` 30 + `retention-github` 13); `C15-OPERACAO-RETENCAO.md` | agendador e storage externos reais |
| C16 | `PARCIAL` | `authorization-ledger.test.cjs` 11/11 (9 C16 + 1 C14 + 1 F07) | consumidor de produção |

### Fatos verdes desta rodada (14/12/2026)

- A11Y **312/312**; PERF **123/123**; retenção **77/77**; sintaxe OK. Segurança serial: **95/95** (última execução na sessão).
- CIs verdes do branch por SHA: `49161577061` e `49163029246` (C.O.D.E. A11Y), `49164977311`, e `49206491902` (C.O.D.E. E2E em `0af62316`).
- Documentação corrigida nesta rodada: `C16-CONTRATO-INTEGRACAO.md` (escopo dos 11 testes, sem troca cega do número) e a seção de contagens de `RASTREABILIDADE.md`.

### Parecer de encerramento desta rodada

Os critérios C01–C16 estão implementados no escopo documentado, com testes que os exercitam. Não há `PASS` contratual: todos permanecem `PARCIAL`, e C15 está `BLOCKED` por dependência externa, até revisão independente e aceite humano. As pendências que ainda impedem o encerramento são a revisão independente final, o aceite humano, a infraestrutura externa de C15 e as decisões humanas já registradas (P06 Alternativa A, integração do lifecycle, CSS de P11, policy PERF). Nenhuma delas é um defeito técnico novo desta rodada.

### A11Y-05 corrigido (14/12/2026)

`core/publication-gate.cjs` `canonicalize` passou a ser injetivo: acumulador com protótipo nulo + `defineProperty` (`__proto__` como chave própria), rejeição de `undefined`, funções/símbolos, buracos de array, números não finitos, objetos não simples e ciclos. Artefatos JSON comuns mantêm a mesma codificação; valores antes ambíguos são negados como `artifact_unserializable` em vez de autorizar outro artefato. `publication-gate.test.cjs` cobre a injetividade.


## Retificação vigente — reconciliação GitLab (15/12/2026)

Esta seção atualiza o espelho do contrato B6 sem apagar o histórico das rodadas anteriores. Branch `feat/code-accessibility`; HEAD consultado `a0527f3f2b8fcf4715217be0f9802f670b4b8cc1`.

- GitLab pipeline #34 (`3204586125`) SUCCESS no SHA `a0527f3f`, limitado aos jobs `a11y-contract` e `worker-tests`. Não executou `a11y-runtime` nem `code-e2e`; portanto não valida runtime A11Y nem a suíte E2E.
- Pipeline #33 (`3204554847`, SHA `79dce287`) FAILED no job `19014443227`: duas violações serious `label-content-name-mismatch` na aba Caixa e timeout no fechamento de `#panelInvestMovement` no teste de Investimentos. Correção ainda não comprovada por nova execução.
- B6 permanece **EM REVISÃO**, sem PASS contratual. Revisão independente final e aceite humano permanecem pendentes. Q12: cinco decisões humanas registradas.
- C15 permanece **BLOCKED / EXTERNAL_DEPENDENCY** nos limites aceitos. LCK-07: lock local aceito por decisão humana, com limitação contra fabricação deliberada documentada. Cron não é critério de encerramento desta fase.
- B7 permanece **PARCIAL / ABERTA**; runtime manual não executado no pipeline #34.
- PERF é subdomínio A11Y em `e2e/a11y/perf/`, não oitava fase. O lifecycle permanece isolado, não importado pelo Core PERF.

Nenhuma atualização documental equivale a aceite, aprovação independente ou PASS.
