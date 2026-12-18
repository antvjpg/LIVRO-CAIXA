# Q12 — Matriz operacional de aprovações, exceções e incidentes

> Proposta técnica de 11/12/2026 para aprovação do proprietário. **Não é `PASS` contratual.** As cinco decisões de política foram tomadas pelo proprietário em 13/12/2026 (seção "Decisões do proprietário"); as linhas com "PENDENTE" abaixo são o texto original da proposta e devem ser lidas como histórico, salvo quando anotadas com a decisão. A validação independente da implementação permanece pendente.
>
> Estados auxiliares (não contratuais): `IMPLEMENTATION_COMPLETE`, `VALIDATION_PENDING`, `EXTERNAL_DEPENDENCY`, `PRODUCT_FLOW_PENDING` (`core/status-taxonomy.cjs`).

## Regra padrão (proposta)

Negar a operação quando: autorização ausente; contexto divergente (capability, finalidade, destino, classe, política, digest); validade expirada; autorização revogada; incidente que invalide a autorização; consumo já realizado; revisão ausente ou não favorável; aprovador diferente do designado; decisão anterior à revisão.

Implementação atual que já aplica essas negações: `publication-gate.cjs` (`authorizationProblem`), `authorization-ledger.cjs` (`check`/`consume`) e `incident.cjs` (`decideException`). Aprovação humana deve ser explícita, rastreável e vinculada ao contexto.

## Campos obrigatórios por cenário

`Identificador · Evento · Risco · Condição de entrada · Ação automática · Aprovação humana · Responsável · Expiração · Revogação · Evidência · Recuperação`

### S01 — Solicitação de autorização válida

| Campo | Conteúdo |
|---|---|
| Evento | Pedido de exceção/autorização com contexto completo. |
| Risco | Concessão indevida se os papéis ou a validade não forem verificados. |
| Condição de entrada | `requester`, `reviewer` e `approver` distintos; `expiresAt` futuro; classe ≠ C4/C5; justificativa, escopo, finalidade, destino, evidência e rollback preenchidos. |
| Ação automática | `requestException` cria `requested`; `registerReview` registra parecer imutável; `decideException` só aprova com parecer favorável e validade revalidada. |
| Aprovação humana | Obrigatória pelo `approver` designado. **Responsável designado: decidido em 13/12/2026** (papel `approver`; ver decisão 1). |
| Responsável | `approver` do pedido (papel), não uma pessoa presumida. |
| Expiração | Definida no pedido; **valor máximo: decidido em 13/12/2026** (`expiresAt` obrigatório; padrão ≤ 30 dias; maior exige justificativa; ver decisão 2). |
| Revogação | Via ledger (`revoke`) ou incidente (`revokeByIncident`). |
| Evidência | Pedido, parecer, decisão, datas, `evidenceRef` e `rollbackPlan`. |
| Recuperação | Reverter a operação e revalidar; nova solicitação exige novo pedido. |

### S02 — Autorização expirada

| Campo | Conteúdo |
|---|---|
| Evento | Uso ou aprovação depois de `expiresAt`. |
| Risco | Aprovação tardia de algo vencido. |
| Condição de entrada | `Date.parse(expiresAt) <= at`. |
| Ação automática | `decideException` lança `exception_expired`; ledger retorna `authorization_expired`; gate nega `authorization_expired`. |
| Aprovação humana | Não reativa; exige novo pedido. |
| Responsável | Sistema; novo pedido pelo `requester`. |
| Expiração | Definitiva. |
| Revogação | Implícita (expirada). |
| Evidência | Teste `C14 exception expiring between request and approval...`. |
| Recuperação | Nova solicitação com validade futura. |

### S03 — Revogação voluntária

| Campo | Conteúdo |
|---|---|
| Evento | Proprietário/operador revoga antes do uso. |
| Risco | Uso após revogação. |
| Condição de entrada | `revoke(id, {at, reason})`. |
| Ação automática | Estado `revoked`; `check` retorna `authorization_revoked`; consumo recusado. |
| Aprovação humana | Motivo obrigatório; **quem pode revogar: decidido em 13/12/2026** (`owner` e `approver` concedente; incidente via `revokeByIncident`; ver decisão 3). |
| Responsável | Operador autorizado. |
| Expiração | Mantida para registro. |
| Revogação | Final para aquela autorização. |
| Evidência | Registro de `revokedAt`/`revokeReason` e testes do ledger. |
| Recuperação | Nova autorização. |

### S04 — Incidente de segurança

| Campo | Conteúdo |
|---|---|
| Evento | Incidente que invalida autorizações relacionadas. |
| Risco | Reutilização após incidente. |
| Condição de entrada | `incidentRef` vinculado à entrada; `revokeByIncident`. |
| Ação automática | Revoga as ativas do incidente; gate nega `authorization_incident`; incidente segue passos obrigatórios. |
| Aprovação humana | Revalidação e encerramento por revisor independente (já no modelo de incidente). |
| Responsável | Operador do incidente e revisor. |
| Expiração | Autorizações revogadas não expiram para uso. |
| Revogação | Imediata. |
| Evidência | Histórico do incidente e teste de integração com o ledger. |
| Recuperação | Após encerramento, novo pedido de autorização. |

### S05 — Tentativa de consumo repetido

| Campo | Conteúdo |
|---|---|
| Evento | Segunda tentativa de consumo da mesma autorização. |
| Risco | Replay/efeito duplicado. |
| Condição de entrada | Entrada já `consumed`. |
| Ação automática | `check` retorna `authorization_replayed`; `consume` falha; sem marcação nova. |
| Aprovação humana | Não aplicável; exige nova autorização. |
| Responsável | Sistema. |
| Expiração | N/A. |
| Revogação | N/A. |
| Evidência | Teste "consumed authorization can never be replayed" e "two competing uses". |
| Recuperação | Nova autorização. |

### S06 — Mudança de contexto

| Campo | Conteúdo |
|---|---|
| Evento | Uso com capability/finalidade/destino/classe/política/digest diferentes dos autorizados. |
| Risco | Autorização de um fluxo liberar outro. |
| Condição de entrada | Divergência em qualquer campo vinculado. |
| Ação automática | Ledger nega com `authorization_<campo>_mismatch`; gate nega com motivo específico; sem consumo. |
| Aprovação humana | N/A; exige autorização correta. |
| Responsável | Sistema. |
| Expiração | N/A. |
| Revogação | N/A. |
| Evidência | Teste "ledger entry is bound to the gate context". |
| Recuperação | Emitir autorização para o contexto correto. |

### S07 — Aprovação pendente

| Campo | Conteúdo |
|---|---|
| Evento | Decisão antes do parecer ou por pessoa não designada. |
| Risco | Aprovação sem revisão. |
| Condição de entrada | `review` ausente, não aprovada, ou `actor !== approver`. |
| Ação automática | `review_missing`, `review_not_approved`, `not_approver`, `review_after_decision`. |
| Aprovação humana | Obrigatória e formal. |
| Responsável | `reviewer` e `approver` designados. |
| Expiração | A do pedido. |
| Revogação | Normal. |
| Evidência | Testes do incidente e do gate. |
| Recuperação | Completar a revisão e decidir dentro da validade. |

### S08 — Falha durante operação autorizada

| Campo | Conteúdo |
|---|---|
| Evento | Erro na navegação, coleta ou limpeza após a autorização. |
| Risco | Perda de causa primária ou estado limpo falso. |
| Condição de entrada | `error` no runner ou falha de cleanup. |
| Ação automática | Resultado preserva `operationError`; falha de limpeza vira `CLEANUP_WARNING`; nenhum sucesso inventado. |
| Aprovação humana | A do contexto; falha não a consome indevidamente. |
| Responsável | Operador que investiga. |
| Expiração | A do pedido. |
| Revogação | Recomendada se houver exposição. |
| Evidência: | Registro de execução e `cleanupError`. |
| Recuperação | Repetir após limpeza confirmada. |

### S09 — Reutilização após incidente

| Campo | Conteúdo |
|---|---|
| Evento | Tentar usar autorização revogada por incidente. |
| Risco | Bypass do incidente. |
| Condição de entrada | Entrada `revoked` ou `incidentRef` ativo. |
| Ação automática | `authorization_revoked`/`authorization_incident`; nunca consome. |
| Aprovação humana | Nova autorização após encerramento do incidente. |
| Responsável | Operador do incidente. |
| Expiração | N/A. |
| Revogação | Definitiva para a autorização. |
| Evidência | Teste "incident revocation invalidates the linked authorization". |
| Recuperação | Novo pedido após revalidação. |

## Aprovações humanas necessárias (não presumidas)

- [x] Responsável por aprovar exceções (papel/pessoa) — decidido em 13/12/2026.
- [x] Validade máxima de uma autorização — decidido em 13/12/2026.
- [x] Quem pode revogar e sob quais condições — decidido em 13/12/2026.
- [x] Política de escalonamento quando o `approver` está indisponível — decidido em 13/12/2026.
- [x] Aceite da regra de negação padrão acima — decidido em 13/12/2026.

Os cinco itens de política foram decididos pelo proprietário em 13/12/2026 (ver seção "Decisões do proprietário"). O estado auxiliar `VALIDATION_PENDING` permanece aplicável apenas à validação independente ainda pendente, não a essas decisões.

## Decisões do proprietário (13/12/2026) — registradas como decisão humana

O proprietário delegou a decisão ("ignore minhas decisões, decida vc, eu deixo") e em seguida determinou: "registre como decisão minha". As cinco decisões abaixo são registradas como **decisões do proprietário**, na redação proposta pelo agente:

1. **Responsável por aprovar exceções:** o papel `approver` designado no pedido (nunca uma pessoa presumida). Em operação de um único proprietário, o proprietário pode ocupar `approver`, desde que `requester`, `reviewer` e `approver` sejam registros distintos e o revisor seja independente (`roles_not_independent`/`reviewer_not_independent` continuam valendo).
2. **Validade máxima:** manter `expiresAt` obrigatório (o código atual o exige). Validade curta por padrão (<= 30 dias) para exceções operacionais; validade maior exige justificativa registrada. "Sem validade" não é suportado hoje e só seria possível com mudança explícita de contrato.
3. **Quem pode revogar:** o proprietário (papel `owner`) e o `approver` que concedeu; revogação por incidente via `revokeByIncident` pelo operador do incidente. O mesmo agente que concedeu não revoga sozinho sem registro (evita auto-aprovação silenciosa).
4. **Escalonamento com `approver` indisponível:** opção A (padrão): esperar; sem `approver`, a exceção fica `requested` e a operação é negada por padrão. Opção B (apenas se houver substituto nomeado previamente, com os mesmos requisitos de independência). Opção C (escalar ao `owner` somente após prazo declarado, ex.: 24 h, registrando o motivo).
5. **Aceite da regra de negação padrão:** aceita a regra proposta (seção "Regra padrão"), que já é o comportamento do código (`authorizationProblem`, `check`/`consume`, `decideException`).

Estas decisões de política não equivalem a revisão independente da implementação nem a `PASS` contratual; B6 e C05/C10 permanecem não encerradas.

## Cobertura executável (12/12/2026)

- `e2e/a11y/tests/c16-conformance.test.cjs` executa S01–S09 sobre os módulos reais do gate e do ledger: **9/9** (o módulo `incident.cjs` não é importado; S04/S09 exercem a revogação por incidente via ledger e a cobertura de `incident.cjs` vem de `incident.test.cjs`).
- Isso comprova o comportamento técnico dos cenários, **não** aprova as decisões de política: as cinco decisões foram tomadas pelo proprietário em 13/12/2026 (seção "Decisões do proprietário"); a validação independente da implementação segue pendente (`VALIDATION_PENDING`).
