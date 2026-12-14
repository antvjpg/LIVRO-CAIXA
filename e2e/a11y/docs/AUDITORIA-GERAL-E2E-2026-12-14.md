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

## Regras gerais de uso deste modelo

Aplicadas conforme `docs/padroes/MODELO-RELATORIO-AUDITORIA.md` e `AGENTS.md` §§53, 60 e 61: distinção entre fato observado, interpretação, hipótese e item não verificado; nenhum agente que implementou declara aprovação independente; `N/A` quando não aplicável.

---

## Histórico de uso

| Data | Auditoria | Commit-base | Veredito | Responsável |
|---|---|---|---|---|
| 14/12/2026 | Auditoria geral `e2e/` por domínios | `9b74d05c` (conteúdo); HEAD `c3933436` → `0af62316` | INCONCLUSIVA (com subvereditos); E2E em CI: FAIL em `c3933436`, PASS em `0af62316` | OpenCode + subagentes |
