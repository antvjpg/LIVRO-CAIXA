# Arquitetura de sincronização — LIVRO-CAIXA

**Estado:** preparação aprovada; automação desativada.  
**Hub:** GitHub — `antvjpg/LIVRO-CAIXA`.  
**Lab:** GitLab — `antvjpg/LIVRO-CAIXA`.  
**Direção pretendida:** bidirecional (GitHub ↔ GitLab).  
**Modo pretendido:** transferência automática de branches, condicionada a validações; integração em `main` sempre manual e humana.

## 1. Limites de segurança

- Não sincronizar diretamente para `main`.
- Não executar merge automático, force-push, reset ou rebase destrutivo.
- Não sobrescrever histórico divergente.
- Transferir apenas branches explicitamente elegíveis.
- Detectar e ignorar eventos originados pelo próprio mecanismo de sincronização.
- Em conflito, falha de autenticação ou histórico não fast-forward, interromper e registrar diagnóstico.
- Preservar commits, tags e branches existentes; tags ficam fora da primeira etapa.
- Não armazenar tokens no repositório, em arquivos de configuração versionados ou nos logs.

## 2. Fluxo pretendido

1. Um push em branch elegível no Hub ou Lab dispara o respectivo pipeline.
2. O pipeline identifica origem, destino, branch e SHA.
3. Valida allowlist, ancestralidade e fast-forward.
4. Transfere a branch sem force-push.
5. Confirma o SHA remoto e registra origem/destino.
6. Se houver divergência, conflito ou falha, não tenta reconciliar automaticamente.
7. Alterações destinadas a `main` seguem por PR/MR, CI e aprovação humana.

## 3. Estado inicial observado

- Os dois `main` estavam no SHA comum `f513611afb5195b501a896f66ed5b7c7848c2986` durante a preparação.
- GitLab: 22 branches; `main` protegida; zero tags.
- GitHub: 22 branches; `main` sem proteção reportada pela listagem de branches; zero tags observadas.
- `feat/code-accessibility` diverge: GitHub `3f946456c7beabbb65fd9b9b1ff1c4a14d4f93d2`; GitLab `e2416747c5dc0a271b95d1dd498d919aff58426f`.
- GitLab está com Merge Requests desabilitadas.
- A divergência de `feat/code-accessibility` é bloqueadora para ativar sincronização bidirecional ampla.

## 4. Etapas de implantação

### Etapa A — Baseline e proteção
- Conciliar refs de todas as branches e identificar branches exclusivas.
- Revisar proteção de `main` no GitLab.
- Configurar proteção de `main` no GitHub antes de qualquer automação.
- Habilitar Merge Requests no GitLab.
- Definir allowlist inicial e política de exclusão de branches de backup.

### Etapa B — Infraestrutura em branch isolada
- Implementar workflows de transferência em ambos os provedores.
- Usar credenciais dedicadas de menor privilégio, guardadas em secrets/variables protegidas.
- Implementar validação de fast-forward, prevenção de loop, idempotência e logs sem segredos.
- Manter workflows desativados até revisão e aprovação.

### Etapa C — Piloto
- Usar branch descartável de teste, sem dados ou segredos de produção.
- Testar GitHub → GitLab e GitLab → GitHub.
- Testar idempotência, conflito, branch inexistente, credencial inválida e bloqueio de `main`.
- Confirmar que nenhum pipeline pode integrar automaticamente em `main`.

### Etapa D — Ativação controlada
- Ativar somente após aprovação explícita.
- Expandir allowlist gradualmente.
- Manter PR/MR como único caminho de integração em `main`.

## 5. Critérios de aceite

- Transferência funciona nos dois sentidos para branches elegíveis.
- Nenhum force-push ou sobrescrita de histórico.
- Eventos recursivos não geram loops.
- Divergências interrompem a transferência e geram diagnóstico.
- CI permanece independente e obrigatório conforme política do projeto.
- `main` protegida nos dois provedores.
- Nenhum merge automático em `main`.
- Cada transferência registra branch, SHA de origem, SHA de destino, direção e resultado.

## 6. Estado desta preparação

A implementação técnica foi preparada na branch `chore/repository-sync-infrastructure` (ver §7), mas a automação permanece desativada: nenhuma variável de ativação foi definida, nenhuma proteção foi alterada e nenhum commit foi aplicado a `main`. A sincronização não foi validada em produção.

**Estado observado nesta branch (`feat/app-layout-redesign`, inspeção 27/12/2026):** `scripts/repo-sync/{allowlist.txt,sync.mjs,sync.test.mjs}` e `.gitlab-ci.yml` existem; `.github/workflows/repository-sync.yml` **não está presente** nesta branch. Não presumir automação ativa.

## 7. Implementação (Etapa B, automação desativada)

Arquivos (referência da implementação preparada; confirmar presença por branch):

- `scripts/repo-sync/sync.mjs` — sincronizador (Git puro, Node sem dependências extras).
- `scripts/repo-sync/allowlist.txt` — branches elegíveis.
- `scripts/repo-sync/sync.test.mjs` — testes com repositórios Git locais temporários (`node --test`).
- `.github/workflows/repository-sync.yml` — GitHub → GitLab (Hub → Lab) [presente na branch `chore/repository-sync-infrastructure`; ausente nesta branch em 27/12/2026].
- `.gitlab-ci.yml` — GitLab → GitHub (Lab → Hub).

Fluxos: cada provedor roda o mesmo script a partir do próprio checkout (`--source .`) e envia para o outro; o par cobre os dois sentidos.

Garantias no código: `main`/`master` sempre bloqueadas (mesmo na allowlist, comparação sem diferenciar maiúsculas); nunca force-push; só fast-forward; nunca move branch para trás; divergência interrompe; SHA igual é no-op (quebra de loop); marcador `[repo-sync-skip]` no commit de topo interrompe; nomes de branch validados contra refspec/opção; credenciais da URL nunca são logadas (saída final é uma linha JSON com branch, SHAs, direção e resultado).

Resolução da origem: a origem precisa ser um repositório local e a referência da branch precisa existir de fato (`refs/heads/<branch>` ou `refs/remotes/origin/<branch>`). Quando a CI informa o SHA do evento (`--source-sha`), ele precisa ser exatamente o SHA dessa referência; SHA inválido, inexistente ou divergente interrompe. O HEAD do checkout nunca é usado como substituto. Por isso os pipelines buscam a branch explicitamente antes de executar.

Política única de ativação (igual nos dois provedores):

| `REPO_SYNC_ENABLED` | `REPO_SYNC_DRY_RUN` | Comportamento |
|---|---|---|
| diferente de `true` | qualquer | nenhuma transferência (nem no disparo manual) |
| `true` | diferente de `false` | apenas simulação (dry-run) |
| `true` | `false` | transferência permitida, sujeita à allowlist e aos demais bloqueios |

O padrão (variáveis ausentes) é desativado e em simulação. `--dry-run` só reforça a simulação; nunca a desliga.

Concorrência: cada provedor serializa execuções da mesma branch (`concurrency` no GitHub, `resource_group` no GitLab). Não há lock global entre os dois provedores; a garantia contra sobrescrita é o push não forçado mais a revalidação do SHA do destino imediatamente antes do push e após ele. Se o destino mudar no meio, a execução para sem alterar nada; divergências nunca são reconciliadas automaticamente.

Contexto confiável e segredos: o código executado com token nunca vem da branch sincronizada. No GitHub, o job com segredo só roda a partir da branch padrão (com checkout explícito dela) e a branch pedida é apenas dado (fetch após `git check-ref-format`); os testes rodam em job separado, sem segredos. No GitLab, o job com token exige branch protegida (`CI_COMMIT_REF_PROTECTED`) e o token deve ser variável protegida; os testes também rodam em job separado.

Mesmo repositório: além de comparar caminhos e URLs normalizadas (host + caminho, ignorando esquema e credenciais), o destino é comparado com os remotos configurados no checkout de origem.

Limitação dos testes locais: `sync.test.mjs` usa repositórios Git temporários e prova o núcleo nos dois sentidos, mas **não** comprova autenticação, permissões, regras de proteção nem o comportamento real dos runners de GitHub/GitLab.

## 8. Configurações externas e ativação

Pré-condições (nenhuma foi aplicada por esta implementação):

1. Proteção de `main` no GitHub (requer PR + checagens + revisão).
2. Merge Requests habilitadas no GitLab.
3. Tokens de menor privilégio, guardados como segredos mascarados/protegidos:
   - GitHub Actions → secret `GITLAB_SYNC_TOKEN` (GitLab, `write_repository`).
   - GitLab CI/CD → variável protegida/mascarada `GITHUB_SYNC_TOKEN` (fine-grained PAT, `contents: write`, somente este repositório).
4. Variável `REPO_SYNC_ENABLED=true` só no momento da ativação (em ambos os provedores); `REPO_SYNC_DRY_RUN=false` somente quando a transferência real for desejada.

Procedimento: (a) manter `REPO_SYNC_ENABLED` ausente; (b) criar a branch descartável `pilot/repo-sync-smoke` e marcá-la como protegida no GitLab (o token é variável protegida); (c) com `REPO_SYNC_ENABLED=true` e `REPO_SYNC_DRY_RUN=true`, rodar manualmente nos dois sentidos e conferir os logs JSON (SHA de origem resolvido, destino previsto); (d) definir `REPO_SYNC_DRY_RUN=false` e executar uma transferência real de cada lado na branch piloto, conferindo os SHAs; (e) expandir a allowlist gradualmente. Reversão: remover/desativar `REPO_SYNC_ENABLED` e, se necessário, revogar os tokens.
