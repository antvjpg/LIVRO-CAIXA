# C.O.D.E. CDP

Infraestrutura CDP ativa do C.O.D.E. `C4` é o nome histórico da fase; a pasta de execução atual é `e2e/cdp/`.

## Estrutura ativa

```text
e2e/cdp/
├── adapters/
│   └── cdp-domain-adapter.cjs
├── core/
│   └── cdp-session-lifecycle.cjs
├── tests/
│   ├── cdp-session.spec.js
│   └── cdp-bridge.spec.js
└── original/          # cópia histórica congelada; não renomear nem editar
```

## Mapa de migração

| Caminho anterior | Caminho atual |
|---|---|
| `e2e/c4/playwright-cdp-domain-adapter.cjs` | `e2e/cdp/adapters/cdp-domain-adapter.cjs` |
| `e2e/c4/playwright-cdp-session-lifecycle.cjs` | `e2e/cdp/core/cdp-session-lifecycle.cjs` |
| `e2e/c4/cdp-session.spec.js` | `e2e/cdp/tests/cdp-session.spec.js` |
| `e2e/c4/playwright-cdp-bridge.spec.js` | `e2e/cdp/tests/cdp-bridge.spec.js` |

## Preservação histórica

`e2e/cdp/original/` é a cópia byte-idêntica documentada em `SOURCE-MANIFEST.md`. Seus caminhos internos, hashes e manifestos continuam mencionando `e2e/c4/original/` de propósito: são registro histórico congelado. O mesmo vale para referências antigas em `tmp-c13/`, `R2-relatorio.md` e documentos de proveniência da A11Y. Elas não devem ser reescritas.

O projeto Playwright continua chamado `c4-cdp` por compatibilidade com scripts existentes; o `testMatch` aponta para `e2e/cdp/`.
