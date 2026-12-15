# C15 — Operação, recuperação e requisitos de desbloqueio da retenção

> **Estado vigente (12/12/2026): implementação corretiva R01–R04 concluída na branch e revisada tecnicamente, SEM PASS contratual.** Evolução do lock: `16f4bae8` (parcial) → `db64bb70` (LCK-01..06 provados; LCK-07 incompleto segundo revisão independente) → `d913b4a2` (LCK-07 resolvido com marcador de origem; `esperarArquivo()` com timeout). → `bf52469b` (LCK-07 reaberto pela revisão: marcador vinculado à identidade do lock movido; `esperarArquivo()` detecta filho já encerrado). Avaliação vigente de LCK-07: **ACEITO COM LIMITAÇÃO DOCUMENTADA** (decisão humana de 12/12/2026; a avaliação PARCIAL anterior fica preservada como histórica abaixo). A revisão independente de `db64bb70` reconheceu LCK-01..06 e apontou LCK-07, a espera dos testes e a documentação; este documento registra a correção, não substitui o histórico anterior. A revisão independente e o aceite contratual permanecem pendentes. A conclusão da implementação não equivale ao encerramento da C15. Auditoria real `conforme=true` (0 acima do limite, 0 expirados, 0 inválidos; última fotografia versionada: 46 artifacts em `47d666ea`), idempotência e falha/recuperação comprovadas no serviço real, workflow e alerta exercitados. O `cron` é pendência operacional pós-merge (decisão do proprietário). O histórico completo está na seção "Histórico (11–12/12/2026)" ao final; entradas marcadas como históricas não são estado vigente.

## 1. Estado atual

- Implementação: `retention.cjs` (núcleo síncrono), `retention-async.cjs` (compatibilidade assíncrona), `retention-github.cjs` (adaptador real de artifacts do GitHub) e `.github/workflows/retention.yml` (auditoria por push/cron/dispatch, com alerta).
- Auditoria real: listagem paginada completa; datas validadas; artifact sem dados temporais válidos nunca conta como conforme.
- Exclusão: só é registrada como `removido` com `verifyRemoval` retornando ausência booleana (`false`); retorno `undefined`/`null`/texto/inteiro é falha.
- Timeout: não repete DELETE; reconsulta o estado e marca `indeterminado` quando o artifact sumiu, ou falha quando continua presente.
- Testes: `retention.test.cjs` 34/34, `retention-async.test.cjs` 30/30, `retention-github.test.cjs` 13/13 (pós-R01–R04, R01/R02 v2, R01 v3, R02 v4, lock LCK-01–07 com provas multiprocesso, varredura concorrente e cancelamento).
- Evidência JSON: `evidencias/retencao-2026-12-12.json` é fotografia histórica do commit `47d666ea` (workflowRun nulo, execução local); não representa o código atual e não é substituída artificialmente.

## 2. Política Q8 vigente

| Classe | Prazo vigente |
|---|---|
| Credenciais, tokens e sessões | apenas durante a execução necessária |
| Dados brutos privados temporários | até o fim da investigação ou 7 dias |
| Artefatos derivados sanitizados | 30 dias |
| Artefatos aprovados para publicação | 90 dias |
| Metadados mínimos de proveniência | **30 dias** (era 180; decisão do proprietário em 12/12/2026) |
| Backups de artefatos excluídos | até 30 dias após exclusão do original |

## 3. Implementações comprovadas

- Planejador puro `planRetention`/`planBackupExpiry`, classificação por caminho e limites por artefato/agregado.
- Executor síncrono (`applyBackupRetention`/`runDailyRetention`) e assíncrono (`runBackupRetentionAsync`) compartilhando as mesmas regras.
- Interface de storage externo `{ listBackups(), removeBackup(), verifyRemoval() }` injetada; interface parcial falha fechado.
- Adaptador GitHub: listagem paginada, exclusão com 204/404/erro, verificação posterior e execução por CLI (`--apply` opcional).
- Workflow de auditoria (não executa exclusão), com alerta `if: failure()` que abre issue.

## 4. Evidências reais

- Idempotência: artifact `a11y-runtime-48896072120-1`: 1ª exclusão `true`, 2ª `false` (HTTP 404), `verifyRemoval` `false`.
- Falha real: DELETE com token inválido → HTTP 401; artifact permaneceu presente; nova tentativa com credencial válida confirmou a exclusão.
- Workflow na branch (push): run `48980813040` com sucesso; alerta exercitado criou a issue #11 (fechada como teste).
- Auditoria atual (12/12/2026, 17:45 UTC, commit `47d666ea`, 1 página, `total_count`=46 reconciliado): **46 artifacts**, todos dentro de 30 dias, `conforme=true` (JSON em `evidencias/retencao-2026-12-12.json`). O JSON anterior registrava 45 no commit `04240edd`; 40, 41, 45 e 46 são fotografias de momentos diferentes, não a mesma execução.
- Histórico de contagens: Notion 40; consulta posterior 44; JSON em `04240edd`: 45; JSON em `47d666ea`: 46. São momentos diferentes, não erro.

## 5. Testes automatizados

- `retention.test.cjs` 34/34; `retention-async.test.cjs` 19/19; `retention-github.test.cjs` 13/13.
- Helpers/relatórios completos: 83/83; A11Y: 281/281 (snapshot de 12/12/2026; atual 294/294 em 13/12/2026).
- Agregado 57/57 (`node --test` nos três arquivos de retenção): é a contagem de testes do `node:test` (top-level), não de assertions. O 32/32 anterior é contagem histórica.

## 6. Correções desta revisão (12/12/2026)

- **C15-01 (confirmação de exclusão):** executores exigem `verifyRemoval === false`; `undefined`/`null`/texto/inteiro viram falha; resposta de exclusão não booleana vira falha.
- **C15-02 (paginação):** a listagem percorre todas as páginas, deduplica por id e falha em página intermediária; conformidade só com listagem completa.
- **C15-03 (datas):** artifacts com datas ausentes/inválidas/incoerentes entram em `invalidos` e forçam `conforme=false`; comparação em milissegundos (sem arredondamento).
- **C15-04 (timeout):** após timeout do DELETE, reconsulta o estado em vez de repetir; ausência confirmada vira `removido` `indeterminado`, presença vira falha.

## 6.1 Correções finais R01–R04 (12/12/2026, pós-`04240edd`)

- **C15-R01 (v3):** `total_count` é obrigatório em todas as páginas, inteiro não negativo; a reconciliação com os IDs únicos é por igualdade exata. Total ausente, inválido ou inconsistente entre páginas falha, e página curta não substitui a reconciliação.
- **C15-R02 (v4):** datas de origem exigem inteiro seguro dentro do intervalo válido de `Date` (±8,64 × 10^15 ms), tanto para números quanto para strings decimais. Frações, valores extremos, strings gigantes, hex, expoente e espaços são inválidos; timestamps reais pré-1970 (ex.: `-1000`) permanecem válidos. Entrada inválida preserva o backup, gera alerta e `CLEANUP_WARNING`, com a mesma regra nos executores síncrono e assíncrono. Nunca exclui por data inválida.
- **C15-R03:** semântica única entre os executores: `remove=false` só conta como removido se `verifyRemoval` posterior confirmar ausência; verificação inválida é falha nos dois.
- **C15-R04:** o resultado do timeout distingue `requisicao: "indeterminada"`, `estadoFinal: "ausente"` e o motivo, sem esconder o timeout e sem repetir o DELETE.

## 6.2 Decisões e correções de concorrência/cancelamento (12/12/2026)

- **Lock:** somente local, entre processos da mesma máquina (`createFileLock` em `retention-async.cjs`). Motivo: o GitHub Artifacts não oferece CAS atômico de arquivo; lock entre ambientes exigiria serviço adicional, não aprovado. Decisão do proprietário.
- **Exclusão no CI (Opção A do proprietário):** a retenção efetiva é a expiração nativa do GitHub + auditoria diária; o executor de exclusão é manual/local e o workflow não recebe `actions: write`.
- **Cancelamento:** `signal` no executor; após abort, nenhuma exclusão nova inicia, os itens restantes ficam `nao-processado` e o estado é `CANCELADO` (nunca sucesso silencioso).
- **Workflow:** grupo de concorrência `retention-a11y` e registro da execução (data, run, SHA, JSON) no step summary.
- **A06 (retenção dos artifacts do C.O.D.E.):** 14 dias mantidos em `code-e2e.yml` e `c4-r26.yml` (30 no A11Y). Q8 é limite máximo: 14 ≤ 30 é conforme e reduz exposição; a rastreabilidade de auditoria não depende do artifact. Elevar para 30 só se o proprietário precisar de perícia por artifact pelo mês inteiro.

## 7. Pendências técnicas

- Cancelamento: o executor para entre operações (`signal` → `CANCELADO`, itens restantes `nao-processado`) e o adaptador repassa o `signal` ao `fetch` (listagem e DELETE).
- Lock local implementado entre processos da mesma máquina (`createFileLock`): aquisição por `mkdir` exclusivo, dono gravado atomicamente (tmp+rename), recuperação e liberação por `rename` do diretório com conferência de identidade exata, carência para metadados incompletos, e TTL renovado a cada item (falha de renovação interrompe novas exclusões). Limite: não compartilha o lock entre máquinas/ambientes (GitHub Artifacts não tem CAS atômico); distinto do grupo `concurrency` do GitHub Actions.
- **LCK-01..06 (12/12/2026, `db64bb70`):** provas multiprocesso e proteção da varredura contra quarentenas vivas: recuperação concorrente com vencedor único (LCK-01), liberação tardia não desloca o substituto (LCK-02), parâmetros inválidos recusados e `donoValido` exige inteiros seguros (LCK-03), morte entre `mkdir` e `owner.json` exige carência e temporários órfãos são limpos após um TTL (LCK-04), ciclo de vida e processo morto recuperado após TTL (LCK-05), renovação vinculada à instância com gancho de teste restrito ao executor de testes (LCK-06). Ganchos de teste existem em `antesDaConferencia` (recuperação/renovação) e `antesDaLiberacao` (liberação).
- **LCK-07 (12/12/2026, `d913b4a2`): RESOLVIDO COM EVIDÊNCIA.** Problema original (achado da revisão independente): o segundo ramo da varredura removia quarentena sem `owner.json` válido apenas pelo `mtime`; nome compatível e idade bastavam para autorizar exclusão. Correção: toda quarentena criada pelo protocolo (`stale`/`renew`/`release`) recebe atomicamente um marcador de origem `.quarentena.json` (versão, ownerId, pid, hostname, instante) imediatamente após o `rename` de posse; a varredura só considera quarentenas com marcador válido e, sem dono válido, exige ainda processo criador morto e diretório parado há mais de um TTL. Cenários cobertos por teste: A (diretório externo com nome compatível), B (sem `owner.json`), C (`owner.json` corrompido), D (quarentena legítima expirada varrida), E (lock válido jamais removido), F (falha real de restauração preserva a órfã e não apaga o substituto), G (nomes externos/semelhantes). Limitações: `mtime` futuro é preservado (política conservadora); a prova de identidade é do marcador, não criptográfica; o marcador de uma quarentena antiga criada antes desta versão não existe e a quarentena é preservada.
- **Sincronização dos testes (12/12/2026, `d913b4a2`):** `esperarArquivo()` tem limite padrão de 30 s, rejeita quando o filho encerra antes do sinal (informando código/sinal e o arquivo), sempre limpa intervalo, timeout e listener e possui teste próprio (sucesso, timeout, encerramento antecipado, sinal seguido de saída normal, ausência de listeners residuais).
- Testes multiprocesso reais cobrem disputa pelo lock novo e pelo expirado, ciclo de vida, liberação, recuperação concorrente, renovação e varredura concorrente; cenários de metadados inválidos são cobertos em processo único.
- Sem consumidor real de produto do ledger C16.

## 8. Pendências operacionais pós-merge

- `cron` do `retention.yml` só roda na branch padrão (`main`): após o merge. **Decisão do proprietário: não bloqueia o encerramento técnico.**
- Após merge, conferir a primeira execução agendada.

## 9. Critérios de aceite (estado real)

- [x] Storage externo real configurado (GitHub Artifacts, por token) e usado.
- [ ] Agendador real rodando diariamente (**pós-merge**; decisão do proprietário: ignorado como bloqueio).
- [x] Execução bem-sucedida com exclusão efetiva comprovada (idempotência + recuperação).
- [x] Execução com falha forçada gerando alerta e estado correto (HTTP 401; issue #11).
- [x] Repetição provando idempotência.
- [x] Backups verificados quanto à expiração relativa à origem.
- [x] Artefatos de CI conferidos contra os prazos Q8 (conforme; 46 na fotografia versionada de `47d666ea`; 41 é registro histórico).
- [x] Evidência registrada no Notion (registro do proprietário em 12/12/2026 para `0415932`; não verificável por este agente sem acesso ao Notion).
- [ ] Revisão independente e aceite humano do proprietário (aceite registrado em 11/12/2026; revisão independente pendente).

Nenhum `PASS` contratual.

## Histórico (11–12/12/2026)

> Seções abaixo preservadas como registro histórico. Tabelas e contagens antigas (por exemplo 180 dias de proveniência, 29/29 ou 6/6) refletem o momento em que foram escritas.

## 1. Política aprovada (Q8)

| Classe | Prazo |
|---|---|
| Credenciais, tokens e sessões | apenas durante a execução necessária |
| Dados brutos privados temporários | até o fim da investigação ou 7 dias |
| Artefatos derivados sanitizados | 30 dias |
| Artefatos aprovados para publicação | 90 dias |
| Metadados mínimos de proveniência | 180 dias (histórico; vigente: 30 dias desde 12/12/2026) |
| Backups de artefatos excluídos | até 30 dias após exclusão do original |

## 2. O que já existe (implementação local)

- `e2e/helpers/retention.cjs`: classificação por caminho, prazos, limites por artefato/agregado, planejador puro, exclusão verificada e idempotente, `applyBackupRetention`, `filterRestorable`, `utcDay`, `storageExternoValido` e `runDailyRetention`.
- `e2e/helpers/global-teardown.cjs`: aplica a retenção local ao fim de cada execução e registra `CLEANUP_WARNING` em falha.
- Interface de storage externo: `{ listBackups(), removeBackup(), verifyRemoval() }` injetada; ausência ou interface parcial falha fechado. Exclusão solicitada só conta como removida após `verifyRemoval()` confirmar que o item não existe mais; executor síncrono (um storage assíncrono exigirá mudança própria).
- Testes locais com storage controlado: `retention.test.cjs` (29/29), incluindo exclusão não confirmada e falha de verificação.
- **Executor assíncrono de compatibilidade:** `retention-async.cjs` reutiliza `planBackupExpiry` (sem nova interpretação de Q8), aguarda storage externo com limite por operação (timeout), confirma ausência por `verifyRemoval` e trata remoção já efetuada de forma idempotente. Falha de API nunca vira exclusão confirmada. Testes: `retention-async.test.cjs` (6/6). O executor síncrono permanece inalterado.
- **Ainda pendente (etapas 4–7):** adaptador GitHub Artifacts, agendador, verificação no serviço externo, lock/claim para execuções concorrentes, retentativas com backoff e alertas operacionais.

## 3. O que falta para concluir (dependente de infraestrutura real)

1. Storage externo real que implemente `listBackups`/`removeBackup` com credencial e acesso controlados.
2. Agendador real (fora do agente) que invoque `runDailyRetention` diariamente.
3. Acesso ao histórico de artifacts do GitHub para conferir os prazos atuais (14 dias em code-e2e/c4-r26; 30 dias no A11Y) contra os prazos Q8.
4. Evidência de execução: sucesso, falha, repetição e tratamento de `CLEANUP_WARNING`.

Nada disso pode ser simulado. Sem esses itens, C15 continua `BLOQUEADA`.

## 4. Procedimento operacional (quando a infraestrutura existir)

1. **Ensaio (dry-run):** `node e2e/helpers/retention.cjs --daily` (sem `--apply`). Nada é apagado.
2. **Conferência:** `executionStatus` deve ser `completed`; `incomplete` indica storage ausente ou limite excedido; `failed` indica erro de listagem/descarte; `rejected` indica entrada inválida.
3. **Aplicação:** `node e2e/helpers/retention.cjs --daily --apply`. O CLI não recebe storage: a exclusão local prossegue e o resultado volta `incomplete` com `CLEANUP_WARNING` quando não há storage externo; com storage injetado programaticamente, os backups são aplicados.
4. **Verificação:** conferir `warnings`, `backupRetention`, `limits` e a ausência dos itens expirados.
5. **Registro:** guardar a saída JSON no diretório de proveniência da execução, sem conteúdo de backup.

## 5. Recuperação segura

- Restaurar somente via `filterRestorable`: nunca reintroduzir artefato expirado.
- Antes de restaurar: `dry-run`, conferir o filtro e validar o hash do conteúdo restaurado.
- Nunca apagar backup manualmente fora do mecanismo; nunca apagar durante uma execução em andamento.
- Em falha parcial: registrar `CLEANUP_WARNING`, inspecionar `warnings`, não repetir às cegas.

## 6. Critérios de evidência para encerrar C15 (quando desbloqueada)

- [ ] Storage externo real configurado e identificado (sem segredo no repositório).
- [ ] Agendador real executando `runDailyRetention` diariamente.
- [ ] Execução bem-sucedida com exclusão efetiva comprovada.
- [ ] Execução com falha forçada gerando `CLEANUP_WARNING` e `failed`/`incomplete` corretos.
- [ ] Repetição provando idempotência.
- [ ] Backups verificados quanto à expiração relativa à origem.
- [ ] Artefatos de CI conferidos contra os prazos Q8.
- [ ] Evidência registrada no Notion e no repositório.
- [ ] Revisão independente e aceite humano do proprietário.

Nenhum critério acima foi marcado na criação (11/12/2026). Atualização 12/12/2026: as seções posteriores registram idempotência real, falha 401 com recuperação, retenção de 30 dias e alerta exercitado. Nenhum `PASS` contratual.

## Execução real da auditoria de artifacts (12/12/2026)

- `retention-github.cjs` foi executado contra a API real do GitHub (token autenticado, sem impressão do token) no repositório `antvjpg/LIVRO-CAIXA`.
- Resultado: **38 artifacts**; **2 acima do limite Q8 de CI (30 dias)**, ambos `testes-evidencias` com retenção configurada de **90 dias**; nenhum artifact expirado ainda presente.
- Nada foi excluído: a exclusão é destrutiva e exige autorização explícita.
- O workflow agendado `retention.yml` não pode ser despachado nem agendado antes de existir na branch padrão (`main`): o GitHub respondeu HTTP 404. Contorno aplicado: execução local contra a API real; o agendamento passa a valer após merge.
- Pendente: ajustar a retenção dos artifacts na origem (90 → ≤30 dias) ou autorizar a exclusão; decidir quem opera e como as falhas são alertadas.

## Exclusão e ajuste de retenção executados (12/12/2026)

- Autorizado pelo proprietário: exclusão dos dois artifacts, ajuste de retenção e definição do GitHub como storage externo.
- Excluídos os artifacts `14923303998` e `14920318426` pela API do GitHub (DELETE), com confirmação.
- Retenção de artifacts e logs do repositório ajustada de 90 para 30 dias (máximo permitido pelo plano: 90).
- Reauditoria real após as ações: **37 artifacts, `conforme=true`, `acimaDoLimite=0`, `expiradosPresentes=0`**.
- O `retention.yml` continua sem poder ser agendado/despachado antes de existir na branch padrão.

## Itens 2–4 (12/12/2026)

- **Alerta de falha:** `retention.yml` ganhou o passo "Alerta de falha" (`if: failure()`), que abre issue com o link da run; permissão `issues: write`. Só executará após o workflow existir na branch padrão.
- **Evidência de falha e repetição (serviço real):**
  - Falha: token inválido → `FALHA: HTTP 401` e `exit 1`.
  - Repetição: duas execuções reais consecutivas produziram saída **idêntica**, `exit 0`, `total=38`, `conforme=true`, `acimaDoLimite=0`, `expiradosPresentes=0`.
  - Idempotência de exclusão: não reexercitada (exigiria excluir outro artifact; sem autorização).
- **Retenção de proveniência (item 4):** o GitHub limita a retenção do repositório a 90 dias (máximo do plano), e o limite operacional de CI adotado é 30. Portanto o artifact do GitHub não pode ser o registro de proveniência do Q8. Decisão registrada: a classe `PROVENIENCIA` vale para o store local; o artifact do GitHub é cópia operacional de 30 dias.

## Complemento (12/12/2026): idempotência real e mapeamento Q8

- **Idempotência de exclusão comprovada no serviço real:** artifact `a11y-runtime-48896072120-1` (id `16580257492`), antigo e não referenciado: primeira exclusão `true`; segunda `false` (HTTP 404); `verifyRemoval` `false`. Executado pelo próprio módulo `retention-github.cjs`.
- **Mapeamento das classes Q8:**

| Classe | Onde vive | Prazo efetivo |
|---|---|---|
| Credenciais/sessão | `e2e/.state` (descartado no teardown) | durante a execução |
| Bruto privado | `e2e/.artifacts` (sem subpasta pública) | 7 dias local; não publicado |
| Derivado sanitizado | `e2e/reports` e store A11Y | 30 dias; artifact GitHub 30 dias |
| Publicado | relatórios aprovados | 90 dias (quando houver) |
| Proveniência | `a11y/<runId>/proveniencia` | 30 dias local e 30 dias no GitHub (a partir de 12/12/2026) |
| Backups | storage externo | 30 dias após exclusão da origem |

- **Proveniência (item 4):** decisão registrada em 12/12/2026 — a retenção de proveniência passou a 30 dias (mesma da cópia no GitHub); storage durável adicional deixou de ser necessário para Q8.

## Exercício do workflow e do alerta na branch (12/12/2026)

- O `cron` não pode rodar fora da branch padrão (limitação do GitHub), mas **push** roda: o `retention.yml` ganhou gatilho de push restrito aos arquivos da retenção e executou com sucesso na branch (run `48980813040`).
- O alerta foi exercitado com uma falha controlada temporária (token inválido): a run `48980921478` falhou e criou a issue #11, depois fechada como teste. O token real foi restaurado no commit `35e0d7f4`.
- Conclusão: o corpo do workflow e o alerta estão comprovados; somente a periodicidade do `cron` depende da branch padrão.

## Limitação do cron na branch (12/12/2026)

**NÃO EXECUTÁVEL NA BRANCH:** o `schedule` do GitHub Actions só roda na branch padrão (`main`). Contornos comprovados na branch: gatilho de push restrito aos arquivos da retenção (run `48980813040`) e alerta exercitado com falha controlada (issue #11). Após o merge, o cron passa a valer sem alteração de código.

## Atualização de proveniência (12/12/2026)

O proprietário alterou a classe de proveniência de **180 para 30 dias** (`RETENCAO_MS.PROVENIENCIA`), eliminando a divergência com o limite do GitHub. A tabela Q8 no topo deste documento é o registro histórico da decisão anterior; esta linha é o estado vigente. Testes de retenção atualizados (29/29).

## Executor no CLI (12/12/2026)

`retention-github.cjs --apply` usa `createGithubArtifactsStorage` + `runBackupRetentionAsync`. Execução real: 40 artifacts avaliados, todos `preservado`, `ok=true`, nenhuma exclusão (a expiração nativa do GitHub já os remove). O modo padrão continua sendo a auditoria somente leitura.

## Falha real do DELETE e recuperação (12/12/2026)

- Alvo: `a11y-runtime-48896218016-1` (id `16581300197`), antigo e não referenciado.
- DELETE com token inválido: **HTTP 401** (falha real do serviço); o artifact **permaneceu presente**.
- Nova tentativa com token válido: **exclusão confirmada**; `verifyRemoval` final `false`.
- Executado pelo próprio módulo `retention-github.cjs`.

## Decisão sobre o cron (12/12/2026)

O proprietário determinou que o cron, documentado como **não executável nesta branch**, seja ignorado como bloqueio: é pendência operacional pós-merge e não impede o encerramento técnico da C15 na branch.


## LCK-07 — correção da prova de identidade (12/12/2026)

> Rodada corretiva após revisão independente de `df413bbf`. **Nenhum PASS contratual; C15 e B6 não concluídas.**

### Identificação

- SHA revisado (implementação): `d913b4a2` (`d913b4a297ea38da666ba4e57d618f92250fad3a`); documento: `df413bbf`.
- Correção: `bf52469b`.
- CI do tip `7766b6dc` (contém `bf52469b`): C.O.D.E. A11Y run `49039096780` (jobs “Runtime A11Y (axe + Chromium)” e “Contrato A11Y (Node, sem browser)”) e Retenção A11Y run `49039096857`; ambos **success**.
- Arquivos: `e2e/helpers/retention-async.cjs`, `e2e/helpers/retention-async.test.cjs`.

### Problema original (revisão independente)

O marcador `.quarentena.json` era um JSON previsível (versão, ownerId, pid, hostname, instante) sem relação verificável com o `owner.json` da quarentena, e o teste de quarentena legítima fabricava manualmente o diretório, o `owner.json` e o próprio marcador antes de verificar a varredura. Prova circular: demonstrava que a rotina aceitava o formato, não que a origem era legítima.

### Correção

- O marcador agora registra a identidade exata da instância movida (`lock`: ownerId, criadoEm, atualizadoEm, expiraEm; `null` quando não havia dono válido) e é regravado após a renovação quando a identidade muda.
- A varredura só remove quando o `owner.json` da quarentena é válido **e** confere exatamente com a identidade do marcador, além de dono expirado há mais de um TTL e (em `renew-`) diretório parado há mais de um TTL sem dono vivo.
- `owner.json` ausente, corrompido ou divergente do marcador: preservado sempre.

### Testes

- **Legítima por execução real:** o filho do protocolo pausa na renovação, B ocupa o caminho original, a restauração falha e a quarentena órfã é preservada com marcador conferindo exatamente com o `owner.json` gravado pelo próprio protocolo; após expiração, TTL e `mtime` antigos, a varredura a remove. Lock válido de B permanece intacto.
- **Adversariais:** marcador estruturalmente válido com `owner.json` ausente, corrompido ou de identidade divergente; marcador ausente, corrompido, com versão inválida, sem `lock`; nomes semelhantes/fora do padrão; `mtime` futuro; falha de restauração. Todos preservados.
- **Regressão LCK-01..06:** sem regressão.

### Limitação e decisão do proprietário

Sem segredo compartilhado, o marcador prova **consistência entre os dois arquivos**, não **autenticidade contra fabricação deliberada**: uma pasta externa que forje `owner.json` e marcador coerentes entre si ainda seria removida quando expirada. Impedir isso exigiria um segredo (ex.: HMAC com chave local), o que amplia o escopo aprovado. **LCK-07 permanece PARCIAL até decisão humana** entre: (a) aceitar consistência como critério para o lock local de máquina única; ou (b) autorizar um segredo compartilhado para autenticar o marcador.

### `esperarArquivo()`

Resíduo corrigido: se o filho já encerrou antes da chamada, a espera falha imediatamente (sem aguardar o timeout). Testes cobrem sucesso, timeout, encerramento antecipado, filho já encerrado, arquivo simultâneo ao encerramento, sinal seguido de saída normal e ausência de listeners/timers residuais.

### Testes locais

`retention-async.test.cjs` **30/30** (três rodadas), `retention.test.cjs` **34/34**, `retention-github.test.cjs` **13/13**; `code:syntax` OK.


## Consolidação LCK-01..07 e decisão humana sobre LCK-07 (12/12/2026)

> Consolidação documental sobre `0e0e9023` (HEAD verificado igual ao remoto). **Nenhum PASS contratual; C15 e B6 não concluídas.**

### Decisão humana LCK-07

- **LCK-07: ACEITO COM LIMITAÇÃO DOCUMENTADA** (opção A, decisão do proprietário em 12/12/2026).
- A consistência entre `.quarentena.json` e `owner.json` é a garantia adotada para o Lock local.
- A solução protege contra colisões acidentais, inconsistências e adulterações parciais contempladas pelos testes.
- **Não há garantia contra fabricação deliberada dos dois arquivos por outro processo com acesso de escrita ao diretório.**
- A limitação é conhecida, explícita e aceita pelo proprietário; não é exigida autenticação criptográfica nem infraestrutura adicional para o escopo atual.
- Qualquer ampliação futura dessa garantia depende de nova decisão humana.
- Distinções preservadas: consistência dos dados ≠ identificação da quarentena ≠ proteção contra colisões acidentais ≠ resistência à fabricação deliberada.

### Estado consolidado

| Item | Estado | Evidência | Ressalva |
| --- | --- | --- | --- |
| LCK-01 | RESOLVIDO COM EVIDÊNCIA | recuperação concorrente multiprocesso (vencedor único) | — |
| LCK-02 | RESOLVIDO COM EVIDÊNCIA | liberação tardia multiprocesso; substituto intacto | — |
| LCK-03 | RESOLVIDO COM EVIDÊNCIA | parâmetros inválidos recusados; `donoValido` com inteiros seguros | — |
| LCK-04 | RESOLVIDO COM EVIDÊNCIA | morte entre `mkdir` e `owner.json`; temporários órfãos limpos após TTL | cenários locais; não cobre todo filesystem |
| LCK-05 | RESOLVIDO COM EVIDÊNCIA | ciclo de vida e processo morto recuperado após TTL | — |
| LCK-06 | RESOLVIDO COM EVIDÊNCIA | renovação × substituição multiprocesso; varredura concorrente | durante a renovação o caminho pode ficar temporariamente livre; o executor respeita a falha de renovação e não inicia novas exclusões |
| LCK-07 | ACEITO COM LIMITAÇÃO DOCUMENTADA | marcador vinculado à identidade do dono; quarentena legítima produzida pelo protocolo; adversariais preservados | sem garantia contra fabricação deliberada de par consistente (aceita pelo proprietário) |

### `esperarArquivo()`

Mantido o estado corrigido (`bf52469b`, preservado): filho já encerrado antes da chamada é detectado imediatamente, timeout e encerramento antecipado têm mensagens claras, a corrida arquivo×encerramento é coberta pela última checagem, e listeners/timers são sempre limpos (teste próprio).

### Verificação desta consolidação

- Execução local em `0e0e9023`: `retention-async` 30/30, `retention` 34/34, `retention-github` 13/13; `node --check` OK.
- Robusteza dos testes (12/12/2026, `9a8adb3f`): o helper `esperar(filho)` podia pendurar quando o filho já tinha saído antes do listener; agora resolve por `exitCode`/`signalCode`. Causa da instabilidade observada: passo compartilhado de helpers cancelado por timeout do runner em duas tentativas do SHA `d95db829`, sem falha de teste. Comando exato do CI executado localmente: 94/94.
- CI no SHA final do código `9a8adb3f`: C.O.D.E. A11Y run `49043612800` (reexecução success; jobs “Runtime A11Y (axe + Chromium)” e “Contrato A11Y (Node, sem browser)”; a primeira tentativa teve o Runtime cancelado pelo push concorrente de outra sessão) e Retenção A11Y run `49043612817` success.
- Regressão: aquisição, dono, renovação, liberação, recuperação, proteção contra substituição, quarentena, restauração, exclusão, arquivos ausentes/corrompidos, concorrência e limpeza de temporários são cobertos pela suíte executada; R01–R04 não foram reabertos.

### Pendências da C15/B6

- **Técnicas:** nenhuma aberta na LCK. A C15 mantém pendências contratuais de evidência de execução contínua da política.
- **Operacionais:** `cron` do `retention.yml` só roda em `main` após merge; conferir a primeira execução agendada; instabilidade do runner observada em um run (cancelamento por timeout, reexecutado com sucesso).
- **Contratuais/documentais:** revisão independente desta consolidação; aceite humano; nenhum PASS contratual declarado.
- **Humanas:** somente a avaliação final e o aceite do proprietário.


## Retificação vigente — operação C15 após migração para GitLab (15/12/2026)

- A referência operacional desta rodada é o GitLab `antvjpg/LIVRO-CAIXA`, branch `feat/code-accessibility`, HEAD `a0527f3f2b8fcf4715217be0f9802f670b4b8cc1`.
- Pipeline #34 (`3204586125`) executou somente `a11y-contract` e `worker-tests`; não executou o runtime A11Y, o CODE E2E nem comprova execução da rotina de retenção.
- O pipeline #33 falhou em `code-e2e` (job `19014443227`); essa falha não é evidência de regressão da retenção, mas impede declarar a suíte E2E global verde.
- Estado C15: **BLOCKED / EXTERNAL_DEPENDENCY** para dependências externas de armazenamento/execução contínua não disponíveis nesta configuração. Não afirmar equivalência de workflows: `.github/workflows/retention.yml` e `model-failed-alert.yml` não foram portados para GitLab nesta migração.
- Decisão humana LCK-07 permanece vigente: aceitar consistência entre marcador e owner para o lock local, com a limitação contra fabricação deliberada explicitamente registrada. Não reabrir essa decisão como defeito técnico sem evidência nova.
- Cron/agendamento não é critério de encerramento da B6 nesta fase, conforme decisão do proprietário. Isso não prova execução agendada nem elimina a dependência externa documentada.
- C15 não recebe PASS contratual; revisão independente final e aceite humano de B6 continuam pendentes.
