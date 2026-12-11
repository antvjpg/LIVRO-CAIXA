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
