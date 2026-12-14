# C16 — Contrato de integração do ledger de autorização

> Documento de 11/12/2026. Define o contrato para futuros consumidores. **Não** cria consumidor, não declara integração de produto e não concede `PASS` contratual. Estado auxiliar: `PRODUCT_FLOW_PENDING`.

## 1. Interface pública

`createAuthorizationLedger()` retorna:

| Operação | Entrada | Efeito |
|---|---|---|
| `issue` | id, capability, purpose, classification, destination, policyVersion, artifactDigest, expiresAt, `at`, opcionais de versão/incidente | Cria entrada `active`; recusa duplicata ou expiração no passado |
| `get` | id | Leitura imutável da entrada |
| `check` | id, `at`, artifactDigest opcional | Somente leitura: `ok` ou motivo de negação |
| `consume` | id, `at`, artifactDigest | Marca uso único de forma atômica ou lança |
| `revoke` | id, `at`, reason | Revogação com motivo |
| `revokeByIncident` | incidentRef, `at`, reason | Revoga todas as ativas do incidente |
| `authorizePublication` | authorizationId, gateInput, `at` | Consulta estado, confere contexto, avalia o gate e consome só se aprovado |

## 2. Estados e transições

- `active` → `consumed` (uso único), `revoked` (voluntária/incidente) ou `expired` (derivado no momento da consulta).
- Terminais: `consumed` e `revoked` não voltam a `active`.
- `expired` é calculado por `at`, nunca por relógio implícito no ledger.
- Consumo repetido retorna `authorization_replayed`; revogada, `authorization_revoked`; expirada, `authorization_expired`.

## 3. Obrigações do consumidor

1. Chamar `authorizePublication` com o contexto exato do gate (capability, finalidade, classe, destino, política, digest).
2. Não armazenar nem reutilizar a aprovação após consumo; nova operação exige nova autorização.
3. Tratar qualquer negação como negação: nunca converter em sucesso.
4. Não tratar status de limpeza como aprovação contratual.
5. Registrar o motivo da negação e a entrada consultada.
6. Em incidente, revogar por `incidentRef` antes de nova tentativa.
7. Não criar exceções fora do fluxo `incident.cjs`.

## 4. Testes de conformidade esperados de um consumidor

- Consumo único: duas tentativas → uma aprovada, outra `authorization_replayed`.
- Contexto divergente → negado sem consumir.
- Expirada → negada.
- Revogada → negada.
- Incidente → revogação e negação.
- Gate negado → entrada permanece `active`.
- Falha de limpeza → não vira aprovação.

Referência já implementada: `e2e/a11y/tests/authorization-ledger.test.cjs` executa 11 testes em 14/12/2026: 9 dedicados a C16 (ciclo de autorização, replay, uso concorrente, revogação/incidente, expiração revalidada, digest, integração com o gate, contexto do gate, revogação por incidente), 1 de C14 (exceção aprovada não concede nada no ledger) e 1 de F07 (autoridade do ator na revogação). A contagem anterior "10 casos" era do estado anterior à inclusão do teste de autoridade de revogação. Um consumidor futuro deve rodar o equivalente no seu fluxo real.

## 5. Limites

Nenhum consumidor de produção existe no repositório. Criar um consumidor fictício é proibido. A integração só pode ser declarada quando uma funcionalidade real do produto usar o ledger, com teste ponta a ponta.
