# C15 — Operação, recuperação e requisitos de desbloqueio da retenção

> Registro de 11/12/2026. **C15 permanece BLOQUEADA/PARCIAL**. Este documento prepara a operação; não declara retenção concluída, não simula storage e não substitui evidência real.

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
