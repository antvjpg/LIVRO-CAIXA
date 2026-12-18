# RELATÓRIO TÉCNICO DE AUDITORIA

> **Auditoria:** revisão documental do A11Y desde o início (B1→B7), cruzando Notion, auditorias versionadas e código.
> **Classificação:** auditoria documental e de código, somente leitura.
> **Recorte:** 11/12/2026. Branch `feat/code-accessibility`.
> **Limitações:** Notion lido via API; execução real de axe/Playwright no Termux indisponível; runs de CI conferidas apenas quando observadas na sessão.

## 0. Manifesto

| Campo | Valor |
|---|---|
| HEAD na abertura | `df19bb01` |
| Natureza | Leitura de código/documentação + execução local de testes Node |
| Subagentes | 3 (`explore`): código A11Y; documentação local; páginas Notion salvas + auditorias |
| Comandos base | `node --test "e2e/a11y/tests/*.test.cjs"` → **251/251**; `node --test e2e/helpers/*.test.cjs e2e/reports/*.test.cjs` → **45/45** |
| Alterações durante a revisão | Nenhuma no código; o spec multiaba não commitado foi identificado e depois commitado em `aaf3c726` |
| Arquivos revisados (Notion) | Índice central, B1, B5, B6, B6-C07, B7 (B2/B3/B4 não fornecidas nesta rodada) |
| Arquivos revisados (repo) | `e2e/a11y/**`, `e2e/helpers/*`, `docs/auditorias/*`, `docs/padroes/*` |

## 1. Objetivo e escopo

Revisar a documentação do A11Y desde sua origem, confrontando: (a) páginas normativas do Notion; (b) auditorias versionadas; (c) código efetivamente presente. O objetivo é identificar divergências, alegações não sustentadas, decisões sem origem verificável e duplicações redundantes.

**Fora do escopo:** corrigir contratos B1–B5, reabrir Q1–Q12, executar runtime em navegador real, revisar as fases C4/Worker.

## 2. Metodologia

- Três revisões independentes por subagente, com escopo separado: código, documentação local, fontes Notion+auditorias.
- Confirmação direta pelo coordenador dos pontos de maior impacto (spec multiaba no HEAD × working tree; contagens; caminho do teste de segurança).
- Regra aplicada: fato observado ≠ interpretação ≠ hipótese; ausência de evidência não vira aprovação.

## 3. Matriz de fontes e estados

| Fonte | Estado declarado | Vigente/histórico | Observação |
|---|---|---|---|
| Índice central (Notion) | B1–B4 concluídas; B5 encerrada; B6 em andamento; B7 parcial | Vigente com snapshots | B7 diz que a cobertura multiaba não é reproduzível pelo spec versionado — correto no HEAD `df19bb01` |
| B1 (Notion) | Contrato-base, auditorias e ressalvas | Normativo | §37 afirmava Playwright validado no Termux, contradizendo o próprio B1 e o ambiente real |
| B5 (Notion) | Encerrada com ressalvas, "sem pendência" | Vigente | Revisão independente apontou decisão final de Q1 não registrada |
| B6 (Notion) | C01–C16 majoritariamente parciais; nenhum PASS | Vigente por seção | Propriedade e painel fixados em `68d35550`, 26 commits atrás |
| B6-C07 (Notion) | Política aprovada por delegação em 10/12 | Vigente | B6 ainda diz "aguardando aprovação humana" para a mesma página |
| B7 (Notion) | PARCIAL; 4 achados de aderência | Vigente | Confirma ownership divergente, evidência multiaba não reproduzível, destino C07/C10, lifecycle não operacional |
| `e2e/a11y/docs/b7/README.md` | Runtime axe + CI; só Início autenticada | Parcialmente desatualizado | Contagens e estados antigos coexistindo |
| `e2e/a11y/docs/b7/estado-e-pendencias-2026-12-11.md` | Afirmava 9 abas aprovadas | **Contraditório** | §5 contradiz §3; a run executou 1 aba (spec versionado) |
| `e2e/a11y/docs/alpha-02.md` | "110/110 current" | Desatualizado | Suíte atual 251/251 |
| `docs/auditorias/*A11Y*` (extracao-helpers, reaproveitamento, plano-melhorias) | "adapter A11Y pendente" | Histórico sem rótulo | Adapter real existe desde `f66dd36a` |

## 4. Achados consolidados

### 4.1 Altos

**REV-01 · Ownership contraditório (contrato × código × docs).**
`e2e/a11y/adapters/axe-adapter.cjs:67-85` lança, cria e fecha Browser/Context/Page. B1/B3/B7 determinam Caller/fixture dono da Page e adapter sem ownership de browser; `architecture.md:5` diz "Caller/capability owns ... browser lifecycle" e "Adapter no ownership"; `b7/README.md:7` diz que o adaptador é dono do ciclo. Três formulações incompatíveis. Impacto: o modelo de ownership/cleanup não governa recurso real. Correção mínima: decisão normativa única, adapter recebendo Page, runner/fixture dono dos recursos.

**REV-02 · Varredura de 9 abas não reproduzível no HEAD.**
O spec versionado em `df19bb01` continha apenas `app.openTab(page, 'inicio')`; a versão de 9 abas estava só no working tree. A run `48848782403` (commit `7f93aae4`) executou o spec de uma aba. `git show --stat 7f93aae4` altera apenas o teste do adapter e o registro B6. Correção: spec commitado em `aaf3c726`; a run `48873843648` (aaf3c726) FALHOU ao validar as 9 abas, com violações graves/críticas reais: `dashboard` color-contrast (2), `pockets`/`cards`/`goals`/`receivables`/`profile` label-content-name-mismatch, `invest` color-contrast + label-content-name-mismatch, `goals` color-contrast (2), `profile` label (2, critical) e select-name (3, critical). Também falhou o teste do seletor de ícone de Metas. Isso comprova que a alegação anterior de 9 abas aprovadas era falsa e que a B7 tem uma rodada corretiva real pela frente.

**REV-03 · Evidência axe descartada sem aviso e destino não vinculado a C07/C10.**
O resumo axe anexado pelo spec é classificado C5 por `artifact-policy` e removido silenciosamente em `generate-report.cjs:69-77`. O artifact publicado é apenas o relatório sanitizado; não há vínculo explícito entre esse destino físico GitHub Actions Artifact e a matriz C07/C10 (o vocabulário não tem esse destino). Não é vazamento comprovado: é divergência de destino/autorização e perda silenciosa de evidência.

**REV-04 · Aprovações de política registradas por agente sem autoridade verificável.**
A B6 registra C01/C07/C08/C10/C14/C15/C16 "aprovados" em 10/12 "por delegação explícita do proprietário", mas não há mensagem, assinatura ou documento do proprietário nas fontes; a própria Q9 diz que agente não aprova em nome do proprietário. O `reviewEvidence` do registry registra revisão independente e aceite final pendentes. Reclassificar como proposta técnica ou registrar a origem literal da delegação.

### 4.2 Médios

**REV-05 · Lifecycle/ownership/cleanup não operacionais.** Os módulos são modelos puros: não há `AbortSignal`/`AbortController` em `e2e/a11y`, cancelamento físico não demonstrado e o `finally` do adapter é a única limpeza real. `lifecycle.cjs` registra `interruption: NOT VERIFIED`.

**REV-06 · Severidade divergente entre gates.** Runtime público reprova qualquer violação (`a11y.yml --fail-on-violations`); teste autenticado reprova apenas `serious`/`critical`. Nenhum trata `incomplete`; a diferença não está justificada nos documentos.

**REV-07 · Sem allowlist de origem/ambiente nem política de redirect.** `run-axe.cjs` aceita qualquer URL HTTP(S); `page.goto` segue redirects sem conferir a URL final. No CI a URL é fixa; o executor reutilizável não está protegido.

**REV-08 · "Revisões independentes" sem identidade.** Várias seções afirmam revisão independente, inclusive do HEAD, sem revisor, sessão, assinatura ou data de parecer. Hipótese registrada: pode ser revisão cruzada por outro agente, não por terceiro.

**REV-09 · C13 promovida de run histórica para matriz do HEAD.** A matriz marca C13 "satisfeita" com base em `acfb9bbc`/`48677377559`, sem nomear aprovador, enquanto o próprio painel dizia "sem nova run encontrada para o HEAD". Separar "PASS histórico em acfb9bbc" de "NOT RUN no HEAD".

**REV-10 · P07/@axe-core/playwright sem reconciliação.** A B7 usa axe-core injetado manualmente + `@playwright/test`; o pacote P07 continua "pendente de comprovação". Equivalência não demonstrada.

**REV-11 · B5 encerrada com decisão Q1 não registrada.** A página diz "sem pendência de revisão/parecer/aceite", mas a revisão independente apontou que a decisão individual final de Q1 nunca foi registrada.

**REV-12 · Credencial de sessão em repouso.** `e2e/.state/qa-session.json` segue no disco (56.274 B, 0600, 29/11), com `indexedDB` segundo a auditoria E2E; C09 permanece PARCIAL. Descartar pelo mecanismo existente com evidência.

**REV-13 · Snapshots do Notion defasados em relação ao HEAD.** B6 fixada em `68d35550`; B5 chama `46fdfc85` de última retificação; B6-C07 diz "aguardando aprovação" enquanto a página própria diz aprovada. Cabeçalho de snapshot/SHA em cada página resolveria a leitura.

### 4.3 Baixos

- **REV-14 · Contagens defasadas:** README A11Y e registro dizem 250; real 251 (o commit `7f93aae4` adicionou 1 teste). `alpha-02.md` ainda diz 110.
- **REV-15 · Vocabulário duplicado com risco de deriva:** `CLASSES` em `publication-gate.cjs:23`; `EXECUTION_STATUSES` em `record.cjs` e `artifact-contract.cjs`; `EVIDENCE_STATES`/`REPRODUCIBILITY_STATES` em `evidence.cjs` e `artifact-contract.cjs`; regex de instante em `incident.cjs`; regex de chave sensível em `request-contract.cjs:68` em vez de `isSensitiveKey`.
- **REV-16 · Asserções no-PASS tautológicas:** vários testes afirmam desigualdade sobre valores que nunca podem ser `PASS` pelo tipo; não provam o invariante no ponto de decisão.
- **REV-17 · `accessibilityScope.include/exclude/scopeSelector` aceitos e ignorados:** `axe.run(document)` varre o documento inteiro; escopo declarado ≠ executado.
- **REV-18 · Normalizações silenciosas no executor:** query/fragment removidos em vez de rejeitados; `--tags` vazio pode executar zero regras e sair 0.
- **REV-19 · CI não cobre o spec autenticado por caminho:** `a11y.yml` não inclui `e2e/livro-caixa/smoke/**`; `code-e2e.yml` só roda em `main`/dispatch.
- **REV-20 · Inconsistência `incomplete` × `accessibility:null`:** o caminho de retorno gera `incomplete` para `{accessibility:null, operationError}`, enquanto o caminho de exceção gera `failed`; a arquitetura diz que `incomplete` exige evidência.
- **REV-21 · Espera fixa de 400 ms** no spec autenticado, em vez de condição observável.
- **REV-22 · Documentos históricos sem rótulo:** auditorias versionadas afirmam que o adapter A11Y não existe; deveriam ter cabeçalho de recorte histórico com SHA/data.
- **REV-23 · Redundância documental:** `b7/README.md` e `estado-e-pendencias` sobrepostos; pares `*-blocked.md`/`*-reconciliacao.md` da B4-B são duplicação histórica intencional (não é erro).

## 5. Divergências confirmadas × falsos positivos

**Confirmadas:** REV-01 a REV-23 (com as qualificações acima).

**Falsos positivos verificados e descartados:**
- Hashes e contagens dos CSVs B4-B conferem (D01 `d622a19a`, D02 `cb98b2f7`, after `697d1e28`, D05 `53a6188c`, índice B4C `964c8850`).
- Todos os commits citados existem; `1fc0e5d7..df19bb01` = 27 commits, como declarado.
- Nenhuma conversão no-PASS encontrada; estados `unknown`/`not-applicable` são preservados.
- Nenhum HTML/texto de nó no caminho publicado; o JSON bruto do runtime é gravado 0600.
- `session-state.cjs` não usa mais `PASS` (usa `REMOVIDO`).
- O parecer B4-D §7 "não concluída" é histórico; §21 é o parecer final.

## 6. Itens não verificados

- Runs de CI não observadas nesta sessão e seus artefatos.
- Conteúdo e validade da credencial em `qa-session.json` (não inspecionado por privacidade).
- Aceites humanos e "revisões independentes" (registros internos, sem evidência assinada).
- Páginas B2, B3 e B4 do Notion (não fornecidas nesta rodada).
- Contagens históricas em SHAs antigos (não reexecutadas).
- Runtime axe/Playwright no Termux (indisponível).

## 7. Consistência e integridade

- Contagens **no recorte de abertura** (`df19bb01`): A11Y **251/251**; helpers/relatórios **45/45**. O HEAD evoluiu depois da abertura; a contagem atual está no registro B6 (266/266 após as correções de 11/12).
- Divergências documentais explicitadas na matriz da §3, sem escolher o número mais favorável.
- Fontes históricas preservadas; nenhuma removida.
- O relatório não emite `PASS` contratual, não é aprovação independente e não é aceite humano.

## 8. Veredito

**PARCIAL** para a documentação A11Y. As fontes normativas preservam o invariante no-PASS, rotulam a maior parte dos snapshots e têm rastreabilidade de hashes/commits. Não estão conformes: ownership contraditório, evidência multiaba não reproduzível no HEAD, destino C07/C10 e descarte silencioso da evidência axe, aprovações delegadas sem autoridade verificável, revisões "independentes" sem identidade e contagens defasadas.

## 9. Ações recomendadas (ordem)

1. Decidir o ownership único (Caller-owned Page) e alinhar contrato, docs e código.
2. Validar o spec multiaba commitado em CI e registrar abas efetivamente varridas por run.
3. Fechar o destino C07/C10 do resumo axe (mapear o destino físico ou declarar o descarte com aviso).
4. Registrar origem da delegação de 10/12 ou reclassificar aprovações como propostas.
5. Identificar revisores "independentes" ou rotular como revisão cruzada interna.
6. Reconectar lifecycle/ownership/cleanup ao runtime e demonstrar cancelamento.
7. Unificar severidade dos gates e política de `incomplete`.
8. Restringir origem/redirect do executor reutilizável.
9. Atualizar contagens/estados e rotular documentos históricos.

Nenhuma ação foi executada além do commit do spec já existente (`aaf3c726`).

## 10. Revisão por subagentes (aceita pelo proprietário como independente)

O proprietário aceitou subagentes como revisão independente em 11/12/2026. Duas revisões somente leitura do intervalo `df19bb01..HEAD` foram executadas: código (**APROVADA COM RESSALVAS**) e documentação (**PARCIAL**). São subagentes do OpenCode, não terceiros externos; a independência é uma definição de processo do proprietário.

Corrigidos após a revisão: liberação falsa de ownership em falha de launch; segundo erro de `close` descartado; manifesto do store sem estado de execução; documentação de ownership, gate e multiaba contraditória.

Permanecem registrados, sem alteração por suposição: contraste não medido nos demais temas claros (layout, outra branch); `completed` com `accessibility: null` sem erro (ambiguidade pré-existente); referência resumo→manifesto sem hash (circular por natureza); contagem histórica atribuída a commit posterior. Contagem vigente após as correções: A11Y 266/266.

---

## 11. Rodada técnica de 14/12/2026 (A11Y)

> Rodada consolidada a partir de três auditorias paralelas (orquestrador + subagentes), aplicada
> neste relatório em 14/12/2026 com autorização do proprietário para trabalhar em
> `feat/code-accessibility`.

### 11.1 Manifesto

- **Auditoria:** A11Y — rodada técnica cruzada (harness, runtime/produto, documentação/CI).
- **Data/hora:** 14/12/2026 (`America/Sao_Paulo`).
- **Repositório:** LIVRO-CAIXA.
- **Branch de referência:** `feat/code-accessibility`.
- **Commits examinados:**
  - dimensão 1 (contrato/core): `7e7d709a`, com verificação de que o conteúdo de
    `e2e/a11y` e `package.json` é idêntico em `e2416747`;
  - dimensão 2 (runtime/produto): leitura estática de `feat/code-accessibility` em `383bcc77`
    (o branch ativo no momento da leitura não continha os arquivos; lidos via `git show`);
  - dimensão 3 (documentação/CI): `7e7d709a`.
- **Estado do working tree:** na aplicação desta seção, branch `feat/code-accessibility` em
  `383bcc77`, apenas `server.heapsnapshot` e `tui.heapsnapshot` não rastreados. Durante a rodada
  havia alterações locais do usuário em specs (`categorias`, `orcamento`, `metas`,
  `investimentos/agrupamento`, `smoke/a11y-runtime.spec.js`, `smoke/cdp-smoke.sh`); nada foi
  sobrescrito.
- **Ambiente:** Termux/Android; Node v26; sem browser; Playwright incompatível com Android.
- **Natureza:** observacional + execução controlada das suítes Node (nenhuma alteração de
  produto, dados, commit ou push).
- **BugHunter:** I1 (dimensões 2 e 3); I1–I2 (dimensão 1, com sondas `node -e` em memória).
- **Instrumentos temporários:** nenhum persistido.

### 11.2 Comparabilidade com a rodada de 11/12

- Rodada anterior: `df19bb01`, 11/12/2026, contagem de abertura A11Y **251/251** e
  helpers/relatórios 45/45; veredito **PARCIAL** para a documentação.
- Após as correções de 11/12 o registro B6 registrou **266/266**.
- Nesta rodada, medido em 14/12: **313/313** A11Y, **123/123** PERF e 31/31 em
  `incident` + `authorization-ledger` + `c16-conformance`.
- Diferenças de método: a rodada anterior era documental; esta inclui execução das suítes
  Node, reauditoria dos 23 REV no HEAD e mapeamento do runtime. O runtime axe/Playwright
  continua **NOT RUN** no Termux.
- Nenhuma contagem foi escolhida por conveniência: 294, 281, 260, 310, 312 e 313 são
  snapshots de datas/commits distintos, e apenas 313 é o estado atual medido.

### 11.3 Resultado por dimensão

| Dimensão | Cobertura | Veredito | Base |
|---|---|---|---|
| 1 — Contrato/core do harness | CONCLUÍDA (com ressalvas) | **APROVADA COM RESSALVAS** | suíte 313/313 executada |
| 2 — Runtime axe e produto | PARCIAL (estática) | **INCONCLUSIVA** (runtime NOT RUN) | leitura de código |
| 3 — Documentação/CI | CONCLUÍDA | **PARCIAL** | leitura + medições |

A suíte A11Y executou 313 testes, 313 pass, 0 fail, sem skip/todo/only. Isso é um PASS de
execução, **não** um PASS contratual nem aprovação de acessibilidade.

### 11.4 Achados consolidados

#### Dimensão 1 — contrato/core

| ID | Sev. | Conf. | Estado | Local | Resumo |
|---|---|---|---|---|---|
| H1-01 | MÉDIO | ALTA | CONFIRMADA | `core/render-report.cjs:57,67,100` | `renderA11yReport` propaga `executionStatus` arbitrário, inclusive `PASS`, sem validar o record; `run-axe.cjs:90` grava o markdown. |
| H1-02 | MÉDIO | ALTA | CONFIRMADA | `core/record.cjs:390-405,373-388,153` | `assertRecordShape` aceita `completed` + `operationError` e não correlaciona status com `accessibility`/erro. |
| H1-03 | BAIXO | ALTA | CONFIRMADA | `core/incident.cjs:97-127` | `requestException` aceita classificação fora do vocabulário (`'c4'`, `'PUBLIC'`, `undefined`) e finalidade/destino arbitrários. |
| H1-04 | BAIXO | ALTA | CONFIRMADA | `core/incident.cjs:121-127` | `agora` inválido (`NaN`) desativa expiração e a exigência de validade > 30 dias. |
| H1-05 | BAIXO | ALTA | CONFIRMADA | `shared.cjs:29-33`, `evidence.cjs:38-42`, `incident.cjs:37-44`, `artifact-contract.cjs:27-36` | Validadores de instante e enums duplicados, sem teste de identidade. |
| H1-06 | BAIXO | ALTA | CONFIRMADA | `core/shared.cjs:5-7,43-52` | Estado global mutável (`REQUEST_ID_SALT`, `emittedRequestIds`, `knownPseudonyms`) contradiz `architecture.md:88`. Decisão humana necessária. |
| H1-07 | BAIXO | ALTA | CONFIRMADA | `docs/README.md:7` | Documento afirma 294 testes; o estado atual é 313. |
| H1-08 | BAIXO | ALTA | CONFIRMADA | `architecture.md:73` × `record.cjs:140` | Documentação diz `warnings` vazios; o código popula `CLEANUP_WARNING`. |
| H1-09 | BAIXO | ALTA | CONFIRMADA | `authorization-ledger.cjs:82-86,118-132` | `get()` ignora expiração; `revokeByIncident` valida `at` apenas quando há correspondência. |
| H1-10 | INFO | ALTA | CONFIRMADA | `classification.cjs:198-204` | Ramo morto na classificação de URL. |
| H1-11 | BAIXO | ALTA | CONFIRMADA | `cleanup.cjs:47-50,52-67` | Erro antigo permanece após nova tentativa e após release. |
| H1-12 | BAIXO | ALTA | CONFIRMADA | `request-contract.cjs:148-158,10` | `scenario.interactions[]` não é fechado; extensões autorizadas são inalcançáveis. |
| H1-13 | BAIXO | ALTA | CONFIRMADA | `lifecycle.cjs:19-31,64-86` | Cancelamento não pode ser confirmado em `finishing`; pedido duplicado permitido. Política é decisão humana. |
| H1-14 | BAIXO | MÉDIA | CONFIRMADA (fatos) | testes | Lacunas de independência: `cross-conformance` compara cópias quase idênticas; `status-taxonomy` circular; asserções `notEqual(status,'PASS')` tautológicas; ramos sem teste; sem teste dedicado de `shared.cjs`. |
| H1-15 | BAIXO | ALTA | CONFIRMADA | `artifact-contract.cjs:161-188` × `274-288` | `error-summary.errorCount` não é reconciliado com `errors.length` (aceita 999 com 1 erro), embora o manifesto de evidência seja. |

#### Dimensão 2 — runtime axe e produto

| ID | Sev. | Conf. | Estado | Local | Resumo |
|---|---|---|---|---|---|
| H2-01 | MÉDIO | ALTA | CONFIRMADA | `adapters/axe-adapter.cjs:17`; `smoke/a11y-runtime.spec.js:37` | Tags limitadas a `wcag2a/2aa/21a/21aa`; sem WCAG 2.2 nem `best-practice`. |
| H2-02 | MÉDIO | ALTA | CONFIRMADA | `axe-adapter.cjs:34-40`; `runtime/run-axe.cjs:105` | Ausência de violações vira `unknown`; `incomplete` não bloqueia e `--fail-on-violations` só olha violações. Exit 0 não significa conformidade. |
| H2-03 | MÉDIO | ALTA | CONFIRMADA | `.github/workflows/a11y.yml:9-23` | O workflow não dispara em mudanças de `index.html`, `style/**`, `js/**` ou `sw.js`, apesar de varrer a página pública. |
| H2-04 | MÉDIO | ALTA | CONFIRMADA | `a11y.yml`; `code-e2e.yml:6-9`; `playwright.config.cjs:60-65` | Cobertura autenticada multiaba e de teclado não roda no `a11y.yml` nem em PRs. |
| H2-05 | MÉDIO | ALTA | CONFIRMADA | `runtime/verify-run-artifacts.cjs:39-42`; `artifact-store.cjs:110,124`; `run-axe.cjs:96` | Verificador valida só nomes de arquivo: sem parse, schema ou recálculo de hash; `manifest.references` incompleto e hash do manifesto descartado. |
| H2-06 | MÉDIO | MÉDIA | PROVÁVEL | `a11y-runtime.spec.js:32-33`; `js/99-init.js:414-415` | A espera determinística cobre a transição CSS (`tab-changing`, 240 ms), não a renderização assíncrona; corrida residual. |
| H2-07 | MÉDIO | ALTA | CONFIRMADA | `index.html:887` (383bcc77) / `804` (7e7d709a) | `#filterChoiceSheet` é `role="dialog" aria-modal` sem `aria-label`/`aria-labelledby`, embora `#filterChoiceTitle` exista. |
| H2-08 | BAIXO | ALTA | CONFIRMADA | `index.html:165,1702` | Dois landmarks `nav` com o mesmo nome acessível "Navegação principal". |
| H2-09 | MÉDIO | ALTA | CONFIRMADA | `smoke/teclado-foco.spec.js:88-91`; `INVENTARIO-ACHADOS.md:320-373` | Retorno de foco (A11Y-018) é calculado e anexado, mas não assertado; contraste (A11Y-017) não é gated. |
| H2-10 | BAIXO | MÉDIA | PROVÁVEL | `js/18-render-core.js:1043-1069` | Overlays `aria-modal="true"` não movem nem prendem foco; fechamento não devolve ao gatilho. |
| H2-11 | BAIXO | ALTA | CONFIRMADA | `runtime/axe-runner.cjs:63` | Runtime avalia apenas o DOM inicial após `load`; sem interação, modais, menu ou estados de erro. |
| H2-12 | INFO | ALTA | CONFIRMADA | `axe-adapter.cjs:36-41` | `counts.violations` conta grupos de regra, não nós. |
| H2-13 | BAIXO | MÉDIA | PROVÁVEL | `a11y.yml:82-86,88-90` | `sleep 1` fixo para o servidor; verificação `if: always()` pode mascarar a causa raiz. |

Verificações sem achado: nenhum ID duplicado em `index.html`; todos os alvos de
`aria-labelledby`/`aria-describedby` existem; `tabindex` só 0 e -1; nenhum caso confirmado de
`aria-hidden` em conteúdo focável; `sw.js` irrelevante para o runtime (service worker
bloqueado). `aria-controls="investTotalBox"` foi descartado como falso positivo (alvo criado
dinamicamente em `js/18-render-core.js:2000`).

#### Dimensão 3 — documentação, rastreabilidade e CI

| ID | Sev. | Conf. | Estado | Local | Resumo |
|---|---|---|---|---|---|
| H3-01 | MÉDIO | ALTA | CONFIRMADO | `b6/RASTREABILIDADE.md:50-51`; `b6/registro-correcoes.md:792` | Contagem "vigente" 312/312 com a premissa falsa de que `e2e/a11y` não mudou; houve 2 commits e o estado é 313. |
| H3-02 | BAIXO | ALTA | CONFIRMADO | `registro-correcoes.md:596,627,694,738,769`; `docs/README.md:3-7` | Cinco seções autodeclaradas "vigentes" no mesmo registro; README abre "Estado atual" com 294. |
| H3-03 | MÉDIO | ALTA | CONFIRMADO | `INVENTARIO-ACHADOS.md:49,51,541,622,698` | A11Y-026 e A11Y-028 aparecem "Validado" na tabela/§9 e "Aguardando decisão" no cabeçalho. |
| H3-04 | MÉDIO | ALTA | CONFIRMADO | `docs/README.md:19`; `INVENTARIO-ACHADOS.md` | Inventário não indexado, congelado em 12/12, 28 achados declarados mas só 16 detalhados; estados não refletem o HEAD. |
| H3-05 | BAIXO | ALTA | CONFIRMADO | `INVENTARIO-ACHADOS.md:46,672`; `a11y-runtime.spec.js:30` | A11Y-023 "Correção local" sem correção versionada (o HEAD ainda tem `waitForTimeout(400)`) e listado como dependente de redesign. |
| H3-06 | MÉDIO | ALTA | CONFIRMADO | `architecture.md:97` | Documento afirma ausência de axe-core/Playwright/CDP/chrome-remote-interface/firebase-tools; `package.json:32-35` os declara e `axe-adapter.cjs:15` usa axe-core. |
| H3-07 | MÉDIO | ALTA (ausência) / MÉDIA (estado individual) | PARCIAL | `REVISAO-DOCUMENTAL-A11Y-2026-12-11.md:96-114` | REV-01..23 sem estado individual de fechamento; reauditoria no HEAD abaixo. |
| H3-08 | BAIXO | ALTA | CONFIRMADO | `INTEGRACAO-A11Y-PERF-2026-12-13.md:121` × `:5` | "A11Y: VALIDADO COM RESSALVAS" em documento que nega aprovação global. |
| H3-09 | MÉDIO | ALTA | CONFIRMADO | `a11y.yml:52-59,80-86`; `code-e2e.yml:7-11` | Multiaba autenticado só via `code-e2e.yml` (main/dispatch); PRs não têm cobertura A11Y autenticada. Lacuna já conhecida (REV-19). |
| H3-10 | BAIXO | ALTA | CONFIRMADO | `b7/README.md:18` × `:82`; `a11y.yml:92-101` | README diz que o diretório inteiro é publicado; o CI publica só 2 arquivos. |
| H3-11 | MÉDIO | ALTA | CONFIRMADO | `b7/README.md`; `b7/estado-e-pendencias-2026-12-11.md` | Documentos duplicados (REV-23) e quatro contagens dentro do README da B7. |
| H3-12 | INFO | ALTA | CONFIRMADO | `docs/README.md:8`; `RASTREABILIDADE.md:11-27` | "B7 iniciada" × `PARCIAL`; 15 `PARCIAL` + 1 `BLOCKED` (C15), sem fechamento indevido. |
| H3-13 | INFO | ALTA | CONFIRMADO | `README.md:23`, `traceability.md:5`, `architecture.md:89-90`, `alpha-02.md:21-23` | Invariantes no-PASS duplicados em quatro documentos. |

### 11.5 Reconciliação A11Y-026 e A11Y-028 (H3-03)

A evidência não sustenta um estado único em nenhum dos dois:

- **A11Y-026:** há correção autorizada e reauditoria com `acimaDoLimite=0` (§4.10), mas o
  cabeçalho (§4.1) segue "Aguardando decisão".
- **A11Y-028:** há decisão do proprietário de 12/12, mas o próprio §4.10 registra que
  "storage durável permanece decisão futura".

Conclusão: rotular ambos como "Validado" é precipitado, e rotular ambos como puramente
"Aguardando decisão" esconde a correção já feita. Recomendação: separar as colunas
**Correção** (`AUSENTE` / `APLICADA` / `APLICADA NÃO COMMITADA`) e **Decisão**
(`PENDENTE` / `RESOLVIDA`), atualizando tabela, cabeçalho e §9 juntos. Enquanto a decisão não
for registrada, o estado de encerramento é **ABERTO**.

### 11.6 Reauditoria dos REV-01..23 no HEAD (H3-07)

- **Fechados ou sem evidência de persistência:** REV-02 (spec percorre as 9 abas; run
  `48972742672` success), REV-06 (spec falha em qualquer violação), REV-12 (`qa-session.json`
  ausente), REV-17 (`axeContext` aplica include/exclude/scopeSelector).
- **Abertos:** REV-04, REV-05, REV-07, REV-08, REV-10, REV-14, REV-15, REV-19, REV-21 e REV-23.
- **Parciais/presumidos:** REV-03, REV-09, REV-13, REV-18, REV-20 (o caminho `operationError`
  agora é `failed`, mas `completed` + `accessibility:null` persiste como A11Y-016) e REV-22.
- **Não verificáveis nesta rodada:** REV-01, REV-11 (Notion) e REV-16.

Nenhum REV foi declarado fechado sem evidência; a ausência de status individual no relatório
original permanece o problema principal.

### 11.7 Temas transversais

1. **Contagens sem fonte única:** 294, 281, 260, 310, 312 e 313 coexistem; só 313 é medido
   agora. A correção é registrar número + SHA + data em um único lugar e marcar o restante
   como histórico.
2. **Vocabulário duplicado:** enums/validadores repetidos entre módulos core e entre
   documentação (H1-05, H3-13), sem teste de identidade.
3. **Documentação afirmando o oposto do código:** `warnings` (H1-08), dependências
   (H3-06) e contagem (H1-07/H3-01).
4. **Cobertura de CI enganosa:** exit 0 do axe não significa conformidade (H2-02); PRs não
   rodam o multiaba (H2-04/H3-09); o workflow não dispara em mudanças de produto (H2-03).
5. **Evidência publicada sem verificação de conteúdo:** H2-05.
6. **Contratos vivos que aceitam estado contraditório:** H1-01 e H1-02.

### 11.8 Plano de prioridade recomendado

1. **Contratos vivos:** H1-01 e H1-02 (validar record e status no relatório; invariantes
   cruzadas), com testes negativos.
2. **Gate e evidência:** H2-02 (política de `incomplete`) e H2-05 (parse/schema/hash do
   verificador).
3. **Cobertura de CI:** H2-03 (filtros de produto), H2-04/H3-09 (multiaba em PR ou lacuna
   documentada explicitamente).
4. **Acessibilidade do produto:** H2-07 (nome do diálogo), H2-08 (landmarks), H2-09/H2-10
   (foco), H2-06 (espera de render).
5. **Validação e duplicação:** H1-03, H1-04, H1-05, H1-15.
6. **Documentação:** H3-01/H3-02/H3-03/H3-04/H3-05/H3-06/H3-08/H3-10/H3-11 e o estado dos REV.
7. **Decisões humanas pendentes:** H1-06, H1-13, semântica de H1-02, A11Y-026/028 e redesign
   de A11Y-017/018.

### 11.9 Veredito da rodada

- **Dimensão 1 (contrato/core):** APROVADA COM RESSALVAS.
- **Dimensão 2 (runtime/produto):** INCONCLUSIVA — runtime axe/Playwright **NOT RUN** no
  Termux; os achados são estáticos.
- **Dimensão 3 (documentação/CI):** PARCIAL.
- **Veredito global desta rodada:** **APROVADA COM RESSALVAS** para o harness de contrato,
  mantendo-se **PARCIAL** para documentação e **INCONCLUSIVA** para runtime/produto. Nenhum
  `PASS` contratual de acessibilidade é declarado.

### 11.10 Limitações

- Sem browser: axe, smoke autenticado, teclado/foco em tela, contraste medido e leitores de
  tela não foram executados.
- O branch ativo mudou durante a sessão (processo concorrente): `feat/code-accessibility`
  (`7e7d709a` → `383bcc77`) para `chore/repository-sync-infrastructure` (`55a1bd98` →
  `12746750`). A dimensão 2 leu os arquivos de `383bcc77` via `git show`, sem checkout.
- Notion, artefatos publicados no GitHub, retenção real, suíte E2E completa, `retention`
  77/77 e `code:security` 95/95 não foram verificados.
- `e2e/a11y/perf/**` não foi auditado além das dependências dos testes A11Y.
- `e2e/helpers/**` não foi auditado a fundo.
- `incident.cjs` e `authorization-ledger.cjs` não têm consumidor de produção hoje; achados
  neles são de contrato de referência.

### 11.11 Preservação

A investigação não criou, editou ou removeu arquivos do repositório; a única alteração é a
aplicação desta Seção 11 neste relatório (append), autorizada pelo proprietário. Nenhum
commit, push ou deploy; nenhum instrumento temporário persistiu. As alterações locais do
usuário, quando existentes, foram mantidas intactas.
