# C.O.D.E. CDP

Infraestrutura CDP ativa do C.O.D.E. `C4` é o nome histórico da fase; a pasta de execução atual é `e2e/cdp/`.

## Estrutura ativa

```text
e2e/cdp/
├── adapters/
│   └── cdp-domain-adapter.cjs
├── core/
│   ├── cdp-session-lifecycle.cjs
│   ├── cdp-protocol.cjs
│   └── cdp-client.mjs
├── tests/
│   ├── cdp-session.spec.js
│   ├── cdp-bridge.spec.js
│   └── cdp-protocol.test.cjs
└── original/          # cópia histórica congelada; não renomear nem editar
```

## Mapa de migração

| Caminho anterior | Caminho atual |
|---|---|
| `e2e/c4/playwright-cdp-domain-adapter.cjs` | `e2e/cdp/adapters/cdp-domain-adapter.cjs` |
| `e2e/c4/playwright-cdp-session-lifecycle.cjs` | `e2e/cdp/core/cdp-session-lifecycle.cjs` |
| `e2e/c4/cdp-session.spec.js` | `e2e/cdp/tests/cdp-session.spec.js` |
| `e2e/c4/playwright-cdp-bridge.spec.js` | `e2e/cdp/tests/cdp-bridge.spec.js` |

## Protocolo compartilhado

`core/cdp-protocol.cjs` opera sobre qualquer sessão CDP de baixo nível com `send(method, params)` e `on/off(event, listener)`:

- `CDPSession` do Playwright;
- cliente do `chrome-remote-interface` usado pelos scripts visuais.

API: `validateSession`, `evaluate`, `captureScreenshot` e `startScreencast`. O screencast envia `Page.screencastFrameAck` a cada quadro (sem o ack o navegador para de emitir), faz ack mesmo se o handler falhar, contabiliza falhas e tem `stop()` idempotente. O módulo não grava quadros em disco nem codifica vídeo: o consumidor decide (o ffmpeg do sistema pode codificar os JPEGs em webm/mp4/gif).

`core/cdp-client.mjs` é o cliente standalone dos scripts visuais:

- porta CDP: `--port <n>` > `CDP_PORT` > `9222`;
- app servido: `--url <base>` > `APP_URL` > `http://127.0.0.1:8000`;
- expõe `connectCdp`, `evalJs`, `screenshotTo` e `startScreencast`.

Teste do núcleo (sessão fake, sem navegador):

```bash
node --test e2e/cdp/tests/cdp-protocol.test.cjs
```

## Preservação histórica

`e2e/cdp/original/` é a cópia byte-idêntica documentada em `SOURCE-MANIFEST.md`. Seus caminhos internos, hashes e manifestos continuam mencionando `e2e/c4/original/` de propósito: são registro histórico congelado. O mesmo vale para referências antigas em `tmp-c13/`, `R2-relatorio.md` e documentos de proveniência da A11Y. Elas não devem ser reescritas.

O projeto Playwright continua chamado `c4-cdp` por compatibilidade com scripts existentes; o `testMatch` aponta para `e2e/cdp/`.
