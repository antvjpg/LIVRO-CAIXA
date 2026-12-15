# RELATÓRIO TÉCNICO DE AUDITORIA

> Auditoria geral da pasta `e2e/` do LIVRO-CAIXA, executada com a skill `auditoria`
> em modo somente leitura do produto, por orquestração de subagentes auditores.
> Nenhum `PASS` contratual é declarado.

---

## 1. Identificação

- **Auditoria:** Auditoria geral da pasta `e2e/` (C.O.D.E.) por domínios
- **Data:** 14/12/2026 00:15 (`America/Sao_Paulo`)
- **Repositório:** `antvjpg/LIVRO-CAIXA`
- **Branch:** `feat/code-accessibility`
- **Commit-base:** `9b74d05c` (informado no pedido)
- **Commit examinado:** `9b74d05c` para o conteúdo auditado (HEAD `c3933436` no início; `e999a596` e `c3933436` alteram somente `.opencode/agents/auditor.md`). Durante a execução, o E2E em CI expôs o defeito E2E-25, corrigido em `0af62316` e validado pela run `49206491902` (ver §6)
- **Responsável pela execução:** OpenCode (orquestrador), com subagentes auditores por domínio
- **Estado do working tree:** limpo (verificado por `git status --short`)

---

## 2. Objetivo e escopo

- **Objetivo:** revisão geral da pasta `e2e/`, cruzando implementação, testes, documentação e evidências, buscando defeitos reais e não apenas confirmando documentos.
- **Escopo (subdividido entre subagentes):**
  1. A11Y core/runtime/adapters/tests;
  2. PERF (`e2e/a11y/perf/`);
  3. helpers, segurança e retenção (`e2e/helpers/`, `e2e/livro-caixa/security/`, `seguranca/`);
  4. E2E por funcionalidade e oráculos (`e2e/livro-caixa/`, `playwright.config.cjs`);
  5. scripts, relatórios, CDP e CI (`e2e/scripts/`, `e2e/reports/`, `e2e/cdp/`, `.github/workflows/`).
- **Fora do escopo:** código de produção do app (lido apenas para confronto de seletores/regras), Worker, Firestore rules em si, Notion.
- **Critérios de aprovação:** achados com evidência verificável; distinção fato/interpretação/hipótese; nenhuma conversão de `NOT RUN`/`BLOCKED`/`FLAKY` em `PASS`.

---

## 3. Metodologia

- **Estratégia:** skill `auditoria` (§0: manifesto, coleta, inventário, classificação, achados) com BugHunter I1–I3 em ambiente isolado; cinco subagentes em paralelo, cada um com escopo exclusivo.
- **Ferramentas:** `node --test`, `node -e` (sondas em memória), `node --check`, `rg`/`grep`, `git` somente leitura, `gh run list/view` (somente leitura) e, autorizado pelo proprietário, disparo do workflow C.O.D.E. E2E.
- **Arquivos examinados:** 681 arquivos sob `e2e/` no inventário; leitura integral ou dirigida por domínio (ver relatórios de evidência).
- **Procedimentos executados:** testes Node existentes; sondas adversariais de estruturas, protótipos, getters, proxies, limites, canários e contagens; análise estática de workflows e configuração.
- **Limitações metodológicas:** sem Playwright local (Termux/Android); sem conta QA/rede para Firestore em processo local; runtime CDP depende de Chromium e de escrita de artefatos; CI do E2E executada apenas via GitHub.

---

## 4. Inventário de evidências

| ID | Fonte | Finalidade | Integridade | Verificação |
|---|---|---|---|---|
| EV-01 | `node --test e2e/a11y/tests/*.test.cjs` | Suíte A11Y | HEAD `c3933436` (e2e = 9b74d05c) | 312/312 PASS |
| EV-02 | `node --test e2e/a11y/perf/tests/*.test.cjs` | Suíte PERF | idem | 123/123 PASS |
| EV-03 | `node --test e2e/helpers/*.test.cjs` | Helpers | idem | 91/91 PASS |
| EV-04 | `node --test e2e/livro-caixa/security/*.test.mjs` | Segurança | idem | 95/95 PASS (45+42+8) |
| EV-05 | `node --test "e2e/livro-caixa/oracles/*.test.mjs"` | Oráculos | idem | 150/150 PASS |
| EV-06 | `node --test e2e/cdp/tests/*.test.cjs` | Protocolo CDP | idem | 30/30 PASS |
| EV-07 | `node --test e2e/scripts/*.test.cjs e2e/reports/*.test.cjs` | Scripts/relatórios | idem | 22/22 PASS |
| EV-08 | `node --test e2e/helpers/retention*.test.cjs` | Retenção | idem | 47/47 PASS |
| EV-09 | Sondas `node -e` por domínio | Casos adversariais | idem | Saídas registradas nos achados |
| EV-10 | `gh run list/view` | CI | idem | Runs citados no §6 |
| EV-11 | Workflows C.O.D.E. E2E `49203931853` e `49206491902` | Execução real autorizada | SHAs `c3933436` e `0af62316` | 1º FAIL (PASS=109 FAIL=1 BLOCKED=3); 2º PASS (113/113) |

---

## 5. Achados

### 5.1 Resumo

96 achados consolidados (sem duplicatas entre domínios): **5 ALTO**, **30 MÉDIO**, **55 BAIXO**, **6 INFORMATIVO**. Nenhum CRÍTICO.

| Domínio | IDs | ALTO | MÉDIO | BAIXO | INFO |
|---|---|---|---|---|---|
| A11Y | A11Y-01..20 | 1 (A11Y-05) | 6 | 10 | 3 |
| PERF | PERF-01..19 | 0 | 2 | 16 | 1 |
| Helpers/segurança | HELP-01..14 | 0 | 3 | 10 | 1 |
| E2E/livro-caixa | E2E-01..25 | 5 | 12 | 8 | 0 |
| Infra/CI/CDP | INFRA-01..18 | 0 | 7 | 9 | 2 |

### 5.2 Achados ALTO

- **A11Y-05** · **ALTO** · confiança ALTA · CONFIRMADO · `publication-gate.cjs:41-49,55-57,222` e `:94/:233`
  - **Problema:** `canonicalize` grava com `out[key] = ...`; `__proto__` próprio não vira chave e `undefined`/buracos de array colapsam. O digest canônico não é injetivo.
  - **Evidência (sonda):** `A = {"__proto__":{"x":1},"ok":1}` e `B = {ok:1}` são diferentes por `isDeepStrictEqual`, mas têm o mesmo `canonicalStringify`; uma autorização emitida para A aprovou também B (`isPublicationApproved === true`).
  - **Impacto:** o vínculo conteúdo↔autorização não é criptográfico de fato; afeta gate e ledger, que comparam apenas `artifactDigest`.
  - **Correção recomendada:** canonicalização com protótipo nulo/`defineProperty` e tratamento explícito de `undefined`/buracos; regenerar digests.
  - **Encerramento:** teste de que artefatos não `isDeepStrictEqual` não compartilham digest e que a autorização de A não aprova B.

- **E2E-01** · **ALTO** · ALTA · CONFIRMADO (inspeção) · `playwright.config.cjs:50-123`, `:78-83`
  - **Problema:** nenhum projeto Playwright casa `cartoes/`, `receivables/` e `integracao/`; o projeto `lia` aponta para diretório inexistente. O README afirma cobertura em CI.
  - **Impacto:** 4 specs nunca entram no gate; a matriz documentada superestima a cobertura.
  - **Correção recomendada:** remover `lia`; adicionar projetos (ou atualizar o README para "não executado") somente após consertar as specs.
  - **Encerramento:** `npx playwright test --list` lista os 23 specs declarados.

- **E2E-02** · **ALTO** · ALTA · CONFIRMADO (inspeção) · `e2e/livro-caixa/cartoes/cartoes.spec.js:12-108`
  - **Problema:** a spec nunca navega ao app; reimplementa `calculateLimit`, `validatePayment` e `invoiceState` dentro de `page.evaluate` e não importa `oracles/card.js`.
  - **Impacto:** três testes verdes não provam nada sobre o motor de cartões.
  - **Correção recomendada:** fluxo real de UI + oráculo no processo Node; remover regra duplicada no `evaluate`.
  - **Encerramento:** mutação deliberada na regra do app faz o teste falhar.

- **E2E-03** · **ALTO** · ALTA · CONFIRMADO (inspeção) · `e2e/livro-caixa/integracao/mov-dashboard.spec.js:12-14,31,60,81,108`; `cartao-fatura.spec.js:11-13,45,74-130`
  - **Problema:** `beforeEach(() => page.evaluate(...))` sem `({ page })` → `ReferenceError`; referências a `window.*` inexistentes no app (`ledgerDashboardSummary`, `patrimonioComMovimentacao`, `entradasPorTipo`, `entriesByDescription`); `round2` não é global no navegador; testes só com `toHaveProperty`.
  - **Impacto:** falsas garantias de integração.
  - **Correção recomendada:** corrigir assinatura; importar oráculos no Node; comparar DOM/Firestore reais; remover `window.*` inexistentes.
  - **Encerramento:** specs executam sem `ReferenceError` e detectam alteração de oráculo.

- **E2E-04** · **ALTO** · ALTA · CONFIRMADO (inspeção) / BLOCKED · `e2e/livro-caixa/oracles/dashboard-movimento.js:8,33`
  - **Problema:** `node --check` falha (`const banks Total = ...`); importa `round2` de `./balance`, que não o exporta.
  - **Impacto:** oráculo da integração Movimentações→Dashboard inutilizável; nenhuma spec o importa.
  - **Correção recomendada:** corrigir nome e import; criar teste `node:test`; ou remover o módulo e a spec.
  - **Encerramento:** `node --check` passa e existe teste importando o módulo.

- **E2E-05** · **ALTO** · ALTA · CONFIRMADO (inspeção) · `e2e/livro-caixa/receivables/receivables.spec.js:73-102`
  - **Problema:** `listCollection` retorna `{ path, fields }`, mas a spec usa `d.desc`/`saved.id`; a asserção falha e o cleanup nunca executa (`createdId` nunca atribuído), deixando documento órfão.
  - **Correção recomendada:** `d.fields.desc`; id via `saved.path.split('/').pop()`; cleanup garantido.
  - **Encerramento:** teste passa em conta limpa e não deixa `CODE_TEST_RECV_*`.

### 5.3 Achados MÉDIO (destaques)

| ID | Local | Problema / impacto | Correção |
|---|---|---|---|
| A11Y-01 | `record.cjs:140,168,227,369` × `sanitize.cjs:73,142` | Marcadores `…[truncated]`/`…` ultrapassam em 1 os limites do validador; record legítimo pode não ser gravável (fail-closed) | Alinhar produtor e validador aos limites efetivos |
| A11Y-02 | `request-contract.cjs:17-19,167-168,229` × `record.cjs:253-255` | Request aceita inteiros não seguros (`1e21`) que o record rejeita | `Number.isSafeInteger` no request |
| A11Y-03 | `request-contract.cjs:243` | `CAPABILITY_POLICIES[id]` resolve membros herdados: `__proto__`, `constructor`, `toString` passam pela allowlist | `Object.hasOwn` / `capabilityPolicy(id)` |
| A11Y-04 | `shared.cjs:60-68` | `pseudonymizeRequestIds` grava via setter herdado `__proto__` e descarta a chave própria | Acumulador com protótipo nulo/`defineProperty` |
| A11Y-06 | `errors.cjs:78-109`, `core.cjs:121-131` | Getters hostis em erro/tema fazem `runCore` rejeitar em vez de resolver `failed` | Acessos guardados por campo |
| A11Y-07 | `incident.cjs:120-127` | `classification` inválida aceita; `agora` não numérico desativa expiração/regra de 30 dias | Validar classe e relógio finito |
| PERF-01 | `perf/core/record.cjs:123-148` × `sanitize.cjs:195-246,283` | Record real não é publicável: profundidade 6 (record) × `>=6` (policyWalk), origem sem `/`, URL com query, chaves renomeadas | Forma canônica única entre record e publicação |
| PERF-09 | `perf/core/request-contract.cjs:239-263`; adapter `:620-684` | `profile.mode: authenticated` aceito e ignorado; record declara modo não aplicado | Aplicar sessão, recusar ou registrar nota |
| HELP-01 | `helpers/sanitize.cjs:19-25,70-71` | `sessionid`, `clientSecret`, `privateKey`, `xapikey` são sensíveis por `isSensitiveKey` mas não mascarados em `sanitizeText` | Derivar alternância textual da mesma regra normalizada |
| HELP-02 | `helpers/sanitize.cjs:40-46` | Chave sensível mascara só o primeiro token: cookie multipar e JSON embutido sobrevivem | Mascarar até o fim da linha/bloco balanceado |
| HELP-06 | `helpers/retention.cjs:55-57,221-246,385-389` | `agora` ISO string → `NaN` → nenhum item expira, mas relatório sai `completed` | Normalizar `agora` uma vez ou rejeitar string |
| E2E-06..15, E2E-23 | specs citadas | Órfã de seed, oráculos placebo, esperas fixas, duplicações, asserções tautológicas, cobertura de Firestore quebrada | Ver relatórios de evidência |
| INFRA-01..07 | `playwright.config.cjs`, `code-e2e.yml`, `cache-meta.cjs`, `retention.yml`, `app-check.mjs`, `static-server.cjs` | Specs sem projeto; cache LAST-FAILED inalcançável; `tee` sem pipefail mascara falha de retenção; sem E2E em PR; exit 0 com cleanup FAIL; servidor estático expõe repo inteiro (`.env.local`, `.state/`) em loopback | Ver relatórios de evidência |

- **E2E-25** · **MÉDIO** · ALTA · CONFIRMADO EM CI E CORRIGIDO · `e2e/livro-caixa/investimentos/crud.spec.js:195-206`
  - **Problema:** a barreira de diálogo acrescentada na rodada anterior usava `page` dentro do helper `waitDialog(dialogs, texto)` de escopo de módulo, onde `page` não existe.
  - **Evidência (CI):** run `49203931853` no SHA `c3933436` → `PASS=109 FAIL=1 BLOCKED=3`; teste `crud.spec.js:364` falhou nas duas tentativas com `ReferenceError: page is not defined` na linha 205.
  - **Causa-raiz:** parâmetro ausente no helper (defeito introduzido na correção anterior).
  - **Impacto:** a suíte de Investimentos falhava determinísticamente; evidência de E2E invalidada.
  - **Correção aplicada:** `waitDialog(page, dialogs, texto)` e atualização dos 7 chamadores (commit `0af62316`).
  - **Reprodução/validação:** run `49206491902` no SHA `0af62316` → **success**, `PASS=113 FAIL=0 BLOCKED=0 SKIPPED=0 FLAKY=0`, com os 4 testes de `crud.spec.js` aprovados.
  - **Encerramento:** atendido.

### 5.4 Achados BAIXO/INFORMATIVO

Consolidados nos relatórios de evidência (IDs F/A11Y-08..20, PERF-02..19, HELP-03..14, E2E-16..24, INFRA-08..18), com `file:line`, evidência e correção recomendada. Nenhum deles sustenta sozinho aprovação ou reprovação.

---

## 6. Testes e verificações

| ID | Objetivo | Resultado observado | Status |
|---|---|---|---|
| T01 | Suíte A11Y (EV-01) | 312/312, 0 fail | PASS |
| T02 | Suíte PERF (EV-02) | 123/123, 0 fail | PASS |
| T03 | Helpers (EV-03) | 91/91, 0 fail | PASS |
| T04 | Segurança (EV-04) | 95/95, 0 fail | PASS |
| T05 | Oráculos (EV-05) | 150/150, 0 fail | PASS |
| T06 | CDP unit (EV-06) | 30/30, 0 fail | PASS |
| T07 | Scripts/relatórios (EV-07) | 22/22, 0 fail | PASS |
| T08 | Retenção (EV-08) | 47/47, 0 fail | PASS |
| T09 | Workflow C.O.D.E. E2E no HEAD (EV-11, autorizado) | run `49203931853` no SHA `c3933436`: `PASS=109 FAIL=1 BLOCKED=3` (ReferenceError da barreira `waitDialog`); após a correção, run `49206491902` no SHA `0af62316`: `PASS=113 FAIL=0 BLOCKED=0 SKIPPED=0 FLAKY=0` | FAIL → PASS (corrigido e revalidado) |
| T10 | Runtime A11Y com Chromium (`a11y.yml` runtime) | Última run `49191853101` success no SHA `9b74d05c` | PASS (histórico no SHA) / NOT RUN no HEAD atual |
| T11 | Spec de regras Firestore (`seguranca/regras-firestore.spec.js`) | Playwright indisponível no Termux; exige conta QA/rede | NOT RUN |
| T12 | API real do GitHub (retenção `--apply`) | Sem token/rede na sessão local | NOT RUN |
| T13 | Storage externo real (C15) | Infraestrutura inexistente | BLOCKED |

---

## 7. Consistência e integridade

- **Contagens:** todas as contagens acima vêm de execuções individuais registradas; nenhuma foi somada manualmente nem escolhida pela mais favorável.
- **Divergências:** (a) a barreira `waitDialog` sem `page` foi detectada pela execução real em CI (E2E-25), corrigida em `0af62316` e revalidada pela run `49206491902`; (b) evidência P11 com números não regeneráveis do extrato (PERF-16: soma declarada 14.418,888/7.495,892 ms; "reduce = 10 identidades" quando são 5; valores não múltiplos de 10 ms); (c) `registro-correcoes.md` com 291/291 em seção antiga contra 294/312 nas execuções atuais; (d) README de E2E afirmando CI para specs sem projeto.
- **Hashes:** os sha256 dos artefatos brutos de P11 locais conferem com os documentados.
- **Manifestos:** o extrato versionado de P11 é idêntico aos brutos (records e summary).
- **Logs:** run E2E `48972742672` consultado; sem e-mail QA cru/token nos logs.
- **Verificações independentes:** o conteúdo de `e2e/` é idêntico ao commit auditado; HEAD moveu somente por `.opencode/`.

---

## 8. Limitações e incertezas

- **Itens não verificados:** INP/CLS em runtime real; upload de symlink no GitHub Actions; comportamento do workflow E2E em PR (não existe gatilho).
- **Testes bloqueados:** storage externo C15 (EXTERNAL_DEPENDENCY).
- **Testes não executados:** spec Firestore em plataforma suportada; runtime CDP PERF na CI; execução local Playwright.
- **Incertezas:** causas de E2E-06/14/15 são hipóteses estáticas; HELP-08 por inspeção; INFRA-15 não reproduzida.
- **Dependências externas:** infraestrutura de storage/agendador e conta QA do CI.

---

## 9. Veredito

- **Global: INCONCLUSIVA para aprovação plena** (runtime/E2E parcialmente não executado no HEAD), com subvereditos por área:
  - A11Y/registro: **REPROVADA** quanto ao contrato de autorização/registro (A11Y-05 bloqueante para publicação), demais correções como endurecimento;
  - PERF: **INCONCLUSIVA** (runtime CDP NOT RUN), com achados confirmados;
  - Helpers/segurança: **INCONCLUSIVA** (3 MÉDIO confirmados);
  - Infra/CDP/CI: **APROVADA COM RESSALVAS**;
  - E2E por funcionalidade: **REPROVADA COM RESSALVAS** (specs placebo/quebradas e 4 specs sem projeto).
- **Fundamentação:** as suítes executáveis passam, mas há achados de contrato confirmados por sonda e lacunas de cobertura reais.
- **Critérios não atendidos:** digest injetivo; paridade textual de mascaramento; record publicável; cobertura E2E completa; cache seletivo; falha de retenção visível.
- **Condições para nova avaliação:** corrigir A11Y-05 e A11Y-01..04; corrigir/retirar specs placebo; rodar E2E e runtime em CI.

---

## 10. Próximos passos

- **Correções necessárias:** A11Y-05 (digest), A11Y-01..04, HELP-01/02/06, PERF-01, E2E-01..05, INFRA-02/03/04.
- **Evidências adicionais:** run E2E no HEAD (`49203931853`), runtime axe no HEAD, spec Firestore em CI Linux, storage externo real.
- **Próxima etapa autorizada:** aguarda decisão do proprietário; esta rodada não implementa correções.


---

## 11. Reconciliação com auditorias anteriores do `e2e/`

> Validação dos achados antigos contra o código atual (HEAD `6c9df0b5`+), executada com subagentes em paralelo. As auditorias originais foram lidas e **permanecem intocadas como histórico**.

### 11.1 Auditorias reconciliadas

| Documento | Data | HEAD do registro | Veredito original |
|---|---|---|---|
| `docs/auditorias/AUDITORIA-CONFORMIDADE-E2E-DIRETRIZES-2026-12-11.md` (CFG-01..17) | 11/12/2026 | `1fc0e5d7` | INCONCLUSIVA — NÃO APROVADA |
| `docs/auditorias/REVISAO-DOCUMENTAL-A11Y-2026-12-11.md` (REV-01..23) | 11/12/2026 | `df19bb01` | PARCIAL |
| `docs/auditorias/PACOTE-REVISAO-EXTERNA-B6.md` | 11/12/2026 | `31853de4` | Pacote para revisor externo (não é parecer) |

### 11.2 Resultado da validação (34 achados reconferidos)

- **RESOLVIDO:** 5
- **PARCIAL:** 12
- **ABERTA CONFIRMADA:** 16
- **NÃO REPRODUZIDO:** 1
- **HISTÓRICO / não reconferido:** 3 (REV-08, REV-11, REV-13)

| ID | Classificação atual | Evidência atual | Observação |
|---|---|---|---|
| CFG-01 | RESOLVIDO | `e2e/livro-caixa/security/security.test.mjs:526-584` | Teste reescrito (commit `812787bd`): parseia o YAML, valida `GITHUB_STEP_SUMMARY`, allowlist de paths e provas de mutação |
| CFG-02 | PARCIAL | `e2e/README.md:150`; `e2e/helpers/qa-account.cjs:141`; `e2e/livro-caixa/auth/qa.setup.js:116-120` | `qa-session.json` não está mais no worktree, mas a doc ainda diz "apenas cookies + localStorage" enquanto o setup grava `storageState(..., indexedDB: true)` |
| CFG-03 | ABERTA CONFIRMADA | `playwright.config.cjs:54-122`; `e2e/README.md:215,222,223` | Sem projetos para `cartoes/`, `integracao/`, `receivables/` (também E2E-01/INFRA-01) |
| CFG-04 | ABERTA CONFIRMADA | `e2e/helpers/qa-account.cjs:154-161,202-208`; `playwright.config.cjs:44` | `tracing.start()` no `finally` pós-login apesar de `trace: 'off'`; trace em disco não comprovado |
| CFG-05 | ABERTA CONFIRMADA | `e2e/helpers/retention.cjs:36-42,45-62,128-147` | `planRetention` expira `BACKUP` por mtime; `planBackupExpiry` usa origem + 30 d; políticas desvinculadas |
| CFG-06 | ABERTA CONFIRMADA | `oracles/money.js:5`; `oracles/card.js:5-7`; `oracles/cartao-fatura.js:8-10` | `round2` divergente (EPSILON × Math.round); casos `1.005`/`-1.005` sem teste (também E2E-09) |
| CFG-07 | ABERTA CONFIRMADA | `e2e/README.md:10,62,109,204,213,214,261` | README mantém `PASS=34` (run de 07/11), 89 garantias, 37 casos, 116 oráculos; atual: 95 garantias, 46 casos, 150 oráculos |
| CFG-08 | RESOLVIDO | `e2e/a11y/docs/b6/registro-correcoes.md:7-9` | Cabeçalho rotulado como histórico e apontando a seção vigente |
| CFG-09 | PARCIAL | `e2e/a11y/docs/README.md:7` | 198 virou histórico e o PASS foi desambiguado, mas o snapshot "atual" 294 está desatualizado: reexecução em 14/12/2026 deu 312/312 |
| CFG-10 | ABERTA CONFIRMADA | `docs/README.md` | 89 `.md` em `docs/` (excluindo README), 60 sem link, incluindo `METODOLOGIA-REVISAO-LIVRO-CAIXA.md` |
| CFG-11 | ABERTA CONFIRMADA | `e2e/helpers/env.cjs:86-87`; `e2e/livro-caixa/auth/qa.setup.js:65` | E-mail cru em skip/erro; sem artefato vazado hoje (`e2e/.artifacts/raw/` vazio) |
| CFG-12 | NÃO REPRODUZIDO | `e2e/scripts/list-tests.cjs:30`; `node_modules/.bin/playwright` | Exit 127 não reproduz: o binário existe; script usa `npx` (não executado) |
| CFG-13 | ABERTA CONFIRMADA | `e2e/README.md:52`; `oracles/invoice-cycle.test.mjs:16`; `icon-system.test.mjs:9`; `pin-protection.test.mjs:6` | Oráculos importam código real do app (também E2E-08); o exemplo `pin-divergence` antigo não se aplica mais |
| CFG-14 | ABERTA CONFIRMADA | `playwright.config.cjs:79-81` | Projeto `lia` órfão |
| CFG-15 | ABERTA CONFIRMADA | `e2e/helpers/identity.cjs:52,150`; `e2e/cdp/core/qa-session.cjs:24,36` | Identidade e `maskEmail` duplicados com formatos divergentes (também HELP-11) |
| CFG-16 | PARCIAL | `.github/workflows/retention.yml:16,46`; `e2e/helpers/retention.cjs:459` | Scheduler e storage de artifacts existem, mas chamam `retention-github.cjs`; `runDailyRetention` segue só em CLI/testes |
| CFG-17 | ABERTA CONFIRMADA | `categorias.spec.js:98`; `e2e/fixtures/v20-01-fixtures.js`; `e2e/e2e/.state/` | Resíduos históricos permanecem |
| REV-01 | RESOLVIDO | `e2e/a11y/adapters/axe-adapter.cjs:5-8,47-51`; `runtime/axe-runner.cjs:5-7,56-61` | Adapter recebe Page emprestada; runner é dono de Browser/Context/Page |
| REV-02 | RESOLVIDO | `e2e/livro-caixa/smoke/a11y-runtime.spec.js:18,28-29`; commit `aaf3c726` | Spec multiaba versionado (9 abas); runs recentes em CI |
| REV-03 | PARCIAL | `e2e/reports/generate-report.cjs:69-79`; `helpers/artifact-policy.cjs:68-69` | Descartar não é mais silencioso (`console.warn`) e há exceção `github-actions-artifact`; resumo axe autenticado segue C5 negado |
| REV-04 | ABERTA CONFIRMADA | `helpers/policy-vocabulary.cjs:52,60`; `RASTREABILIDADE.md:38` | Origem literal da delegação não localizada (`VALIDATION_PENDING`; também F09/HELP-13) |
| REV-05 | PARCIAL | `core/lifecycle.cjs:70,84`; `e2e/livro-caixa/smoke/cancelamento-fisico.spec.js` | Interrupção física tem spec separado; runtime segue sem AbortSignal e lifecycle `NOT VERIFIED` |
| REV-06 | PARCIAL | `smoke/a11y-runtime.spec.js:7,20,47-49`; `.github/workflows/a11y.yml:86`; `runtime/run-axe.cjs:105` | Spec autenticado reprova qualquer violação apesar do texto falar em críticas/sérias; `incomplete` sem gate |
| REV-07 | PARCIAL | `runtime/run-axe.cjs:43,76`; `core/request-contract.cjs:38`; `runtime/axe-runner.cjs:65-69` | Redirect cross-origin recusado; sem allowlist de origem inicial |
| REV-09 | PARCIAL | `RASTREABILIDADE.md:23`; `registro-correcoes.md:649,688` | C13 rebaixada para `PARCIAL` com nota por SHA; runs antigos seguem citados |
| REV-10 | ABERTA CONFIRMADA | `package.json:33`; `INVENTARIO-ACHADOS.md:32` | `@axe-core/playwright` não instalado; P07 sem decisão final |
| REV-12 | PARCIAL | `e2e/helpers/global-teardown.cjs:33-34,60-64`; `session-state.cjs:22-38` | `qa-session.json` ausente no disco atual e o teardown o descarta com verificação; run abortada ainda pode deixá-lo |
| REV-17 | PARCIAL | `smoke/a11y-runtime.spec.js:34`; `adapters/axe-adapter.cjs:55-64,82-90` | Adapter aplica include/exclude/scopeSelector; spec autenticado continua `axe.run(document)` |
| REV-18 | PARCIAL | `core/request-contract.cjs:118`; `runtime/run-axe.cjs:44` | Query/fragment agora rejeitados; `--tags` vazio cai no default (adapter lança se explícito vazio) |
| REV-19 | ABERTA CONFIRMADA | `.github/workflows/a11y.yml:9-22`; `.github/workflows/code-e2e.yml:8-9` | `a11y.yml` não inclui `smoke/**`; `code-e2e` só `main`/dispatch (também INFRA-05) |
| REV-20 | RESOLVIDO | `e2e/a11y/core/core.cjs:116,128` | `{accessibility:null, operationError}` resulta `failed` nos dois caminhos |
| REV-21 | ABERTA CONFIRMADA | `smoke/a11y-runtime.spec.js:30` | Espera fixa de 400 ms mantida (também E2E-15) |
| REV-22 | PARCIAL | `docs/auditorias/extracao-helpers-visual-a11y.md:1`; `reaproveitamento-visual-a11y.md:1` | Um documento ganhou cabeçalho histórico; os demais seguem sem rótulo |
| REV-23 | ABERTA CONFIRMADA | `e2e/a11y/docs/b7/README.md:60`; `b7/estado-e-pendencias-2026-12-11.md:68` | Dois documentos sobrepostos coexistindo |

Achados REV-08 (revisões "independentes" sem identidade), REV-11 (B5/Q1) e REV-13 (snapshots do Notion) não foram reconferidos nesta rodada por serem históricos ou externos ao `e2e/`.

### 11.3 Leitura

- As auditorias antigas **não são descartadas**: elas continuam válidas como histórico em seus SHAs.
- Nenhum achado antigo foi reclassificado sem evidência do código atual.
- Os achados ainda abertos foram absorvidos pela auditoria geral desta rodada (IDs novos) e permanecem pendências reais.
- Nenhuma das auditorias originais foi alterada.


---

## 12. Plano de correção dos achados

> Estudo de correção de cada achado consolidado (§5) e dos antigos reconciliados (§11). Nenhuma correção foi executada nesta seção: é plano técnico com arquivos, teste de encerramento e dependências de decisão. Restrição da branch preservada: somente arquivos em `e2e/`; correções de CSS/HTML/JS de produto (P11, F-01) dependem de decisão humana.

### 12.1 Ondas de execução

| Onda | Objetivo | Achados |
|---|---|---|
| **0 — bloqueadores de contrato** | integridade de autorização e registro antes de qualquer uso de publicação | A11Y-05, A11Y-01..04, PERF-01, HELP-06, HELP-01, HELP-02 |
| **1 — cobertura E2E real** | specs que não provam nada ou não rodam | E2E-01..05, INFRA-01, INFRA-02, INFRA-03, INFRA-04 |
| **2 — endurecimento** | paridade produtor×validador, limites, falha fechada | demais MÉDIOS |
| **3 — higiene e documentação** | BAIXOS/INFORMATIVOS e docs | demais |

### 12.2 A11Y (`e2e/a11y/`)

| ID | Correção | Arquivos | Teste de encerramento | Risco/dependência |
|---|---|---|---|---|
| A11Y-01 | Alinhar limites do validador aos efetivamente emitidos (contar marcador `…[truncated]`/`…` ou reservar espaço no produtor) para `maxString`, `maxItems` e `maxKeys` | `core/record.cjs`, `helpers/sanitize.cjs` | Objeto com 51 chaves e warning de 312 chars serializam | Baixo |
| A11Y-02 | `isPositiveInteger` do request passa a exigir inteiro seguro (`Number.isSafeInteger`) | `core/request-contract.cjs` | Request com `1e21` rejeitado; `0`, `1.5`, `'1'` continuam rejeitados | Baixo |
| A11Y-03 | Consultar a política por `capabilityPolicy(id)`/`Object.hasOwn`, não por indexação que resolve `Object.prototype` | `core/request-contract.cjs:243` | `__proto__`, `constructor`, `toString` rejeitados | Baixo |
| A11Y-04 | Acumulador com protótipo nulo ou `defineProperty` em `pseudonymizeRequestIds` | `core/shared.cjs` | `__proto__` próprio preservado como chave, protótipo inalterado | Baixo |
| A11Y-05 | Canonicalização com protótipo nulo e tratamento explícito de `undefined`/buracos de array (rejeitar ou codificar); regenerar digests | `core/publication-gate.cjs` | Artefatos não `isDeepStrictEqual` nunca compartilham digest; autorização de A não aprova B | **Decisão**: formato de codificação canônica muda digests |
| A11Y-06 | Acessos guardados por campo em `buildSafeError`, `request.theme` e `sanitizeValue(instanceof)`; fallback final no `catch` do Core | `core/errors.cjs`, `core/core.cjs`, `core/request-contract.cjs`, `helpers/sanitize.cjs` | Getter/Proxy hostil resulta em resultado resolvido (`failed`/`rejected`) | Baixo |
| A11Y-07 | Validar `classification` contra `CLASSES` e `agora` como número finito antes das comparações | `core/incident.cjs` | `C9`/`undefined` e `agora:NaN` rejeitados | Baixo |
| A11Y-08 | Tornar `approved` imutável ou criar revogação explícita com motivo e trilha | `core/incident.cjs` | Teste da re-decisão | **Decisão**: intenção de re-decidir não documentada |
| A11Y-09 | Guardas de entrada e `Object.hasOwn` na tabela do lifecycle A11Y (mesma metodologia do PERF, contrato separado) | `core/lifecycle.cjs` | Estado herdado, `null` e `history` inválido com `LifecycleError` | Baixo |
| A11Y-10 | `parseArgs` trata próximo argumento iniciado por `--` como valor ausente | `runtime/run-axe.cjs` | Flag sem valor com mensagem explícita | Baixo |
| A11Y-11 | Sanitizar `engineVersion` com `isSafeToken`/`sanitizeText` e limite | `runtime/artifact-store.cjs` | Canário/CRLF ausente do `axe-summary.json` | Baixo |
| A11Y-12 | `hasAccessibility` exige objeto ou `null`; tipo inválido vira `invalidAccessibilityResult` | `core/core.cjs` | Capability retornando string não resulta `completed` | Baixo |
| A11Y-13 | Validar o resultado serializado ou alinhar profundidade/limites entre record e sanitizador | `core/record.cjs` | Record validado igual ao JSON persistido | Baixo |
| A11Y-14 | `get` devolve a view no instante (ou documenta estado bruto); `revokeByIncident` valida `at` antes do loop | `core/authorization-ledger.cjs` | Teste de expiração e `at` inválido | Baixo |
| A11Y-15 | Congelar profundamente o `value` selado ou reverificar no uso | `helpers/sanitize.cjs` | Mutação do selado falha ou é detectada | Baixo |
| A11Y-16 | Redação textual em passada única com placeholders, sem reprocessar pseudônimos já emitidos | `core/shared.cjs` | IDs aninhados não corrompem pseudônimos | Baixo |
| A11Y-17 | `verify-run-artifacts` exige arquivo regular (`isFile()`), recusando symlink | `runtime/verify-run-artifacts.cjs` | Symlink recusado | Baixo |
| A11Y-18 | Alinhar `field-levels` ao request contract ou marcar explicitamente como aspiracional | `core/field-levels.cjs`, docs | Teste de coerência | Baixo |
| A11Y-19 | Decidir se `runId` numérico é token seguro (ajustar `SAFE_TOKEN` ou o contrato) e documentar | `core/shared.cjs`, `core/record.cjs` | `runId:'12345'` preservado ou decisão registrada | **Decisão de intenção** |
| A11Y-20 | Recusar run dir existente ou versionar (`runId` + sufixo) | `runtime/artifact-store.cjs` | Duas execuções com mesmo `runId` não se sobrescrevem | Baixo |

### 12.3 PERF (`e2e/a11y/perf/`)

| ID | Correção | Arquivos | Teste de encerramento | Risco/dependência |
|---|---|---|---|---|
| PERF-01 | Definir forma canônica única entre record e publicação (aplicar a policy na projeção ou comparar formas normalizadas no gate); alinhar profundidade (`> 6` × `>= 6`), origem com `/`, URL com query e renomeação de chaves | `perf/core/record.cjs`, `helpers/sanitize.cjs` | `toPerfRecord(saída real) → sanitizeForDestination → exportPerfRecord` aprova com autorização válida e nega sem ela | **Decisão**: forma canônica |
| PERF-02 | Projeção limitada explícita de arrays com marcador/contador; não contar o marcador em `maxKeys`; registrar no manifesto | `perf/core/record.cjs` | 50/51 itens e chaves com contagem no manifesto | Baixo |
| PERF-03 | Aplicar redação textual ao record final; mínimo de 8 no contrato ou redação por fronteira de token para IDs curtos | `perf/core/record.cjs`, `perf/core/shared.cjs`, `perf/core/request-contract.cjs` | Canário em todos os campos textuais e ID curto | Baixo |
| PERF-04 | Em `rejected`, projetar `null` no campo estrutural inválido preservando `validationErrors` | `perf/core/record.cjs` | Cada campo inválido serializa com `null` e erro | Baixo |
| PERF-05 | Impor invariantes status×evidência do Core no record (ou declarar envelope puro e documentar) | `perf/core/record.cjs` | Uma asserção por combinação | **Decisão** |
| PERF-06 | Vincular `sanitized.destination`/`outputType`/`capability` aos argumentos do gate quando houver policy PERF; documentar o interino | `perf/core/publication-gate.cjs` | Destino/outputType divergente negado | Depende da policy de performance |
| PERF-07 | Regra própria de projeção de IDs de execução (dígitos permitidos) em vez de `SAFE_TOKEN` | `perf/core/record.cjs` | `runId` numérico de CI preservado ou decisão documentada | Baixo |
| PERF-08 | Atribuir `performance.trace` antes de calcular `scopeCollected` | `perf/adapters/cdp-perf-adapter.cjs` | `['trace']` e `['trace','paint']` em `scopeCollected` | Baixo |
| PERF-09 | Implementar injeção de sessão no contexto ou recusar `authenticated` para `cdp` com código próprio; no mínimo nota em `meta.notes` | `perf/core/request-contract.cjs`, `perf/adapters/cdp-perf-adapter.cjs` | Teste por opção escolhida | **Decisão** (nunca simular autenticação) |
| PERF-10 | Implementar, recusar por capability ou registrar nota para `sampleIntervalMs`, `theme`, `hasTouch`, `orientation`, `scenario.interactions`; documentar tabela em `cdp-adapter.md` | adapter, request-contract, docs | Um teste por campo | Baixo |
| PERF-11 | Propagar `state.*Error` para `meta.observerErrors`/notas; `cls:null` quando observer falhou sem entradas | `perf/adapters/cdp-perf-adapter.cjs`, `perf/core/vitals.cjs` | Sandbox `vm` com observer que lança | Baixo |
| PERF-12 | Contar animação descartada uma vez (conjunto de ids) e documentar `withJank` como frames perdidos | `perf/adapters/cdp-perf-adapter.cjs`, `cdp-adapter.md` | 501 animações × 3 ticks → `dropped.animations === 1` | Baixo |
| PERF-13 | Adicionar `complete`/`error` ao resumo do trace e nota em `meta` | `perf/adapters/cdp-perf-adapter.cjs` | Timeout de `tracingComplete` marca incompleto | Baixo |
| PERF-14 | Ligar falha de `uninstall`/screencast a `cleanupError`+`cleanupWarning` (sem mudar status), ou documentar notas; impedir restauração falha silenciosa | `perf/core/core.cjs`, adapter, `perf/core/record.cjs` | `uninstall` falhando → aviso presente | **Decisão** sobre status |
| PERF-15 | Congelar o objeto externo devolvido por `assertLifecycle` | `perf/core/lifecycle.cjs` | `Object.isFrozen` | Baixo |
| PERF-16 | Script de reconciliação dos números do P11 a partir do extrato + correção do texto | `perf/docs/evidencias/`, doc | Todo número reproduzível por script | Baixo |
| PERF-17 | Rastrear individualmente os 10 registros `color|button` ou reclassificar como candidata | evidência P11 | Classificação por registro | Baixo |
| PERF-18 | Marcar `performance.md` como histórico datado ou atualizar com ponteiro | `perf/performance.md` | Sem afirmação de ausência de medições como atual | Baixo |
| PERF-19 | Limitação declarada do envelope aberto (Alternativa B); sem denylist improvisada | docs | Decisão A/B do proprietário | **Decisão** |

### 12.4 Helpers e segurança (`e2e/helpers/`)

| ID | Correção | Arquivos | Teste de encerramento | Risco/dependência |
|---|---|---|---|---|
| HELP-01 | Derivar a alternância textual da mesma regra normalizada de `isSensitiveKey` (case-insensitive, separadores opcionais, remoção de format chars) | `helpers/sanitize.cjs` | Paridade `isSensitiveKey(k)` × `sanitizeText(k=X)` para toda chave, incluindo camelCase e zero-width | Médio (falsos positivos textuais) |
| HELP-02 | Para `cookie`/`set-cookie`, mascarar até o fim da linha ou cada par; para valor iniciado por `{`/`[`, mascarar o bloco balanceado | `helpers/sanitize.cjs` | Cookie multipar e JSON embutido sem valores originais | Baixo |
| HELP-03 | Regra explícita de userinfo em qualquer esquema (`scheme://user:senha@`), substituindo só a senha | `helpers/sanitize.cjs` | DSN em `localhost`/host interno mascarado | Baixo |
| HELP-04 | Aplicar `maxString` (truncar/bloquear) aos ramos URL e BigInt | `helpers/sanitize.cjs` | URL longa e BigInt dentro do limite | Baixo |
| HELP-05 | Antes do rename de volta, exigir que o diretório não exista; depois, reler `owner.json` e conferir identidade, falhando fechado | `helpers/retention-async.cjs` | Teste multiprocesso com janela do diretório vazio sem dois donos | Médio |
| HELP-06 | Normalizar `agora` uma única vez (timestamp validado por `utcDay`) ou rejeitar string com `rejected` | `helpers/retention.cjs` | ISO string remove expirado ou retorna `rejected`; nunca `completed` com expirados não processados | Baixo |
| HELP-07 | Reutilizar `secureSessionFile` (chmod + verificação) ou escrever tmp 0600 + rename; recusar symlink | `helpers/identity.cjs` | Arquivo 0644 reescrito fica 0600; symlink recusado | Baixo |
| HELP-08 | Recusar/omitir Buffer e typed arrays; `WeakSet` de ciclos; `setOwn`; preservar e-mail só escalar na chave própria | `helpers/identity.cjs` | Testes Buffer, ciclo, `__proto__` e array sob `email` | Baixo |
| HELP-09 | Não exportar o Set mutável; exportar só o predicado ou cópia congelada | `helpers/policy-vocabulary.cjs` | Mutação externa não altera `isSupportedPolicyVersion` | Baixo |
| HELP-10 | Memoizar por identidade (`WeakMap`) mantendo detecção de ciclo por caminho, e/ou contador de nós | `helpers/sanitize.cjs` | DAG compartilhado com visitas lineares | Médio |
| HELP-11 | Fonte única de mascaramento ou justificar/documentar a diferença com teste do máximo exposto | `helpers/identity.cjs`, `helpers/sanitize.cjs` | Teste cruzado das implementações | Baixo |
| HELP-12 | Sanitizar `Error.name` em `sanitizeValue` | `helpers/sanitize.cjs` | Nome com e-mail/token ausente na saída | Baixo |
| HELP-13 | Manter `VALIDATION_PENDING`: o proprietário apresenta a evidência ou re-ratifica a aprovação C07 | `helpers/policy-vocabulary.cjs`, docs | Evidência anexada ou re-ratificação registrada | **Decisão humana** |
| HELP-14 | Módulo compartilhado de formas de segredo/marcadores + teste round-trip sanitização→classificação | `helpers/sanitize.cjs`, `a11y/core/classification.cjs` | Teste de contrato cruzado que falha na divergência | Baixo |

### 12.5 Specs E2E (`e2e/livro-caixa/`)

| ID | Correção | Arquivos | Teste de encerramento | Risco/dependência |
|---|---|---|---|---|
| E2E-01 | Remover projeto `lia`; adicionar projetos para `cartoes`, `integracao`, `receivables` somente após consertá-las, ou corrigir README para "não executado" | `playwright.config.cjs`, `e2e/README.md` | `--list` cobre todos os specs | **Decisão A/B** |
| E2E-02 | Reescrever `cartoes.spec.js` como fluxo real de UI e oráculo no processo Node; remover regra duplicada no `evaluate` | spec de cartões | Mutação na regra do app faz falhar | Alto esforço |
| E2E-03 | Corrigir `beforeEach(({ page }))`; importar oráculos no Node; comparar DOM/Firestore; remover `window.*` inexistentes e `round2` no browser | specs de integração | Executa sem `ReferenceError` e detecta alteração do oráculo | Alto esforço |
| E2E-04 | Corrigir `const banksTotal` e importar `round2` de `./money`; criar `dashboard-movimento.test.mjs`; ou remover o módulo e a spec | `oracles/dashboard-movimento.js` | `node --check` e teste importando | Baixo |
| E2E-05 | `d.fields.desc`; id por `saved.path.split('/').pop()`; cleanup garantido | `receivables.spec.js` | Passa em conta limpa e sem documento órfão | Baixo |
| E2E-06 | O teste cria seus próprios investimentos (ou reset+seed); segundo teste com caso vazio explícito | `agrupamento.spec.js` | Passa isolado em conta nova e detecta alteração do agrupamento | Baixo |
| E2E-07 | Reescrever testes placebo para importar o módulo real ou removê-los; renomear os que restarem; ajustar contagens | testes de oráculo | Cada teste importa artefato real | Baixo |
| E2E-08 | Separar "testes de domínio" de "oráculos independentes"; revisar a regra no README | `oracles/*`, `e2e/README.md` | `rg "from .*js/"` só em casos rotulados | Baixo |
| E2E-09 | Centralizar `round2` em `money.js`; decidir a regra de percentual de progresso; endurecer `parseBRL` sem vírgula | `oracles/money.js`, `card.js`, `goal.js` | Casos `1.005`, 99,5% e `R$ 1.234` | Baixo |
| E2E-10 | Consolidar oráculo de cartão; extrair `expandAllInstitutionGroups`; reutilizar `money.round2` | `oracles/card.js`, `cartao-fatura.js`, specs | Sem duplicatas por `rg` | Baixo |
| E2E-11 | Cada teste cria o estado que consome ou `beforeEach` com reset; cleanup por suíte; `.serial` só onde a sequência é o objeto | specs seriais | Teste isolado por `--grep` em conta limpa | Médio |
| E2E-12 | Substituir valores absolutos por invariantes; derivar contagens do catálogo | `inicio.spec.js`, `metas.spec.js`, `categorias.spec.js` | Mudança de tema/catálogo sem mudança de regra não falha | Baixo |
| E2E-13 | Contar subcategorias por texto normalizado (`/^...$/i`) ou lista sem duplicata `toLowerCase()` | `categorias.spec.js` | Duplicata com caixa diferente falha | Baixo |
| E2E-14 | Calcular contraste real; ler `gridTemplateColumns`; conferir Firestore e reload; poll de "não-Salvo"; isolamento com valor distinto na conta B | `orcamento.spec.js` | Mutações de layout/cor/vazamento falham | Médio |
| E2E-15 | Substituir esperas fixas por condição observável; manter e justificar as exceções | `a11y-runtime.spec.js`, `orcamento.spec.js`, `investimentos.spec.js`, visual | Três runs consecutivas sem flake | Baixo |
| E2E-16 | Mascarar e-mail na origem (`identity.maskEmail`) em anexos/logs | `smoke.spec.js`, `inicio.spec.js`, `qa.setup.js` | Busca sem e-mail completo nos anexos | Baixo |
| E2E-17 | `cdp-smoke.sh`: perfil temporário por execução, estado QA explícito, checar exit codes, sem `pkill` amplo | `smoke/cdp-smoke.sh` | Duas execuções limpas idênticas e sem processo residual | Baixo |
| E2E-18 | Remover PNGs/saídas do versionamento ou definir política de retenção documentada | `visual/**`, `.gitignore` | `git ls-files 'e2e/livro-caixa/visual/**/*.png'` vazio ou política | Baixo |
| E2E-19 | Scripts visuais encerram ≠ 0 quando o manifesto contiver falhas; adicionar asserts | `visual/*.mjs`, `*.cjs` | Captura com falha encerra ≠ 0 | Baixo |
| E2E-20 | Mover/renomear `cancelamento-fisico` como cobertura do harness, não do produto | `smoke/cancelamento-fisico.spec.js`, README | Matriz não o apresenta como cobertura funcional | Baixo |
| E2E-21 | Remover ternário tautológico e round-trip do próprio oráculo | `metas.spec.js:184,319` | Linhas substituídas e testes verdes | Baixo |
| E2E-22 | Filtrar por `impact` ou corrigir o comentário/título; aguardar renderização observável | `a11y-runtime.spec.js` | Mutação: violação moderada não falha, séria falha | Baixo |
| E2E-23 | Criar documento real como dono (leitura/atualização/exclusão); tentativa cross-account com token B exigindo 403 e ausência confirmada; cleanup com asserção | `seguranca/regras-firestore.spec.js` | Falha se as regras permitirem escrita cruzada | Médio; exige CI Linux |
| E2E-24 | Documentar o risco residual do `storageState` com `indexedDB` e garantir que a artifact-policy o exclui | `auth/qa.setup.js`, `e2e/README.md`, `helpers/artifact-policy.cjs` | Teste que falha se o arquivo entrar em artefato | Baixo |
| E2E-25 | Já corrigido (`0af62316`): `waitDialog(page, dialogs, texto)` | `investimentos/crud.spec.js` | E2E CI 113/113 | Encerrado |

### 12.6 Infraestrutura (`e2e/scripts`, `e2e/cdp`, workflows)

| ID | Correção | Arquivos | Teste de encerramento | Risco/dependência |
|---|---|---|---|---|
| INFRA-01 | Mesma correção de E2E-01 (projetos + remoção de `lia`) | `playwright.config.cjs` | `--list` completo | Decisão A/B |
| INFRA-02 | Definir `PLAYWRIGHT_LAST_RUN_OUTPUT_FILE=e2e/.artifacts/last-run.json` no job (vale para FULL e LAST-FAILED) ou cachear o caminho real `test-results/.last-run.json` | `.github/workflows/code-e2e.yml` | Run seguinte registra `CACHE MODE: LAST-FAILED` e restaura | Baixo |
| INFRA-03 | Unificar o vocabulário de cleanup (`OK`/`OK (já excluída)` × `PASS`) com teste unitário de `resumirCleanup` | `e2e/scripts/cache-meta.cjs` | Summary real → `ok:true` | Baixo |
| INFRA-04 | `set -o pipefail` (ou capturar `$?` em arquivo antes do `tee`) | `.github/workflows/retention.yml` | Token inválido falha o job e dispara alerta | Baixo |
| INFRA-05 | Adicionar gatilho `pull_request` (guardas de cache já existem) ou documentar E2E como pós-merge/manual | `.github/workflows/code-e2e.yml` | Run com `event: pull_request` | **Decisão** (custo de CI) |
| INFRA-06 | Exit 1 quando `cleanup.firestore`/`cleanup.auth` não forem OK, houver `errosDoHarness`, ou conta criada sem exclusão confirmada | `e2e/cdp/tools/app-check.mjs` | Cleanup FAIL injetado → exit 1 com motivo | Baixo |
| INFRA-07 | Allowlist do que servir (ou diretório temporário), negar dotfiles e `e2e/.state`, validar `realpath` | `e2e/cdp/core/static-server.cjs` | `.env.local`/`qa-session.json` → 403/404; `index.html` → 200 | Médio |
| INFRA-08 | Derivar os arquivos dos `src` de `index.html` ou varrer `js/` recursivamente; corrigir o comentário | `e2e/scripts/syntax-check.cjs` | Contagem = módulos carregados; arquivo inválido reprova | Baixo |
| INFRA-09 | Criar `code:cdp` e incluir no CI | `package.json`, workflows | CI executa 30 testes CDP | Baixo |
| INFRA-10 | Aplicar `sanitizeText` nos campos livres do `app-check` antes de gravar | `e2e/cdp/tools/app-check.mjs` | Mensagem com e-mail/token mascarada no artefato | Baixo |
| INFRA-11 | Reconciliar catálogo com o DOM estático + teste com allowlist de dinâmicos | `e2e/cdp/core/panel-catalog.cjs` | Teste catálogo×DOM | Baixo |
| INFRA-12 | Exigir proveniência/frescor do results; renderizar `raw.errors`; reconciliar `stats`; data em `America/Sao_Paulo` (ou rotular UTC); renomear "Specs"→"Testes" | `e2e/reports/generate-report.cjs` | Sem raw fresco → BLOCKED explícito; erro global visível | Baixo |
| INFRA-13 | Atualizar guia/README ao estado real (trace off é decisão de segurança; caminhos reais; nome do artefato/job) | docs | Guia confere com `playwright.config.cjs` e workflow | Baixo |
| INFRA-14 | Remover o step morto e usar o output `flags` (ou eliminar a duplicação) | `.github/workflows/code-e2e.yml` | YAML sem referências mortas | Baixo |
| INFRA-15 | Reler com backoff antes de declarar lock inválido, ou publicar por `link`/`rename` atômico | `e2e/scripts/run-code-lock.cjs` | Teste concorrente com atraso injetado → "lock ativo" | Médio (hipótese) |
| INFRA-16 | Tratar `res.signal` como falha; usar o `cli.js` local do Playwright | `e2e/scripts/list-tests.cjs` | `spawnSync` com signal → exit ≠ 0 | Baixo |
| INFRA-17 | Adquirir `run-code-lock`, portas efêmeras, limpar artefatos antes e só ler com `status === 0` | `e2e/scripts/run-c4-r26.cjs` | Concorrência recusada; artefato antigo não lido | Médio |
| INFRA-18 | Decisão registrada: manter runtime PERF manual documentado ou criar job `workflow_dispatch` no `a11y.yml` com upload do JSON | `a11y.yml`, docs | Decisão registrada | **Decisão** |

### 12.7 Achados antigos ainda abertos (§11)

Os 16 `ABERTA CONFIRMADA` e 12 `PARCIAL` já estão mapeados acima por ID novo quando aplicável (ex.: CFG-03 ↔ E2E-01/INFRA-01, CFG-06 ↔ E2E-09, CFG-13 ↔ E2E-08, CFG-15 ↔ HELP-11, REV-21 ↔ E2E-15, REV-19 ↔ INFRA-05). Os sem equivalente direto (CFG-04 trace reativado, CFG-05 backup duplo, CFG-07 contagens do README, CFG-10 índice de docs, CFG-11 e-mail cru, CFG-17 resíduos, REV-10 P07) recebem correção própria nas ondas 2–3.

### 12.8 Dependências de decisão humana

| Decisão | Achados dependentes |
|---|---|
| Formato de codificação canônica / regeneração de digests | A11Y-05 |
| Intenção de re-decidir exceção aprovada | A11Y-08 |
| `runId` numérico é token seguro? | A11Y-19 |
| Invariantes status×evidência no record PERF | PERF-05 |
| Perfil autenticado no adapter CDP (aplicar, recusar ou notar) | PERF-09 |
| Falha de cleanup PERF altera status? | PERF-14 |
| Projetos Playwright: adicionar (A) ou corrigir README (B) | E2E-01, INFRA-01 |
| E2E em pull request? | INFRA-05 |
| Runtime PERF na CI? | INFRA-18 |
| Evidência da delegação C07 de 10/12 ou re-ratificação | HELP-13 (F09) |
| CSS/HTML de produto para as candidatas de reduced motion | P11 (fora desta branch) |
| Schema discriminado por capability (Alternativa A) | P06 PERF |
| Integração do lifecycle ao Core | P05 |

### 12.9 Observações não bloqueantes

Itens fora do escopo que não geram tarefa nesta rodada: `tab-content-enter` referenciado sem keyframes (higiene de CSS), duplicação documental B7 (REV-23) e snapshots antigos do Notion (REV-13). Registrados apenas para não se perderem.


---

## 13. Soluções aprofundadas (estudo de implementação)

> Estudos derivados da leitura do código no HEAD por subagentes dedicados. Nenhuma solução foi executada nem testada neste relatório; os testes de encerramento indicam como validar.

### 13.1 A11Y

**A11Y-01 — limites do validador menores que a saída emitida**
- Atual: `record.cjs:140,168,227,369`; `sanitize.cjs:73-76,142` (também 116,134).
- Solução: reservar espaço para o marcador em `truncateUnicode` (`maxString - MARKER.length` + `MARKER`) e, em objetos/Map/Set, percorrer `maxItems - 1` quando houver excedente antes de gravar o marcador `…`; no Set, só empurrar o marcador se `out.length < maxItems`. Alternativa restrita ao record: passar `maxItems: maxKeys - 1` e `maxString: maxWarningLength - marcador`.
- Testes: `sanitize-value.test.cjs` (truncamento em code points; nunca exceder `maxItems`); `record.test.cjs` (objeto de 50 chaves e warning de 300 chars serializam sem lançar).
- Risco: `sanitizeValue` é compartilhado por PERF/relatórios/evidência → saídas encolhem 1 item/marcador. `record.cjs:168 maxRoute` ainda sem alinhamento (truncar ou anular).

**A11Y-02 — inteiros não seguros aceitos no request**
- Atual: `request-contract.cjs:17-19,167-168,229` (`Number.isInteger && > 0`).
- Solução: `Number.isSafeInteger(value) && value > 0` (mesmo predicado do record em `record.cjs:253-255,284-288`). Espelhar no PERF (`perf/core/request-contract.cjs`).
- Testes: viewport/runAttempt com `1e21` e `2**53` rejeitados; `1` ok.
- Risco: nenhum para valores válidos.

**A11Y-03 — allowlist de capability contornável**
- Atual: `request-contract.cjs:243` `CAPABILITY_POLICIES[request.capability.id] || null`.
- Solução: reutilizar `capabilityPolicy(id)` de `helpers/policy-vocabulary.cjs` (usa `hasOwnProperty`) e ler `request.capability.id` uma única vez.
- Testes: `__proto__`, `constructor`, `toString` → `capability_not_allowed`; `collectAccessibility` ok.
- Risco: nenhum.

**A11Y-04 — `__proto__` próprio perdido na pseudonimização**
- Atual: `shared.cjs:60-68` (e `:101`) `out[key] = ...`.
- Solução: `Object.defineProperty(out, key, { value: ..., enumerable: true, writable: true, configurable: true })` mantendo `out = {}` (protótipo nulo quebraria `deepStrictEqual` de consumidores). Idem em `pseudonymizeRequestIdTextDeep`.
- Testes: `non-conventional.test.cjs` com `__proto__` próprio: `hasOwn`, `getPrototypeOf === Object.prototype`, sem poluição global.

**A11Y-05 (ALTO) — digest canônico não injetivo**
- Atual: `publication-gate.cjs:41-49` `out[key] = canonicalize(value[key])`; `digestOf` em 55-57; uso em 222/233.
- Solução: `canonicalize` com acumulador `Object.create(null)` + `defineProperty`; rejeitar (via try/catch existente em 221-225 → `artifact_unserializable`) `undefined`, funções/símbolos, buracos de array, não-finitos e objetos não simples; detectar ciclos por caminho. Para artefatos JSON comuns a saída é byte-idêntica, preservando digests existentes.
- Testes: `publication-gate.test.cjs` — `{a:undefined}` e `[,1]` lançam; `__proto__` é chave própria; autorização de A não aprova B.
- **Decisão**: formato de codificação canônica e regeneração de digests de autorizações antigas.

**A11Y-06 — getters/proxies hostis escapam do Core**
- Atual: `errors.cjs:87-108`; `core.cjs:121-131`; `request-contract.cjs:261-270`; `sanitize.cjs:107-111`.
- Solução: `safeGet(o,k)` com try/catch em todas as leituras de `buildSafeError`, `contextWithCapabilityRequestId` e `normalizeCause`; `Object.keys` guardado em `camposOmitidos`; `validateRequest` e o `catch` do Core com fallback literal; `instanceof` guardado no sanitizador e retorno `[unreadable]` antes do `finally`.
- Testes: getter hostil em `operationError` → `runCore` resolve `failed`; `theme` com getter → `rejected`; Proxy com `getPrototypeOf` hostil → `sanitizeValue` devolve `[unreadable]`.
- Risco: `[unreadable]` pode mascarar bugs reais do sanitizador.

**A11Y-07 — classe e relógio da exceção não validados**
- Atual: `incident.cjs:120-127`.
- Solução: importar `CLASSES`; exigir classe conhecida (`invalid_classification`) e `agora` número finito (`invalid_agora`) antes da expiração e da regra de 30 dias; endurecer `isExceptionExpired` para `at` inválido.
- Testes: `C9`/`undefined` rejeitados; `agora: NaN/Infinity` rejeitados.

### 13.2 PERF

**PERF-01 (MÉDIO) — record real não é publicável**
- Atual: `perf/core/record.cjs:123-148`; `helpers/sanitize.cjs:204,283`. Reproduzido: `sanitizeForDestination(toPerfRecord(saída CDP))` → `blocked:true / limit_cycle_or_unsupported_type`; folhas em profundidade 7 contra `policyWalk` que bloqueia em `depth >= 6`.
- Solução: alinhar forma canônica única — `safeOrigin` com `/` final; iniciar `checkSanitized` na profundidade do record (performance = 1, operationError.context = 2); usar os MESMOS limites da policy do gate em vez de constantes paralelas; normalizar URL (sem query) e chaves como o sanitizador já fará na publicação; e trocar o teste sintético por saída real do adapter.
- Testes: `perf/tests/record.test.cjs` "real adapter record is publishable" (fake CDP → adapter → Core → toPerfRecord → sanitizeForDestination → `blocked:false`, `deepEqual(sanitized.value, record)`, `exportPerfRecord` aprovado com autorização); origem `'https://example.test/'`.
- **Decisão**: forma canônica e limites (policy própria PERF × reutilizar A11Y) e se a profundidade sobe na policy ou o payload é achatado.

**PERF-09 (MÉDIO) — perfil autenticado aceito e não aplicado**
- Atual: `perf/core/request-contract.cjs:239-263`; adapter `:620-684`; record `:138`.
- Solução recomendada (sem simular autenticação): recusar quando a capability não suporta sessão — `profiles: ['public']` em `PERF_CAPABILITY_POLICIES.cdp` e `profile_authenticated_unsupported`. Alternativa mínima: nota explícita em `meta.notes`. Aplicar sessão real exigiria storageState/cookies e é grande.
- Testes: request authenticated → erro; Core rejeita antes de `collect`.
- **Decisão**: aplicar, recusar ou notar.

**PERF-11 — erros de observer não propagados; CLS 0 sem observação**
- Atual: adapter `:231-317,339-393,806-931`; `vitals.cjs:64-86`.
- Solução: após o collect, mapear `collected.*Error` para `meta.observerErrors` + notas; no paint, quando `layoutShiftError` e lista vazia, passar `layoutShifts: null`; em `vitals.cjs`, `computeCls(null) → null` (mantendo `[] → 0`).
- Testes: sandbox `vm` com observer que lança → erro visível; `cdp-adapter.test.cjs` espera `vitals.cls === null` e nota; `vitals.test.cjs` cobre null × [].

**PERF-12 — contagem de animações descartadas por frame**
- Atual: adapter `:45-54,164-171,194-229,205-208`; resumo `:550-572,853`.
- Solução: `Set` de chaves descartadas → incrementar `dropped.animations` uma vez por animação; renomear/documentar `withJank` como frames perdidos (alias mantém compatibilidade).
- Testes: `page-scripts.test.cjs` 501 animações × 3 ticks → `dropped.animations === 1`; `summary.droppedFrames === frames.droppedFrames`.

**PERF-13 — trace incompleto indistinguível**
- Atual: adapter `:124-127` (`waitForEvent(...).catch(() => null)`), resumo `:139-150`.
- Solução: guardar o resultado do `waitForEvent` e o erro de `Tracing.end`; devolver `complete`/`traceError` no resumo; nota em `meta.notes` quando incompleto; timeout injetável para teste.
- Testes: sessão que não emite `tracingComplete` → `trace.complete === false` e nota.

**PERF-14 — falhas de cleanup só em notas**
- Atual: `perf/core/errors.cjs:127-133` (`composeErrors` sem uso); `core.cjs:126-132`; adapter `:785-797`; `perf-run.cjs:115-120`; `record.cjs:143`. O campo `cleanupError` recente só tem consumidor, nenhum produtor.
- Solução: o adapter deve devolver `cleanupError` (ex.: `UninstallFailed`, `ScreencastStopFailed`) em vez de só nota; o Core usa `composeErrors` para derivar `cleanupWarning`; o record já o projeta.
- Testes: `core.test.cjs` (adapter devolve performance+cleanupError → `result.cleanupError` e `cleanupWarning`); `cdp-adapter.test.cjs` (`PERF:uninstall` com erro → `cleanupError.name`).
- **Decisão**: falha de cleanup mantém `completed` com aviso ou vira `incomplete`/exit ≥ 1.

### 13.3 E2E

**E2E-02 — spec de cartões sem UI nem oráculo**
- Solução: reescrever como fluxo real (QA session + `app.openTab('cards')` + criar cartão/compra pelos seletores `#cardNome/#cardLimite/...`, `#purchaseDesc/#purchaseValue/...`), ler UI (`parseCurrency`) e persistência (`listCollection` cards/purchases), comparar no Node com `oracles/card.js`/`cartao-fatura.js`, cleanup em `finally`.
- Encerramento: mutação na regra do app faz falhar; teste `oracles/card.test.mjs` para os casos puros.

**E2E-05 — receivables `d.desc`/`saved.id`**
- Solução: `listCollection` devolve `{ path, fields }`; usar `d.fields.desc`, `createdId = saved.path`, `receivableAmount({ id: saved.path.split('/').pop(), ...saved.fields })` e cleanup no `finally` com o path completo.
- Encerramento: passa em conta limpa e não deixa `CODE_TEST_RECV_*`.

**E2E-01/INFRA-01 — specs sem projeto e `lia` órfão**
- Opção B (recomendada agora): corrigir README (`--project=<nome>` só para suítes configuradas; `cartoes/integracao/receivables` rodam pelo caminho do arquivo; "sim (CI, sem projeto dedicado)") e remover o projeto `lia`.
- Opção A: adicionar projetos `cartoes`, `integracao`, `receivables` após as specs serem consertadas; muda a seleção padrão e o tempo de run.
- Teste estático: toda pasta com `*.spec.js` tem projeto ou exceção documentada.

### 13.4 Helpers

**HELP-06 — `agora` ISO desativa a retenção**
- Atual: `retention.cjs:55-56` e o mesmo bug em `filterRestorable:207`.
- Solução: normalizador `timestampMs(valor)` (número finito ou string parsável; senão `null`), aplicado uma vez a `agora` (lançar/ser `rejected` se inválido) e a `modificadoEm` (manter com motivo `mtime-invalido`).
- Testes: `agora` ISO com item de 8 dias → expira; `agora` inválido → erro; `modificadoEm` inválido → preservado.

**HELP-01 — vocabulário textual diverge de `isSensitiveKey`**
- Atual: `sanitize.cjs:19-25` × `:70-71`.
- Solução: derivar a alternância textual da mesma regra normalizada (`sessionid`, `clientSecret`, `privateKey`, `xapikey`, `setCookie`, `refreshToken`, `accessToken` etc. já são sensíveis em `isSensitiveKey`) ou aplicar o predicado sobre o nome capturado.
- Testes: para toda chave `k` com `isSensitiveKey(k)`, `sanitizeText(`${k}=SEGREDO`)` não contém o segredo.

**HELP-02 — chave sensível mascara só o primeiro token**
- Atual: `sanitize.cjs:40-46`.
- Solução: para `cookie`/`set-cookie`, mascarar até o fim da linha; para valor iniciado por `{`/`[`, mascarar o bloco balanceado; manter `***` para caber no vocabulário atual.
- Testes: `cookie: sid=abc; theme=dark` → sem valores; `{"client_secret":"a b c"}` mascarado.

**HELP-05 — renovação/liberação sobre diretório vazio de concorrente**
- Atual: `retention-async.cjs:344-402`.
- Solução fail-closed: nunca `rename` de volta sobre caminho existente; antes do rename, exigir ausência do destino (ou lock `${dir}.restore` com `wx`); se houver diretório sem dono, preservar a quarentena em `quarentenasOrfas` e retornar falha. No release já se remove a quarentena (não há rename), corrigir só os rollbacks.
- Testes: multiprocesso com hook de pausa → `renovar()` false, dono do concorrente nunca sobrescrito, quarentena preservada.

### 13.5 Infraestrutura

**INFRA-02 — cache LAST-FAILED inalcançável**
- Solução: definir `PLAYWRIGHT_LAST_RUN_OUTPUT_FILE=e2e/.artifacts/last-run.json` no step de execução (leitura e escrita usam o mesmo arquivo) ou cachear `e2e/.artifacts/test-results/.last-run.json`.
- Teste: `cache-workflow.test.cjs` verifica a variável no YAML ou o caminho cacheado.

**INFRA-03 — vocabulário de cleanup divergente**
- Solução: aceitar `OK`/`OK (já excluída)` (e manter `PASS`/`SKIP` legados) em `cache-meta.cjs:39-40`; teste unitário de `resumirCleanup` com summary real.

**INFRA-04 — falha de retenção mascarada por `tee`**
- Solução: `set -euo pipefail` no step de `.github/workflows/retention.yml:46` (ou capturar `$?` em arquivo antes do `tee`).
- Teste: lint do YAML ou shellcheck em CI.

**INFRA-06 — `app-check` sai 0 com cleanup FAIL**
- Solução: exit 1 quando `cleanup.firestore/auth` não forem OK, houver `errosDoHarness` ou conta criada sem exclusão confirmada; extrair `exitCode(relatorio)` testável.

**INFRA-07 — servidor estático expõe o repo inteiro**
- Solução: negar dotfiles, `.git`, `.github`, `node_modules`, `.state`, `.env*`, `.artifacts`, `.bak/.backup-*`; manter allowlist de extensões; validar `realpath`; teste com `index.html` 200 e `.env`/`.state` 403.
- **Decisão**: lista exata do que o servidor deve servir.

### 13.6 Observações do estudo
- Os estudos confirmam que os problemas A11Y-02/-03/-05 se repetem nas cópias PERF (`perf/core/shared.cjs`, `errors.cjs`, `request-contract.cjs`, `publication-gate.cjs`); a correção deve ser aplicada por contrato, sem fundir os módulos.
- Nenhuma solução proposta nesta seção foi executada; o estado da B6/B7/PERF não muda.


---

## 14. Soluções aprofundadas — onda 2

> Verificados no HEAD atual por subagentes; nenhum destes estava `RESOLVIDO` até a data. Formato: local · correção · teste de encerramento · risco/decisão.

### 14.1 A11Y (restantes)

| ID | Local | Correção | Teste | Risco |
|---|---|---|---|---|
| A11Y-08 | `incident.cjs:170-201` | `approved` é terminal: rejeitar re-decisão, ou criar `revokeException(reason,actor,at)` que registra nova trilha em vez de sobrescrever | Re-decidir aprovada → `terminal_state`; `revokeException` registra motivo | Decisão: intenção de re-decidir não documentada |
| A11Y-09 | `lifecycle.cjs:41-72` | Guardas `invalid_lifecycle` para `null`/não-objeto e `Object.hasOwn(ALLOWED_TRANSITIONS, state)` | `isTerminal(null)`, estado herdado, lifecycle `null` → `LifecycleError` | Baixo |
| A11Y-10 | `run-axe.cjs:43-50` | Só consumir como valor se `!next.startsWith('--')`; senão erro explícito "argumento exige valor" | `--url --store` falha com mensagem | Baixo |
| A11Y-11 | `artifact-store.cjs:78` | `engineVersion` com `isSafeToken` (ou `'redacted'`) | Canário/CRLF ausente do `axe-summary.json` | Baixo |
| A11Y-12 | `core.cjs:85-109` | `hasAccessibility` exige objeto ou `null`; tipo inválido → `invalidAccessibilityResult` | `accessibility:'x'` → `failed` | Baixo |
| A11Y-13 | `record.cjs:407-410` | Validar o resultado serializado (`assertRecordShape(JSON.parse(out))`) ou alinhar limites | Record de 512 chars/51 chaves: validado = persistido | Baixo |
| A11Y-14 | `authorization-ledger.cjs:82-86,118-132` | `get` devolve `view(entry, at)`; `requireInstant(at)` antes do loop em `revokeByIncident` | Expirada → `expired`; `at:'x'` → `invalid_at` | Baixo |
| A11Y-15 | `helpers/sanitize.cjs:285-301` | Congelar profundamente o `value` selado ou guardar digest e revalidar no uso | Mutação do selado falha ou invalida o selo | Baixo |
| A11Y-16 | `core/shared.cjs:75-83` | Substituição em passada única (placeholders), do ID mais longo para o mais curto, ignorando pseudônimos já emitidos | IDs aninhados não corrompem pseudônimos | Baixo |
| A11Y-17 | `verify-run-artifacts.cjs:24-32` | `entrada.isFile()` e `lstatSync(runDir)` sem symlink | Symlink em artefato e no run dir recusados | Baixo |
| A11Y-18 | `field-levels.cjs:15-36` | Derivar os níveis de `TOP_LEVEL_FIELDS` do request-contract ou rotular como aspiracional com teste de coerência | Todo MUST/SHOULD existe no request-contract e vice-versa | Baixo |
| A11Y-19 | `core/shared.cjs:18` | Regra própria para IDs de execução com dígitos iniciais (`RUN_ID_CI`) ou documentar o mascaramento | `runId:'12345'` preservado ou decisão registrada | Decisão de intenção |
| A11Y-20 | `artifact-store.cjs:115-141` | `run_dir_exists` se o diretório existir, ou versionar com sufixo | Duas execuções com mesmo `runId` não se sobrescrevem | Baixo |

### 14.2 PERF (restantes)

| ID | Local | Correção | Teste | Risco |
|---|---|---|---|---|
| PERF-02 | `perf/core/record.cjs:140-141,161-170` | Projeção limitada explícita com contador/marcador; não contar o marcador em `maxKeys`; registrar no manifesto | 50/51 itens e 51 chaves serializam | Baixo |
| PERF-03 | `perf/core/record.cjs:130-148` | `pseudonymizeRequestIdTextDeep` no record inteiro; fronteira de token para IDs curtos | Canário em todo campo textual; ID curto redigido por fronteira | Baixo |
| PERF-04 | `perf/core/record.cjs:240-246` | Em `rejected`, projetar `null` no campo estrutural inválido mantendo `validationErrors` | Cada campo inválido → `null` + erro | Baixo |
| PERF-05 | `perf/core/record.cjs:420-433,492-507` | Impor invariante do Core por status (rejected: perf null + erro; completed: perf objeto + erro null) ou declarar envelope puro | Asserção por combinação status×evidência | Decisão |
| PERF-07 | `perf/core/record.cjs:52-56,85-92` | Regra de projeção própria de IDs de execução espelhando `RUN_ID_CI`/`RUN_ID_LOCAL` | `runId` numérico preservado ou decisão | Baixo |
| PERF-08 | `perf/adapters/cdp-perf-adapter.cjs:966-975` | Calcular `scopeCollected` depois de atribuir `performance.trace` | `['trace']` e `['trace','paint']` em `scopeCollected` | Baixo |
| PERF-10 | `perf/adapters/cdp-perf-adapter.cjs:987-989` | Implementar, recusar por capability ou registrar nota para `sampleIntervalMs`, `theme`, `hasTouch`, `orientation`, `scenario.interactions`; documentar em `cdp-adapter.md` | Um teste por campo | Baixo |
| PERF-12 | `perf/adapters/cdp-perf-adapter.cjs:45-54,164-171,194-229,205-208` | `Set` de animações descartadas (contar 1× por animação); documentar `withJank` como frames perdidos (alias) | 501 animações × 3 ticks → `dropped.animations === 1`; `summary.droppedFrames === frames.droppedFrames` | Renomeação afeta perf-run/evidência |
| PERF-13 | `perf/adapters/cdp-perf-adapter.cjs:124-127,139-150` | Guardar resultado de `waitForEvent` e erro de `Tracing.end`; `complete`/`traceError` no resumo; timeout injetável | Sessão sem `tracingComplete` → `trace.complete === false` + nota | Baixo |
| PERF-15 | `perf/core/lifecycle.cjs:231` | `return Object.freeze({ state, history: Object.freeze(history), cancellation })` | `Object.isFrozen(assertLifecycle(createLifecycle()))` | Baixo |
| PERF-16 | `perf/docs/evidencias/P11-REDUCED-MOTION.md:222-223` | Criar `tools/reconcile-p11.cjs` que recalcula contagens/somas do extrato e corrigir o texto para a saída do script | Todo número do doc = saída do script | Baixo |
| PERF-17 | `perf/docs/evidencias/P11-REDUCED-MOTION.md:212` | Rastrear os 10 registros `color|button` individualmente (alvo/especificidade/inline) ou reclassificar como candidata | Classificação por registro | Baixo |
| PERF-18 | `perf/performance.md:10` | Marcar como histórico datado ou atualizar com ponteiro para `docs/evidencias/P11-REDUCED-MOTION.md` | Sem afirmação atual de "nenhuma medição" | Baixo |
| PERF-19 | `perf/docs/architecture.md:93-110` | Manter como limitação declarada da Alternativa B; sem denylist improvisada | Decisão A/B registrada | Decisão |

### 14.3 Helpers (restantes)

| ID | Local | Correção | Teste | Risco |
|---|---|---|---|---|
| HELP-03 | `sanitize.cjs:34` | Antes da regra de e-mail: `t.replace(/\b([a-z][a-z0-9+.-]*:\/\/)[^\s/@]+@/gi,'$1[REDACTED]@')` | DSN sem TLD não contém a senha | Baixo |
| HELP-04 | `sanitize.cjs:185-200,208` | Aplicar `maxString` (bloquear/truncar) aos ramos URL e BigInt | URL longa e BigInt → `blocked` | Policy pode bloquear mais |
| HELP-07 | `identity.cjs:93,136` | `lstatSync` recusa symlink; tmp 0600 + rename ou `chmodSync(0600)` após escrita | Arquivo 0644 → 0600; symlink não seguido | Baixo |
| HELP-08 | `identity.cjs:76-88` | `WeakSet` para ciclos, Buffer → `{type,bytes}`, `defineProperty` para chaves, arrays sem herdar `email` | Ciclo, `{email:['a@b.com']}`, Buffer, `__proto__` | Shape do resumo muda |
| HELP-09 | `policy-vocabulary.cjs:8,121` | Manter array privado congelado para o predicado; parar de exportar o Set | Mutar o export não habilita `b6/2` | Dois consumidores importam |
| HELP-10 | `sanitize.cjs:93,107,152-154` | Memoizar por objeto (`WeakMap`) mantendo detecção de ciclo por caminho | DAG diamante profundo em tempo limitado | Referências compartilhadas na saída |
| HELP-11 | `identity.cjs:150-158`, `sanitize.cjs:13-17`, `cdp/core/qa-session.cjs:36-40` | Exportar um `maskEmail` único de `sanitize.cjs` e reutilizá-lo | Mesmo e-mail → mesma saída nas três | Snapshots de relatório |
| HELP-12 | `sanitize.cjs:110` | `name: truncateUnicode(sanitizeText(String(v.name)), maxString)` | `err.name='token=abc123'` sanitizado | Baixo |
| HELP-13 | `policy-vocabulary.cjs:52`, `RASTREABILIDADE.md:38` | Sem mudança de código: manter `VALIDATION_PENDING` até o proprietário fornecer evidência/re-ratificar | Checagem documental citando o estado pendente | Decisão humana |
| HELP-14 | `a11y/core/classification.cjs:6-13` | Lista de padrões de redação compartilhada exportada pelo sanitizador | Todo marcador emitido reconhecido por `isRedacted` | Reclassificação C5→C1 possível |

### 14.4 E2E (restantes)

| ID | Local | Correção | Teste | Risco |
|---|---|---|---|---|
| E2E-03 | `integracao/mov-dashboard.spec.js:12-14,31,60,81,108`; `cartao-fatura.spec.js:11-13,45` | `beforeEach(async ({page}) => ...)`; importar oráculos no Node e comparar valores; remover `window.*` inexistentes e `round2` no browser | Spec sem `ReferenceError` e sensível à mutação do oráculo | Reescrever 2 specs |
| E2E-04 | `oracles/dashboard-movimento.js:8,33` | `const banksTotal = ...`; `const {round2} = require('./money')`; adicionar `dashboard-movimento.test.mjs` (ou remover módulo+spec) | `node --check` e teste importando | Baixo |
| E2E-06 | `investimentos/agrupamento.spec.js:49-84` | Criar os investimentos necessários (ou reset+seed) por teste; caso explícito de lista vazia | Cada teste passa isolado via `--grep` em conta limpa | Conta QA com dados |
| E2E-07 | `pin-divergence.test.mjs:65-202`, `v20-02-*`, `prompt-injection` | Importar os módulos reais ou remover/renomear como documentação | Mutação no módulo real faz falhar | Parte do código é browser-only |
| E2E-08 | `icon-system.test.mjs:9-10`, `legacy-icon-compat.test.mjs:22`, `pin-protection.test.mjs:6`, `invoice-cycle.test.mjs:11-12` | Rotular como testes de domínio e documentar a exceção no README | `rg "from .*js/"` só em casos rotulados | Oráculos independentes intactos |
| E2E-09 | `money.js:5` × `card.js:5-7` × `cartao-fatura.js:8-10`; `pocket.js:16-21`; `money.js:8-21` | Centralizar `round2` em `money.js`; alinhar percentual (`null` × clamp) e `parseBRL` ao parser estrito do app | `1.005`, `-1.005`, 99,5%, `R$ 1.234`, valor inválido | Decisão: percentual `null` × `0` |
| E2E-10 | `card.js:5-58` × `cartao-fatura.js:8-82`; `investimentos.spec.js:56` e `crud.spec.js:67` | Consolidar oráculo de cartão; extrair `expandAllInstitutionGroups` para `e2e/helpers` | `rg` encontra uma única definição | Baixo |
| E2E-11 | `metas.spec.js:253,346,...` e demais `.serial` | Cada teste cria o estado que consome ou `beforeEach` com reset; `.serial` só onde a sequência é o objeto; cleanup por suíte | Teste isolado por `--grep` em conta limpa | Runtime cresce |
| E2E-12 | `inicio.spec.js:51-52`; `categorias.spec.js:291`; `metas.spec.js:728` | Derivar contagens do catálogo/seed ou usar invariantes (`>=1`, relações) em vez de valores absolutos | Mudança de catálogo/tema sem regra não falha | Asserções mais fracas se sem invariantes |

### 14.5 Nota de estado

Estas soluções são estudos de implementação (não executadas). A onda INFRA restante (INFRA-01/05/08..18) e os achados sem estudo ainda estão na §12.


---

## 15. Soluções aprofundadas — onda 3 (INFRA)

| ID | Local | Correção | Teste | Risco |
|---|---|---|---|---|
| INFRA-05 | `.github/workflows/code-e2e.yml:6-9,84,171`; `e2e/README.md:273` | Adicionar gatilho `pull_request` (as guardas de cache para PR já existem) ou remover guardas e alegações do README | Teste de YAML conferindo o conjunto de gatilhos | Decisão: custo de CI em PR e conta QA efêmera |
| INFRA-08 | `e2e/scripts/syntax-check.cjs:4-7,38-70` | Derivar a lista dos `src` locais de `index.html` (ou acrescentar os 4 módulos omitidos) e corrigir o comentário (0 blocos inline) | Todo `src` local é verificado e o inline conta 0 | Módulos omitidos passam sem validação |
| INFRA-09 | `e2e/cdp/tests/*.test.cjs` | Criar `code:cdp-unit` e incluir no CI (`node --test e2e/cdp/tests/*.test.cjs`) | O step executa os 30 testes CDP | Testes apodrecem sem execução |
| INFRA-10 | `e2e/cdp/tools/app-check.mjs:108-117,135,144` | Aplicar `maskEmail`/`maskUid`/`sanitizeText` a todas as strings antes de gravar o JSON | Exceção com e-mail/token sai mascarada | Identidade/token QA em artefato |
| INFRA-11 | `e2e/cdp/core/panel-catalog.cjs:10-17,29-30` | Remover `panelDiagnostico`/`panelOcrReview`; adicionar `panelAvatar`, `panelLOG`, `panelOrcamento`, `panelThemePicker` com openers reais | Teste catálogo × IDs estáticos do DOM (allowlist de dinâmicos) | Opener nulo/lançando em E2E |
| INFRA-12 | `e2e/reports/generate-report.cjs:15-21,136-141,243,262` | Exigir frescor do results (mtime/runId), renderizar `raw.errors`, reconciliar contagens com `stats`, data local, rótulo "Testes" | Results velho → BLOCKED explícito; erro global visível | Run antiga apresentada como atual |
| INFRA-13 | `docs/padroes/GUIA-EXECUCAO-CODE-LOCAL-TERMUX.md:104-108,280,319`; `e2e/README.md:12,262` | Regenerar os trechos a partir da config/workflow reais (trace off, caminho do results, nome do artefato, statuses) | Teste documental de caminhos/status | Evidência procurada no lugar errado |
| INFRA-14 | `.github/workflows/code-e2e.yml:66-81` | Remover o step morto (modo real vem de `cache-decision.cjs`) ou declarar o input e consumir o output | Verificação YAML de referências mortas | Lógica de modo enganosa |
| INFRA-15 | `e2e/scripts/run-code-lock.cjs:144-149,196-201` | Escrever em arquivo temporário e publicar por `rename` atômico, ou repetir o parse brevemente antes de declarar inválido; nunca apagar automaticamente | Corrida de dois processos: o segundo nunca vê "JSON ilegível" com dono ativo | Lock falso-inválido força recuperação manual |
| INFRA-16 | `e2e/scripts/list-tests.cjs:29-35` | Usar `process.execPath` + `require.resolve('@playwright/test/cli.js')`; `res.signal` → exit 1 e `res.status ?? 1` | Stub `{status:null, signal:'SIGINT'}` → exit 1 | Listagem abortada parece sucesso |
| INFRA-17 | `e2e/scripts/run-c4-r26.cjs:79-80,267-269` | Adquirir `run-code-lock`, usar portas efêmeras, limpar artefatos antes e só ler com `status === 0` | Execução concorrente recusada; falha do validador não consome matriz antiga | Colisão de porta/perfil e artefato antigo como PASS |
| INFRA-18 | `e2e/a11y/perf/tools/perf-run.cjs:1-14` | Registrar manual-only no `e2e/README` ou criar job de runtime com Chromium e upload do JSON | Busca no workflow ou smoke do job | Decisão: custo/estabilidade do runtime PERF na CI |

Complemento: INFRA-01 foi estudado junto de E2E-01 (§13). Com esta onda, todos os IDs consolidados A11Y, PERF, HELP e INFRA têm solução aprofundada; os E2E-13..24 completam a cobertura na onda seguinte.


---

## 16. Soluções aprofundadas — onda 4 (E2E-13..24)

> Com esta onda, todos os 96 IDs consolidados têm solução aprofundada ou correção comprovada (E2E-25). Reclassificações desta onda: E2E-13 NÃO CONFIRMADO; E2E-16 e E2E-23 PARCIAL.

| ID | Local | Correção | Teste | Risco |
|---|---|---|---|---|
| E2E-13 | `categorias.spec.js:255-277` | **NÃO CONFIRMADO**: `hasText` do Playwright é case-insensitive, então `toHaveCount(1)` já pegaria a duplicata em maiúsculas. Falta apenas asserção do toast de erro. Manter a contagem com regex exata e adicionar o toast | Forçar duplicata pela UI → toast + contagem 1 | Baixo |
| E2E-14 | `orcamento.spec.js:111,183-237,239-266` | Calcular contraste real por tema; ler `getComputedStyle(...).gridTemplateColumns` em 375px; ler Firestore via `firestore-rest`; poll de `input2` após `waitForDataReady` em vez de esperar texto vazio | Semear orçamento em A, trocar para B e poll do Firestore de B vazio | Falso verde/flake |
| E2E-15 | `a11y-runtime.spec.js:30`; `orcamento.spec.js:62,201,256`; `investimentos.spec.js:119`; `visual/c3/*` | Trocar sleeps fixos (400 ms, 1 s, 200 ms, 5 s, 9 s) por condição observável (aba `.active`, locator, axe ocioso); manter o de 9 s só com justificativa escrita | Três execuções consecutivas sem flake | Baixo |
| E2E-16 | `smoke.spec.js:74`; `inicio.spec.js:543`; `qa.setup.js:158` | **PARCIAL**: `qa.setup.js:158` já mascara; mascarar `creds.email` nos corpos de anexos de `smoke`/`inicio` | Teste de política sem e-mail completo nos artefatos | PII em artefato |
| E2E-17 | `smoke/cdp-smoke.sh:11,17-18,40-45,57-62,169-170` | Perfil temporário + `trap`, falha explícita nos loops de espera, kill por PID (sem `pkill` amplo), capturar exit codes antes de `set -e` abortar | Duas execuções com perfil antigo: isolamento e falha não-zero quando o check falha | Falso verde / kill colateral |
| E2E-18 | `e2e/livro-caixa/visual/**/*.png` | `git rm --cached` dos 248 PNGs (~40 MB) + ignore das saídas (manter manifestos), ou política de retenção documentada | `git ls-files` sem PNGs | Decisão do proprietário |
| E2E-19 | `visual/c3/captura-evidencias.mjs:347-388,438-443` | `exit 2` quando houver qualquer item em `manifest.falhas` (`verificar-paletas.mjs:131` já é o modelo) | Falha forçada → exit não-zero | Falso verde |
| E2E-20 | `smoke/cancelamento-fisico.spec.js:13-41` | Rotular como cobertura do harness (about:blank prova `context.close()` interrompendo `evaluate`), não do produto; ou rodar o mesmo cenário contra `index.html` com operação longa real | Documento/matriz sem apresentá-lo como CAN-02 do produto | Cobertura mal rotulada |
| E2E-21 | `metas.spec.js:184,319` | `:319` remover o ternário de ramos iguais; `:184` comparar com o badge esperado/oráculo, não com o round-trip do próprio valor | Mutar badge/status → teste falha | Tautologia esconde regressão |
| E2E-22 | `a11y-runtime.spec.js:2-7,30,47-49` | Decidir: filtrar `impact` critical/serious (como o comentário diz) ou corrigir o comentário; trocar a espera de 400 ms por aba ativa | Injetar violação minor e definir o resultado esperado | Contrato ambíguo/flake |
| E2E-23 | `seguranca/regras-firestore.spec.js:33-63` | **PARCIAL**: já há leitura do dono e leitura/escrita anônima e cruzada; a sonda de escrita grava payload incompleto (403 pode vir do schema, não do uid) e o cleanup não verifica ausência. Gravar payload completo válido (deve ser 403 pela regra de uid), ler de volta 404 após remoção | Dono grava o mesmo payload OK; outra conta negada; ausência confirmada no fim | Passa pelo motivo errado; exige CI Linux |
| E2E-24 | `auth/qa.setup.js:116-121` | `storageState({indexedDB:true})` grava tokens Firebase em `e2e/.state/qa-session.json` (0600, gitignored), mas `artifact-policy.cjs` não tem regra explícita e o README diz "cookies+localStorage". Negar o arquivo na política, atualizar o README | `validateCollectableArtifact({name:'qa-session.json', ...})` negado | Vazamento de token; baixo localmente |

Cobertura final do estudo: A11Y 20/20, PERF 19/19, HELP 14/14, INFRA 18/18, E2E 24 estudados + E2E-25 corrigido = 96/96 IDs.


---

## 17. Conciliação integral dos Markdown de `e2e/`

> Matriz única dos **47 Markdown rastreados** (`git ls-files 'e2e/**/*.md'`) no HEAD reconciliado. O 48º arquivo citado na solicitação é este relatório, em edição. Cada documento normativo continua sendo a fonte da sua área: esta matriz é a síntese, não o substituto.
> Legenda: AUT = N (normativo), R (registro), E (evidência), H (histórico), G (gerado). EST = V (vigente), S (superseded), H (histórico).

### 17.1 `e2e/a11y/docs` e subpastas

| Arquivo | Finalidade | AUT | EST | Referências obsoletas | Divergências com código/testes | Notion |
|---|---|---|---|---|---|---|
| INTEGRACAO-A11Y-PERF-2026-12-13.md | Registro da execução A11Y×PERF | R | V | 294/294 e 97/97 (hoje 312/312 e 123/123); baselines 291/72 | Nenhuma verificada | PERF `433cf6c0…`; índice `42ccf6c0…` |
| INVENTARIO-ACHADOS.md | Inventário de achados A11Y | R | V | Entradas datadas 11–12/12 | Nenhuma verificada | B6/B5/B6-C07 citados sem URL |
| README.md | Estado e índice da A11Y | R | V | 294/294 (hoje 312/312) | Lista do Core omite `incident.cjs`, `render-report.cjs`, `status-taxonomy.cjs` (`README.md:10`) | Não referenciado |
| alpha-02.md | Escopo e resultado Alpha-02 | R | V | 294/294 como atual; 110/19/25 históricos | Nenhuma verificada | Não referenciado |
| architecture.md | Arquitetura e contratos do Core | N | V | 180 dias só como texto anterior | Nega axe-core/Playwright/CDP (`:97`), mas `package.json:32-34` os declara | Não referenciado |
| traceability.md | Matriz de rastreabilidade | R | V | 110 como atual (`:33`) | Nenhuma verificada | Não referenciado |
| b4b/* (10 arquivos: D01, D02-blocked, D02-reconc, D05-blocked, D05-reconc, D06-reconc, D06, P06-reconc, after-reconc, reconciliacao-atual) | Reconciliações e bloqueios da B4-B | R | 5 V / 5 S-H | CSVs "NÃO PRODUZIDOS" que existem; J1/F "ausentes" depois recuperados; baseline `b3d0e0b`/`37844b1`; `after-reconciliacao.md:7` contradiz §8 | Nenhuma verificada | D01 cita anexos Notion (sem página); demais não referenciados |
| b4c/proveniencia.md | Modelo de proveniência B4-C | R | V | 110/110 como atual | "B4 NÃO CONCLUÍDA" (`:86`) × B4 concluída (`b4d/revisao-integrada.md:395`) | B1–B4 (URLs) |
| b4c/revisao-independente.md | Parecer independente B4-C | E | H | 25/25 da época | Nenhuma | Notion sem acesso |
| b4d/revisao-independente.md | Parecer independente B4-D | E | H | Snapshot 333 linhas/SHA `87cab720` (atual 416/`53b00074`) | Nenhuma (snapshot declarado) | Notion sem acesso |
| b4d/revisao-integrada.md | Revisão integrada B4-D | R | V | 110/110 como atual (`:19`) | Nenhuma | B4 (URL) |

### 17.2 `e2e/a11y/docs/b6` e `b7`

| Arquivo | Finalidade | AUT | EST | Referências obsoletas | Divergências com código/testes | Notion |
|---|---|---|---|---|---|---|
| b6/C05-C10-INVESTIGACAO-SCHEMA-RECORD.md | Investigação do schema a11y-record | R | V | 285/285 e 291/291 como validação; "≤32 chaves"/"≤500" | `record.cjs:390` e `:163-165` (50/512); suíte 312/312 | Não referenciado |
| b6/C05-C10-RELATORIO-IMPLEMENTACAO.md | Relatório final do schema | R | S | 285/285; SHAs 5a92fd45/d95b1ab9 e runs como estado final; Q12 "5 aprovações" | `record.cjs:126` antigo; maxKeys 32/500 | B6 (URL) |
| b6/C15-OPERACAO-RETENCAO.md | Operação e desbloqueio da retenção | N | V | retention-async 19/19, agregado 57/57, A11Y 281/294; 46 artifacts | Hoje 30 testes, agregado 77/77, A11Y 312 | Não referenciado |
| b6/C16-CONTRATO-INTEGRACAO.md | Contrato de integração do ledger | N | V | "authorization-ledger.test.cjs (10 casos)" | Arquivo executa 11 testes | Não referenciado |
| b6/Q12-MATRIZ-OPERACIONAL.md | Matriz operacional de aprovações | N | V | "PENDENTE" da proposta de 11/12 (auto-marcada histórica; decisões de 13/12 no cabeçalho) | c16-conformance 9/9 confere | Não referenciado |
| b6/RASTREABILIDADE.md | Matriz B6/B7 | R | V | HEAD `af0cb78f`; A11Y 310, PERF 101, retenção 47 (snapshot 13/12) | HEAD atual `8bcc0929`; executado localmente A11Y 312, PERF 123, retenção 77 | Índice, B6 e B7 (URLs) |
| b6/registro-correcoes.md | Registro das correções B6 | R | V | 294/97 e C13 `0a815ace` na seção de 13/12, superados no fim do próprio arquivo | PERF atual 123/123 | B6 (espelho, sem URL) |
| b7/ACHADOS-TECLADO-FOCO.md | Achados de teclado/foco | R | V | Run `48971058731`/`9eec7f81` datada | Spec atual só anexa `focoRetornou` (`teclado-foco.spec.js:90-91`) | Não referenciado |
| b7/CAMPANHA-CANCELAMENTO.md | Campanha de cancelamento | R | V | Cabeçalho "não executada/NOT VERIFIED" superado pela §Evidência (CAN-02 aprovado; CAN-01/03–07 abertos) | RASTREABILIDADE.md:68 ainda "NOT VERIFIED" | Não referenciado |
| b7/CORRECOES-LAYOUT-OUTRA-BRANCH.md | Layout corrigido em outra branch | R | V | Runs datadas | Nenhuma | Não referenciado |
| b7/README.md | Runtime A11Y real | R | V | 260/260; 281 → "atual 294" | Atual 312/312 | Não referenciado |
| b7/estado-e-pendencias-2026-12-11.md | Alterações e pendências B7 | R | V | HEAD `08eae152`; run `48972742672` (`2e3a1c4b`) | HEAD `8bcc0929`; 250/250 rotulada pré-correção | Não referenciado |

### 17.3 `e2e/a11y/perf`, `e2e/cdp`, `e2e/auditorias` e gerados

| Arquivo | Finalidade | AUT | EST | Referências obsoletas | Divergências com código/testes | Notion |
|---|---|---|---|---|---|---|
| perf/performance.md | Página de registro PERF | R | V | "Nenhuma medição executada" (`:10`) e `NOT RUN` (`:66`) já superados | `performance.md:10` × recoletas reais em P11 | Não referenciado |
| perf/docs/alpha-01.md | Registro da entrega Alpha-01 | R | V | Runtime `NOT RUN` (`:73`), já anotado como superado (`:34-35`) | Nenhuma verificável | PERF (sem URL) |
| perf/docs/architecture.md | Arquitetura viva do PERF | R | V | Nenhuma (`dc17f9c4` só como origem datada) | `contractVersion 1.0.0`/`perf-result/1.0` conferem; Core não importa lifecycle | PERF (sem URL) |
| perf/docs/cdp-adapter.md | Adapter CDP | R | V | Somas 14.413/7.483 ms (`:144`) | Extrato: 14.418,888/7.495,892 ms | PERF (sem URL) |
| perf/docs/evidencias/P11-REDUCED-MOTION.md | Evidência de reduced motion | E | V | SHA `791a8a35`, runs antigas, PERF 101/A11Y 294 | "reduce = 10 identidades" × 5 reais no extrato | Não referenciado |
| auditorias/AUDITORIA-GERAL-E2E-2026-12-14.md | Auditoria geral da pasta E2E | E | V | Commit-base `9b74d05c`/HEAD `c3933436` e runs `49203931853`/`49206491902` (`:15-16,161`) | §11 fixa "HEAD `6c9df0b5`+", mas o doc foi editado depois (`8bcc0929`); contagens 312/123/30 conferem | Não referenciado (Notion fora do escopo) |
| cdp/README.md | README da infraestrutura CDP | R | V | Mapa de migração cita `e2e/c4/*` como "caminho anterior" (`:38-41`, rotulado histórico) | Estrutura confere (core 11, tests 5; `playwright.config.cjs:87-90`) | Não referenciado |
| cdp/original/SOURCE-MANIFEST.md | Manifesto da migração C4 | R | H | Destino `e2e/c4/original` (`:17`), branch/HEAD `21292ddb`, SHA-1 `60092617…` | `:17` aponta caminho inexistente (árvore em `e2e/cdp/original`; intencional em `cdp/README.md:84`); 6 .md conferem byte a byte (`7b585fa2`) | Não referenciado |
| cdp/original/…/DIAGNOSTICO-R2-5-6.md | Diagnóstico R2.5.6 | R | H | Commit-base `b39ed07f`; caminhos antigos | Nenhuma verificável | Não referenciado |
| cdp/original/…/INDICE-EVIDENCIAS-R2-5-6.md | Índice R2.5.6 | E | H | "Commit/push não executados" (`:13`), depois publicado `a790d616` | 359 PASS/0 FAIL/1 BLOCKED conferem com test-results.json | Não referenciado |
| cdp/original/…/RELATORIO-FINAL-R2-5-6.md | Relatório R2.5.6 | E | H | `b39ed07f`; "não commitada" (`:18`) | Plataforma "linux" (`:220`) × "android" no R2.5.7 (`:183`) | Não referenciado |
| cdp/original/…/DIAGNOSTICO-R2-5-7.md | Diagnóstico R2.5.7 | R | H | `a790d616`; branch inexistente hoje | Nenhuma | Não referenciado |
| cdp/original/…/INDICE-EVIDENCIAS-R2-5-7.md | Índice R2.5.7 | E | H | `ad918896`; branch inexistente | 392 PASS/1 BLOCKED conferem (grupos somam 393) | Não referenciado |
| cdp/original/…/RELATORIO-FINAL-R2-5-7.md | Relatório R2.5.7 | E | H | `a790d616`/`ad918896`; retificações `6c27c94f`/`241f4079` | 393 registros/392 PASS conferem | Não referenciado |
| livro-caixa/visual/saida/RELATORIO.md | Auditoria visual dos modais | G | S | Snapshot 25/10/2026, 24/26 modais, viewport 1440x900 | Manda regenerar por `e2e/visual/audit-modais.cjs` inexistente (atual `e2e/livro-caixa/visual/audit-modais.cjs:45`); catálogo atual 27 painéis × 26 no relatório | Não referenciado |

### 17.4 Síntese

- **Autoridade:** 4 normativos no material A11Y (`C15`, `C16`, `Q12`, `architecture.md`), 1 gerado (`visual/saida/RELATORIO.md`), o resto são registros e evidências históricas ou vigentes.
- **Estado:** 13 documentos estão `SUPERSEDIDO`/`HISTÓRICO` e devem continuar intocados; os demais são `VIGENTE` com snapshots datados no corpo.
- **Referências obsoletas recorrentes:** contagens antigas de teste (110, 250, 281, 285, 291, 294, 310), SHAs antigos (d95b1ab9, 0a815ace, af0cb78f, 9b74d05c) e CSVs "NÃO PRODUZIDOS" que existem.
- **Divergências reais com o código/testes (amostra verificada):** `architecture.md:97` nega dependências que o `package.json` declara; `C16-CONTRATO` cita 10 casos onde há 11; `C15-OPERACAO` e `RASTREABILIDADE` com contagens defasadas; `P11-REDUCED-MOTION` com "10 identidades" sob reduce onde há 5; `performance.md` afirmando ausência de medições.
- **Notion:** poucos documentos têm correspondência explícita (B6, B7, índice, PERF, B4). A maioria não é referenciada e permanece fonte primária no repositório.


---

## 18. Execução das correções do E2E padrão (Livro-Caixa) — lote 1

> Correções aplicadas em `e2e/livro-caixa/` com validação estática e por testes Node. As suítes Playwright não rodam no Termux; as correções que dependem de navegador permanecem `NOT RUN` até execução em CI.

| Achado | Ação | Validação | Estado |
|---|---|---|---|
| E2E-04 | `oracles/dashboard-movimento.js`: `const banks Total` corrigido para `banksTotal`; `round2` importado de `./money` (não de `./balance`). Criado `oracles/dashboard-movimento.test.mjs`. | `node --check` OK; 7/7 testes no arquivo novo | CORRIGIDO E VALIDADO (Node) |
| E2E-21 | `metas.spec.js`: ternário de ramos idênticos removido; asserção de round-trip do badge removida (o valor já é verificado antes). | `node --check` OK | CORRIGIDO (validação em navegador NOT RUN) |
| E2E-05 | `receivables.spec.js`: usa `d.fields.desc`, `createdId = saved.path`, `receivableAmount({id, ...fields})`, `received.fields` e cleanup pelo path completo. | `node --check` OK | CORRIGIDO ESTATICAMENTE; execução Playwright NOT RUN |

Cenários cobertos pelo novo teste do oráculo (convencionais e não convencionais): resumo do ledger; patrimônio somando bancos + caixinhas + investimentos; contagem por tipo; tipo desconhecido e valor negativo; listas vazias/ausentes; ordenação data desc + id desc; saldo bancário negativo; patrimônio negativo.

Pendências da frente E2E ainda abertas: E2E-01/02/03/06/07/08/09/10/11/12/13..24 (ver §§13–16 para a solução estudada de cada uma).


## 19. Execução das correções do E2E padrão (Livro-Caixa) — lote 2

| Achado | Ação | Validação | Estado |
|---|---|---|---|
| E2E-01 / INFRA-01 | Projeto `lia` removido de `playwright.config.cjs` (o diretório `e2e/livro-caixa/lia` não existe). Os 4 specs sem projeto (`cartoes`, `integracao`, `receivables`) permanecem sem projeto até serem consertados; correção do README pendente. | `node --check playwright.config.cjs`; `npx playwright test --list` NOT RUN (Termux) | PARCIAL |
| E2E-03 | `beforeEach(({ page }) => page.evaluate(...))` nas duas specs de integração (o `page` não existia no escopo). As referências a `window.*` inexistentes e `round2` no navegador seguem pendentes de reescrita funcional. | `node --check` nas duas specs | PARCIAL |

Pendências da frente E2E: E2E-02/03(resto)/06/07/08/09/10/11/12/13..24.


## 20. Execução das correções do E2E padrão (Livro-Caixa) — lote 3

| Achado | Ação | Validação | Estado |
|---|---|---|---|
| E2E-09 / E2E-10 | `oracles/card.js` e `oracles/cartao-fatura.js` passaram a importar `round2` de `oracles/money.js` (uma única semântica de arredondamento, com `Number.EPSILON`). A consolidação dos dois oráculos de cartão em um só permanece pendente. | Suíte de oráculos 157/157 | PARCIAL |
| E2E-22 | `smoke/a11y-runtime.spec.js`: comentário e título alinhados à asserção real (o teste reprova violação de QUALQUER impacto, não só críticas/sérias). A espera fixa de 400 ms segue pendente. | `node --check` | CORRIGIDO (texto); espera pendente |

Pendências da frente E2E: E2E-02, 03 (resto), 06, 07, 08, 10 (consolidação), 11, 12, 13..21, 23, 24.


## 21. Execução das correções do E2E padrão (Livro-Caixa) — lote 4

| Achado | Ação | Validação | Estado |
|---|---|---|---|
| E2E-16 | `smoke.spec.js` e `inicio.spec.js`: o e-mail QA nos anexos textuais passou a ser mascarado com `identity.maskEmail` (importado de `e2e/helpers/identity.cjs`); as asserções de UI continuam comparando o e-mail exibido. | `node --check` OK | CORRIGIDO (execução Playwright NOT RUN) |

Observação de processo: a primeira substituição também mascarou asserções de UI; detectada por `node --check`/inspeção e revertida antes do commit (somente os anexos são mascarados).

Pendências da frente E2E: E2E-02, 03 (resto), 06, 07, 08, 10 (consolidação), 11, 12, 13..21, 23, 24.


## 22. Execução das correções do E2E padrão (Livro-Caixa) — lote 5 (E2E-02)

`e2e/livro-caixa/cartoes/cartoes.spec.js` foi reescrito como fluxo real: sessão QA (`qa.ensureUiSession`), abertura da aba `cards` (`app.openTab`), criação de cartão e compra pelos painéis do app (`#fabAdd`, `#cardNome/#cardLimite/#cardFechamento/#cardVencimento/#cardSalvar`, `#purchaseDesc/#purchaseValue/#purchaseDate/#purchaseSalvar`), leitura do Firestore via REST (`cards`, `purchases`) e confronto em Node com os oráculos independentes `calculateLimit`, `invoiceState`, `getLimiteCartao` e `getEstadoFatura`. Nenhuma regra de negócio é reimplementada em `page.evaluate`. Cleanup dos documentos criados no `finally`.

Estado: `CORRIGIDO ESTATICAMENTE` (`node --check` OK). Execução Playwright: `NOT RUN` no Termux. A spec continua sem projeto Playwright dedicado; adicioná-la ao gate exige uma execução verde em CI antes (decisão registrada na §13).

E2E-03: assinaturas `beforeEach(({ page }) => ...)` já corrigidas (lote 2). Resta substituir as chamadas a `window.*` inexistentes e o `round2` no navegador por comparações com os oráculos em Node; exige leitura integral das duas specs e validação em CI.


## 23. Execução das correções do E2E padrão (Livro-Caixa) — lote 6 (E2E-03)

As duas specs de integração foram reescritas para executar os oráculos independentes em Node, sem `window.*` inexistente, sem `round2` no navegador e sem `page`/localStorage:

- `integracao/mov-dashboard.spec.js`: usa `dashboard-movimento.js` (`ledgerDashboardSummary`, `patrimonioComMovimentacao`, `entradasPorTipo`, `entriesByDescription`) sobre massas fixas; verifica valores exatos, ordenação das linhas e sinais.
- `integracao/cartao-fatura.spec.js`: usa `oracles/card.js` (`invoiceState`, `calculateLimit`, `validatePayment`) com cartão, compras e lançamentos de fatura; cobre pagamento aceito, acima do restante, zero e cartão inexistente. A consolidação com `cartao-fatura.js` continua pendente (E2E-10).

As expectativas foram conferidas executando os próprios oráculos em Node (saídas observadas: `invoiceState` 300,5/50/250,5; `calculateLimit` 1000/551/449/0; pagamento de 100 válido com restante 250,5→150,5; 999, 0 e cartão inexistente inválidos). `node --check` OK nas duas specs. Execução Playwright: `NOT RUN` no Termux; as specs seguem sem projeto dedicado no gate.


## 24. Execução das correções do E2E padrão (Livro-Caixa) — lote 7 (parcial)

| Achado | Ação | Validação | Estado |
|---|---|---|---|
| E2E-24 | `helpers/artifact-policy.cjs` ganhou `DENIED_STATE_NAME_PATTERN` (`.state/`, `qa-session`, `qa-summary`) aplicada em `isCollectableArtifact`; `e2e/README.md:150` agora declara que o storageState é gravado com `indexedDB: true` e pode conter tokens Firebase. Teste novo cobre nomes negados (convencionais e aninhados) e nomes legítimos aceitos. | `artifact-policy.test.cjs` 10/10 | CORRIGIDO |
| E2E-08 | `e2e/README.md:52`: a regra "oracles nunca importam código do app" agora declara a exceção dos `*.test.mjs` de domínio, que não contam como oráculo independente. | Inspeção do texto | CORRIGIDO (documental) |

Restantes do lote 7: E2E-10 (consolidação dos oráculos de cartão), E2E-07 (renomear testes placebo) e E2E-20 (rótulo do cancelamento físico).


## 25. Execução das correções do E2E padrão (Livro-Caixa) — lote 7 concluído

| Achado | Ação | Validação | Estado |
|---|---|---|---|
| E2E-10 | `oracles/cartao-fatura.js` passou a delegar a aritmética a `oracles/card.js` (fonte única), preservando a API pública (`getEstadoFatura`, `getLimiteCartao`, `validarPagamentoCartao`) e as formas de retorno; a diferença intencional de `available` limitado a zero permanece documentada no código. Novo teste `cartao-fatura.test.mjs` cobre casos convencionais e não convencionais (fatura com e sem período, limite estourado, cartão inexistente, pagamento válido/acima/zero). | 4/4 no arquivo novo; suíte de oráculos 161/161 | CORRIGIDO |
| E2E-07 | Títulos dos testes que reimplementam a regra localmente prefixados com `[especificação de comportamento]` (`pin-divergence`, `v20-02-budget-status`, `v20-02-contextual-suggestions`, `v20-02-prompt-injection`), deixando explícito que não são oráculos independentes. | Suíte de oráculos 161/161 | CORRIGIDO (rótulo); reescrita funcional permanece |
| E2E-20 | Título de `cancelamento-fisico.spec.js` marcado como cobertura do harness, não do produto. | `node --check` OK | CORRIGIDO (rótulo) |

O lote 7 fecha E2E-24, E2E-08, E2E-10, E2E-07 e E2E-20.


## 26. Execução das correções do E2E padrão (Livro-Caixa) — lote 8

| Achado | Ação | Validação | Estado |
|---|---|---|---|
| E2E-23 | `seguranca/regras-firestore.spec.js`: além de exigir 401/403 na leitura anônima, leitura e escrita cross-account, agora comprova o efeito: após a sonda, a listagem como dono não contém o documento `prova-c.o.d.e-sonda`. O 403 da escrita ainda pode vir da validação de schema (payload mínimo), o que fica registrado como limitação; a prova positiva de escrita do dono continua ausente. | `node --check` OK; execução Firestore `NOT RUN` no Termux (exige conta QA e rede) | PARCIAL |

Restantes do lote 8 (dependem de execução Playwright/CI): E2E-06, 11, 13, 14, 15, 17 e os restos de E2E-01/09. Execução em navegador: `NOT RUN` no Termux; sem CI disparada para este SHA.


## 27. Lote 9 — decisões do proprietário (14/12/2026) e execução

Decisões: E2E-18 remover só os órfãos; E2E-12 manter `NOT RUN` por agora; gate sim, adicionar.

| Achado | Ação | Validação | Estado |
|---|---|---|---|
| E2E-18 | Varredura dos 248 PNGs rastreados contra referências em código e manifests (`manifest.json` C3: 110 refs/110 arquivos; `auditoria-modais.json`: 28): **0 órfãos**. Nada removido, conforme a decisão de remover só órfãos. | contagem por script | RESOLVIDO (sem órfãos) |
| E2E-12 | Mantido `NOT RUN`, por decisão do proprietário. | — | ACEITO COMO NOT RUN |
| Gate | Projetos Playwright `cartoes`, `integracao` e `receivables` adicionados ao `playwright.config.cjs` (mesmo padrão de `dependencies: ['setup']` + `storageState`). | `node --check` OK; execução Playwright `NOT RUN` no Termux | CORRIGIDO (config); execução pendente em CI |

---

## 28. Triagem das falhas de CI da run `49364508624` (HEAD `72e48fbc`)

Primeira execução real dos projetos recém-gateados. Resultado do job: `FAIL` (`PASS` nos demais; 3 testes falharam, cada um com retry também falho). Triagem a partir de `results.json` publicado no artefato `code-e2e-report-49364508624-1` e do código-fonte.

| Falha | Causa-raiz | Correção | Validação local | Estado |
|---|---|---|---|---|
| `integracao/mov-dashboard.spec.js:43` — `patrimonioComMovimentacao` `toBeCloseTo(4524.75)` | A fixture de `entries` não tinha `bank`; `accountBalance` escopa por `e.bank === bankId` (`oracles/balance.js:11-20`), então nada era atribuído a `b1` → resultado `275.25`. | Cada entry recebeu `bank: 'b1'` e o comentário foi alinhado à regra real. | `node`: oráculo retorna `4524.75`; `ledgerDashboardSummary`/`entradasPorTipo` seguem iguais; `node --check` OK | CORRIGIDO |
| `cartoes/cartoes.spec.js:51` (retry1 idem) | O locator `#cardsGrid` filtrado por `CODE_TEST_CARD_ORACLE` não casa nunca: o nome do cartão é renderizado no hero (`#cardHero`, `js/27-cards.js:608`), enquanto os boxes de `#cardsGrid` (`js/27-cards.js:807-885`) só mostram fatura/compra. Riscos adicionais: `criarCompra` sem escopo por `NOME`, fallback morto, clique em box oculto, `NOME` não único entre retries, período fixo `202601` e checagem de limite na grade que nunca rodava. | Asserção ancorada no hero; `NOME` único por execução (`Date.now()`); compra aberta por `window.openPurchaseModal()` + `selectOption('#purchaseCard', {label:NOME})`; período da fatura derivado da data atual; comparações oráculo × oráculo (a comparação UI × oráculo morta foi removida). | `node --check` OK; execução Playwright `NOT RUN` no Termux | CORRIGIDO (spec); execução pendente em CI |
| `receivables/receivables.spec.js:96` (retry1 idem) | Corrida read-after-write: o texto "Recebido" vem do snapshot **otimista** do `onSnapshot` (`hasPendingWrites:true`, latency compensation) antes do ack do commit; a spec lia o Firestore REST em seguida. A guarda de buffer (`js/17-sync-persistence.js:62`) está inerte porque `resolved` nunca vira `true` no caminho de sucesso (só em `:54`/`:78`). | A spec passou a sondar o Firestore (`expect.poll`) até o status **durável** virar `recebido`, em vez de ler logo após o texto da UI. | `node --check` OK; execução Playwright `NOT RUN` no Termux | CORRIGIDO (spec); execução pendente em CI |

Observações de confiabilidade (§60):
- **Fato observado:** as três falhas acima, com o texto de erro e as linhas reproduzidos do `results.json`; `PASS` nas demais suítes (p.ex. `investimentos` 107-113).
- **Interpretação:** as causas-raiz acima. Para `receivables`, a corrida otimista é a hipótese mais forte; "escrita falhou e a UI reverteu depois" (H4) e "diff não gravou por `lastSynced` já igual" (H3) não puderam ser separadas sem reprodução em CI → **não verificado**.
- **Bug real do app (corrigido com autorização do proprietário):** `resolved` nunca virava `true` no caminho de sucesso do `onSnapshot` (`js/17-sync-persistence.js`), tornando morta a guarda de buffer da linha 62. Correção em `143eda31` (opção A): `resolved = true` antes de `resolve()`, e `flushSnapshotBuffer` só espelha em `lastSynced` quando o snapshot não tem escrita pendente (mesma regra do caminho vivo). Validação: `node --check` + `syntax-check.cjs` OK; regressão Playwright completa em CI na run `49400489405` (SHA `143eda31`) → SUCCESS (`expected 124, unexpected 0, flaky 0`). Isso autorizou sair do escopo `e2e/`-only para esta correção.
- **Não verificado:** nenhuma das três correções foi executada em navegador (Playwright indisponível no Termux/Android); a validação local limitou-se a `node --check`, execução dos oráculos em Node e `syntax-check.cjs`. A execução real depende de re-disparo do workflow `code-e2e.yml`.

### Execução em CI das correções

- Run `49390339140` (SHA `5906ae2c`) → **FAIL**: `integracao` e `receivables` passaram; restou `cartoes` com `limite disponível (oráculos independentes): 749.5 × 0`. Causa: a spec chamava `getLimiteCartao(card, cardPurchases, launches, periodo)` com 4 argumentos, mas a assinatura é `(cardId, purchases, cards, invoiceLaunches, referencePeriod)` (`oracles/cartao-fatura.js`) — o objeto `card` caía no slot de `cardId`, o `find` nunca casava e retornava zeros. Corrigido em `2e120976` (chamada com 5 argumentos).
- Run `49393842565` (SHA `2e120976`) → **SUCCESS**: `expected 124, unexpected 0, flaky 0, skipped 0`. Os três projetos recém-gateados (`cartoes`, `integracao`, `receivables`) passaram em CI.

---

## 29. Lote 10 (14/12/2026) — E2E-06, 11, 13, 14, 15, 17

Executado com subagentes em paralelo (escopos de arquivo disjuntos) e consolidado/validado pelo orquestrador. Commits `e2416747` (lote) e `3f946456` (estabilização do seletor de ícones).

| Achado | Ação | Validação local | Estado |
|---|---|---|---|
| E2E-06 | `agrupamento.spec.js` autocontido: o 1º teste cria o próprio investimento (nome/instituição únicos por run), valida o agrupamento e limpa no `finally`, comparando a contagem de `institution-card` ao baseline; o 2º decide entre estado vazio e com dados a partir do Firestore, com asserção em ambos os ramos (sem `if` que engole). | `node --check`; oráculos 161/161 | CORRIGIDO; execução Playwright só em CI |
| E2E-11 | `metas.spec.js`: a cadeia dependente de ordem continua `.serial` de propósito (documentada); testes de ícones/legado saíram do bloco serial; `afterAll` de cleanup remove só o que o arquivo criou (sem reset executado, nada é apagado; falha de cleanup é anotada, nunca vira sucesso). | `node --check`; `git diff -w` (+54/−2 semânticos); 12 testes e 138 `expect` preservados | CORRIGIDO; execução Playwright só em CI |
| E2E-13 | `categorias.spec.js`: adicionada a asserção do toast de erro ao duplicar subcategoria (a contagem `toHaveCount(1)` já cobria a duplicata em maiúsculas, pois `hasText` é case-insensitive). | `node --check` | CORRIGIDO; execução Playwright só em CI |
| E2E-14 | `orcamento.spec.js`: persistência provada via Firestore (`expect.poll`), contraste real WCAG por tema (com status garantido), layout real em 375px (`gridTemplateColumns`, overflow, caixa do input) e isolamento de contas provado nos dois lados (Firestore de B vazio e A intacto). | `node --check` | CORRIGIDO; execução Playwright só em CI |
| E2E-15 | Esperas fixas trocadas por condição observável: transição de aba (`body.tab-changing` + dois frames) em `a11y-runtime`; dois frames após alternância de tema; overlay de login após `signOut`; removida a espera de 1 s após “Salvo” (o texto só aparece após o commit). Backoff de retry de sessão em `investimentos.spec.js` mantido por ser retry deliberado. | `node --check` | CORRIGIDO; execução Playwright só em CI |
| E2E-17 | `cdp-smoke.sh`: perfil temporário por execução, `trap cleanup EXIT`, falha explícita quando portas ocupadas, loops de espera que falham, sem `pkill` amplo, transporte CDP trocado do HTTP `/session/...` (inexistente) por `chrome-remote-interface`, checks alinhados à API atual do app e `ROOT` corrigido (estava em `e2e/`, servia 404). | `bash -n`; **duas execuções locais consecutivas** exit 0, saída idêntica, sem processos residuais nem perfis temporários | CORRIGIDO E VALIDADO (local) |
| E2E-09 | Diagnóstico (subagente explore, read-only): `round2` já está unificada em `money.js` (EPSILON), mas diverge do `Intl` do app (`1.005`, `4.015`, `-1.005`); percentual de progresso divergente (`null` em caixinha/perfil, `0` em aba/dashboard); `parseBRL` trata `R$ 1.234` como 1,234 (app: 12,34) e inverte o sinal ASCII; `pocketsTotal` arredonda duas vezes. | diagnóstico | **PENDENTE DE DECISÃO HUMANA** (contrato de arredondamento, semântica do percentual, parsing) |

### Execução em CI do lote 10

- Run `49409725301` (SHA `e2416747`) → **FAIL** apenas por `flaky: 1` (`expected 123, unexpected 0`): o seletor de ícones de metas falhou na 1ª tentativa e passou na 2ª. Causa identificada: um snapshot atrasado do Firestore recriou o input de busca, que perdeu o listener, deixando o grid preso no filtro `target` (por isso `[data-icon="heart"]` não existia). O relatório é estrito e trata flaky como falha.
- Correção `3f946456`: barreira de sincronização (`waitForPendingWrites` com limite de 5 s + dois frames) antes de interagir com o seletor e reabertura determinística se o grid continuar filtrado.
- Run `49413599701` (SHA `3f946456`) → **SUCCESS**: `expected 124, unexpected 0, flaky 0, skipped 0`.

### Observação nova (fora do escopo, não corrigida)

- `js/99-init.js:1420` chama `logSyncError(...)`, mas nenhuma definição de `logSyncError` existe no código. No caminho de erro de `persistProfileSettings`, isso lançaria `ReferenceError` em vez de exibir a mensagem. Registrado como pendência; correção exigiria decidir a função de log correta.

---

## Regras gerais de uso deste modelo

Aplicadas conforme `docs/padroes/MODELO-RELATORIO-AUDITORIA.md` e `AGENTS.md` §§53, 60 e 61: distinção entre fato observado, interpretação, hipótese e item não verificado; nenhum agente que implementou declara aprovação independente; `N/A` quando não aplicável.

---

## Histórico de uso

| Data | Auditoria | Commit-base | Veredito | Responsável |
|---|---|---|---|---|
| 14/12/2026 | Auditoria geral `e2e/` por domínios | `9b74d05c` (conteúdo); HEAD `c3933436` → `0af62316` → `72e48fbc` | INCONCLUSIVA (com subvereditos); E2E em CI: FAIL em `c3933436`, PASS em `0af62316`, FAIL em `72e48fbc` (run 49364508624; triagem no §28) | OpenCode + subagentes |
