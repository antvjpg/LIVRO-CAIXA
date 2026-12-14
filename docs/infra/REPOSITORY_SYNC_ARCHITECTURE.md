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

Esta branch contém somente o plano técnico. Nenhum workflow foi criado ou ativado, nenhuma configuração de proteção foi alterada e nenhum commit foi aplicado a `main`. A branch de infraestrutura no GitHub ainda precisa ser criada; a integração conectada não autorizou a operação de criação de refs (HTTP 403).