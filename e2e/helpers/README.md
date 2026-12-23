# Helpers E2E

Cada helper tem **uma responsabilidade**. Arquivos `*.cjs` na raiz de `e2e/helpers/` podem ser:

- **helper** de verdade (função pequena, sem estado de domínio);
- **serviço** (orquestra fluxo, ex.: `qa-account`, `global-setup/teardown`);
- **fachada** de compatibilidade que recompõe módulos menores (mantém a API antiga).

Consumidores importam por `e2e/helpers/api.cjs` (`code.helpers.<namespace>`).

## Organização atual

| Domínio | Fachada | Módulos coesos |
|---|---|---|
| Identidade/run | `identity.cjs` | `scrub.cjs`, `qa-mask.cjs`, `qa-summary.cjs`, `cleanup-plan.cjs` |
| Retenção | `retention.cjs` | `retention-policy.cjs`, `retention-executor.cjs`, `retention-daily.cjs` |
| Retenção assíncrona | `retention-async.cjs` | `retention-lock.cjs` |
| Firestore QA | `firestore-rest.cjs` | `firestore-client.cjs`, `firestore-auth.cjs`, `firestore-qa-reset.cjs` |
| Página-objeto do app | `app.cjs` | `app-dialogs.cjs`, `app-navigation.cjs`, `app-read.cjs`, `app-actions.cjs` |

## Regras

1. Não editar um núcleo histórico de evidência; fachadas existem para evoluir a implementação sem quebrar consumidores.
2. Ao dividir um helper, preserve a API pública da fachada e valide com `node --test e2e/helpers/*.test.cjs`.
3. Evitar “utils” genérico: se uma função serve a vários domínios sem dono claro, provavelmente o limite está errado.
