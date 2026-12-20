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
│   ├── cdp-client.mjs
│   ├── browser-launch.cjs
│   ├── static-server.cjs
│   ├── repo-root.cjs
│   ├── app-readiness.cjs
│   ├── panel-catalog.cjs
│   ├── panel-opener.cjs
│   ├── visual-measure.cjs
│   ├── safe-margin.cjs
│   ├── tab-overlap.cjs
│   └── qa-session.cjs
├── tools/
│   ├── app-check.mjs
│   ├── safe-margin-check.mjs
│   └── tab-overlap-check.mjs
├── tests/
│   ├── cdp-session.spec.js
│   ├── cdp-bridge.spec.js
│   ├── cdp-protocol.test.cjs
│   ├── visual-harness.test.cjs
│   ├── safe-margin.test.cjs
│   ├── tab-overlap.test.cjs
│   └── qa-session.test.cjs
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

API: `validateSession`, `evaluate`, `captureScreenshot`, `startScreencast`, `waitForEvent`, `collectEvents`, `navigateAndWait`, `setViewport`, `captureSnapshot` e `recordScreencast`. O screencast envia `Page.screencastFrameAck` a cada quadro (sem o ack o navegador para de emitir), faz ack mesmo se o handler falhar, contabiliza falhas e tem `stop()` idempotente. `recordScreencast` grava JPEGs numerados em disco (`maxFrames`, `maxDurationMs`) e devolve estatísticas + arquivos; a codificação de vídeo continua no consumidor (o ffmpeg do sistema pode gerar webm/mp4/gif).

O adaptador Playwright (`adapters/cdp-domain-adapter.cjs`) encaminha os domínios DOM, CSS, Runtime, Page, Emulation, Accessibility e Log.

`core/cdp-client.mjs` é o cliente standalone dos scripts visuais:

- porta CDP: `--port <n>` > `CDP_PORT` > `9222`;
- app servido: `--url <base>` > `APP_URL` > `http://127.0.0.1:8000`;
- artefatos: `--out <base>` > `ARTIFACTS_DIR` > `<cwd>/e2e/.artifacts`;
- expõe `connectCdp`, `withCdp`, `evalJs`, `screenshotTo`, `startScreencast`, `recordScreencast`, `waitForEvent`, `collectEvents`, `navigateAndWait`, `setViewport`, `captureSnapshot` e `artifactDir`.

Teste do núcleo (sessão fake, sem navegador):

```bash
node --test e2e/cdp/tests/cdp-protocol.test.cjs
```

## Validação do app inteiro (Termux)

`tools/app-check.mjs` abre o LIVRO-CAIXA no Chromium real **sem abortar recursos externos** e, por padrão, autentica com a conta QA pela interface real:

```bash
node e2e/cdp/tools/app-check.mjs              # login QA pela UI + cleanup
node e2e/cdp/tools/app-check.mjs --sem-login  # somente carregamento anônimo
node e2e/cdp/tools/app-check.mjs --manter     # não limpa a conta ao final
```

- Sem `CODE_TEST_EMAIL`/`CODE_TEST_PASSWORD` (ou `e2e/.env.local`), gera identidade efêmera `code-qa-termux-*@livrocaixa.test`; a senha vive apenas em memória.
- Cleanup: reset do Firestore em `livrocaixa/{uid}` e exclusão da conta Auth **somente** se criada nesta execução.
- Relatório sanitizado em `e2e/.artifacts/app-check/app-check.json` (sem senha, token ou e-mail completo).
- Usa Playwright apenas para lançar o Chromium no Termux (`core/browser-launch.cjs`) e a `CDPSession` do Playwright; não abre porta 9222.

## Regras de layout (margem segura e sobreposição de abas)

Dois verificadores standalone usam o Chromium já aberto com CDP (porta `9222` por padrão) e o app servido (`npm run code:serve`):

```bash
node e2e/cdp/tools/safe-margin-check.mjs --url http://127.0.0.1:8000
node e2e/cdp/tools/tab-overlap-check.mjs --url http://127.0.0.1:8000
```

- `safe-margin-check.mjs` percorre todas as abas (e a carteira de investimentos) e exige que o conteúdo visível respeite `--safe-inline` (14px) nas bordas esquerda e direita. Falha com exit 1 e lista os elementos infratores.
- `tab-overlap-check.mjs` exige exatamente uma `.tab-content` visível por aba, que seja a ativa, e nenhuma sobreposição entre páginas visíveis. Detecta páginas "repetidas" fora da aba correspondente. Também abre as subpáginas do Menu (Conta, Preferências, Segurança, Conciliação, Análise, Lab e Log) e reprova elementos com `[hidden]` que continuam visíveis.
- Ambos gravam JSON em `e2e/.artifacts/<nome>/` e aceitam `--port`, `--url` e `--out`.
- Regras puras em `core/safe-margin.cjs` e `core/tab-overlap.cjs`, testadas com `node --test e2e/cdp/tests/safe-margin.test.cjs e2e/cdp/tests/tab-overlap.test.cjs`.

## Preservação histórica

`e2e/cdp/original/` é a cópia byte-idêntica documentada em `SOURCE-MANIFEST.md`. Seus caminhos internos, hashes e manifestos continuam mencionando `e2e/c4/original/` de propósito: são registro histórico congelado. O mesmo vale para referências antigas em `tmp-c13/`, `R2-relatorio.md` e documentos de proveniência da A11Y. Elas não devem ser reescritas.

O projeto Playwright continua chamado `c4-cdp` por compatibilidade com scripts existentes; o `testMatch` aponta para `e2e/cdp/`.
