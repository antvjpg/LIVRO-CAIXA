# B6 — Registro rastreável das correções `B6-C01..C16`

Registro documental da relação objetiva de correções identificadas pela revisão do código para a B6 (sanitização, privacidade, retenção e proteção de dados). Espelho do registro da página B6 no Notion.

- **Base de referência:** `feat/code-accessibility` em `794bc28` (último commit publicado antes desta rodada).
- **Implementação desta rodada:** `747c0b5` (código e testes), seguida desta atualização documental.
- **Decisões aprovadas:** Q2 (classificação), Q3 (minimização), Q4 (pipeline e contrato).
- **Aguardando aceite:** Q5–Q12.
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
| `B6-C02` | `e2e/a11y/core/errors.cjs` | `originalCause`, `context`, `secondary` e `cause` não sanitizados | `errors.cjs:17-28,41-59` | Vazamento por objeto de erro | Schema de erro sanitizado com causalidade preservada | Fixtures aninhadas + canários | `PARCIAL` — `sanitizeValue` aplicado na origem (`errors.cjs`); schema de erro pendente |
| `B6-C03` | `e2e/a11y/core/record.cjs` | `accessibility`, `provenance` e `operationError` copiados direto | `record.cjs:46-51`; `serializeA11yRecord` usa `JSON.stringify` | Registro persistível com bruto | Projeção + sanitização antes de serializar | Registro com campos proibidos | `PARCIAL` — `sanitizeValue` aplicado a `accessibility`/`provenance`/`operationError`; validação por classe pendente |
| `B6-C04` | `e2e/helpers/sanitize.cjs` | Sanitização textual limitada (3 substituições) | `sanitize.cjs:14-24`; sem recursão nem política por tipo/destino | Objetos aninhados e chaves desconhecidas passam | Contrato recursivo com políticas por tipo e destino | Property/fuzz + estruturas aninhadas | `PARCIAL` — `sanitizeValue` recursivo com limites e máscara de chaves; políticas por destino pendentes |
| `B6-C05` | `e2e/reports/generate-report.cjs` | Fallback preserva bruto quando a sanitização falha | `generate-report.cjs:62-69` (catch mantém original); `:67` regrava `results.json` | Publicação de bruto por falha | Remover fallback permissivo; falha bloqueia | Teste forçando falha de parse/sanitize | `IMPLEMENTADO` — fallback permissivo removido (fail-closed); teste de integração pendente |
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

- Este registro não declara nenhuma correção implementada ou validada.
- Runtime axe/Playwright/Page/CDP/C4 permanece `NOT RUN`; `Alpha-03` `NOT RUN`.
- `unknown`, `not-applicable`, `notApplicable`, `inapplicable`, `NOT RUN`, `BLOCKED`, `CLEANUP_WARNING`, `operationError`, `cleanupError`, `originalCause` e `secondary` permanecem preservados.
