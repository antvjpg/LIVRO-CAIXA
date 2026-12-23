# C.O.D.E. CDP

Infraestrutura CDP compartilhada do C.O.D.E. `C4` é o nome histórico da fase, mas a infraestrutura CDP não é a pasta do harness C4-R26. O harness específico permanece em `e2e/c4/r26/`.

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
│   ├── visual-comfort.cjs
│   ├── vision-deficiency.cjs
│   ├── motion-stability.cjs
│   └── qa-session.cjs
├── tools/
│   ├── app-check.mjs
│   ├── safe-margin-check.mjs
│   ├── tab-overlap-check.mjs
│   ├── visual-comfort-check.mjs
│   ├── vision-deficiency-check.mjs
│   └── motion-stability-check.mjs
├── tests/
│   ├── cdp-session.spec.js
│   ├── cdp-bridge.spec.js
│   ├── cdp-protocol.test.cjs
│   ├── visual-harness.test.cjs
│   ├── safe-margin.test.cjs
│   ├── tab-overlap.test.cjs
│   ├── visual-comfort.test.cjs
│   ├── vision-deficiency.test.cjs
│   ├── motion-stability.test.cjs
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

## Relação com C4-R26

A arquitetura possui duas responsabilidades distintas:

- `e2e/cdp/`: infraestrutura CDP compartilhada (cliente, ciclo de vida de sessão, adaptadores, ferramentas e testes de infraestrutura).
- `e2e/c4/r26/`: harness específico da revisão C4-R26, com `cores/`, `execucoes/`, `evidencias/` e sua API central `api.cjs`.
- `e2e/scripts/run-c4-r26.cjs`: runner da suíte R26; consome os caminhos do harness pela API central.

Os testes de contrato da API e dos núcleos ficam em `e2e/cdp/tests/r26-api.test.cjs` e `e2e/cdp/tests/core-contract.test.cjs`. Eles são testes unitários sem navegador e devem ser executados antes do runner de browser no job GitLab `c4-r26`.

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

## Conforto visual (tipografia, legibilidade e densidade)

```bash
node e2e/cdp/tools/visual-comfort-check.mjs --url http://127.0.0.1:8000
node e2e/cdp/tools/visual-comfort-check.mjs --url http://127.0.0.1:8000 --strict --width 390
```

- Percorre todas as abas e coleta amostras de texto (tamanho, line-height, largura, área) e caixas visíveis com fundo/borda.
- Calcula: fonte mínima, quantos textos abaixo de 10px/12px, proporções de line-height fora de 1,2–1,6, comprimento máximo de linha em `ch`, cobertura de texto, cobertura de conteúdo e espaço livre.
- Também mede componentes grandes demais: elementos mais largos que o viewport (overflow horizontal), os maiores blocos por altura e espaçamentos (padding, margem vertical e gap) acima de 40/40/32px, com o elemento de exemplo.
- Atribui o recuo dos títulos (h1–h4): cada um é comparado com `--safe-inline` e os que passam de 48px são apontados com seletor e texto.
- Sem `--strict` é somente medição (exit 0); com `--strict` retorna exit 1 quando alguma aba fica em `ATENCAO`.
- Artefato em `e2e/.artifacts/visual-comfort/visual-comfort.json`.
- Regras puras em `core/visual-comfort.cjs`, testadas com `node --test e2e/cdp/tests/visual-comfort.test.cjs`.

## Deficiência visual de cor

```bash
node e2e/cdp/tools/vision-deficiency-check.mjs --url http://127.0.0.1:8000
node e2e/cdp/tools/vision-deficiency-check.mjs --url http://127.0.0.1:8000 --strict --no-shots
```

- Coleta pares de cor reais (texto sobre fundo efetivo, por aba) e pares semânticos de tokens (`success`, `danger`, `warning`, `accent`, `ink`).
- Simula protanopia, deuteranopia, tritanopia e acromatopsia; aponta pares que passam no contraste normal mas caem abaixo do limite (4,5:1 texto, 3:1 UI) na simulação.
- Captura screenshots com `Emulation.setEmulatedVisionDeficiency` (`none`, 4 tipos e `blurredVision`) como evidência para revisão humana — o script não afirma nada sobre as imagens.
- Sem `--strict` é somente medição (exit 0). Artefatos em `e2e/.artifacts/vision-deficiency/`.
- Regras puras em `core/vision-deficiency.cjs`, testadas com `node --test e2e/cdp/tests/vision-deficiency.test.cjs`.

## Estabilidade visual e fadiga por movimento

```bash
node e2e/cdp/tools/motion-stability-check.mjs --url http://127.0.0.1:8000
node e2e/cdp/tools/motion-stability-check.mjs --url http://127.0.0.1:8000 --strict
```

- Coleta deslocamentos de layout por aba (`PerformanceObserver` de `layout-shift`) e calcula o **CLS por janela de sessão** (janelas de até 5s, gaps de até 1s).
- Conta animações em execução e, com `Emulation.setEmulatedMedia({ features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })`, verifica se animações relevantes (`> 200ms`, repetidas ou infinitas) continuam rodando.
- Classifica cada aba em `PASS`/`ATENCAO` (CLS > 0,1 atenção; > 0,25 instável) e grava `e2e/.artifacts/motion-stability/motion-stability.json`.
- Regras puras em `core/motion-stability.cjs`, testadas com `node --test e2e/cdp/tests/motion-stability.test.cjs`.

## Varredura de interações (PERF)

```bash
node e2e/cdp/tools/interaction-sweep-cdp.mjs --url http://127.0.0.1:8000 --dry-run
node e2e/cdp/tools/interaction-sweep-cdp.mjs --url http://127.0.0.1:8000 --budget-min 30
```

- Descobre os elementos interativos de todas as abas, classifica risco (negar ações destrutivas, campos de arquivo/senha, links externos) e aciona cada alvo com eventos reais do domínio Input.
- Mede por alvo: duração do evento (Event Timing), tempo somado das funções `render*`, long tasks e layout shift.
- Somente relatório (sem gate): artefato `e2e/.artifacts/interaction-sweep/interaction-sweep-cdp.json` com p50/p95 e top ofensores.
- Regras puras em `e2e/a11y/perf/core/interaction-plan.cjs`, consumidas por `e2e/api.cjs` (`code.a11y.perf.core.interactionPlan`).
- `--dry-run` lista os alvos; `--max-targets`, `--budget-min`, `--tabs` e `--only` limitam a execução.

## Preservação histórica

`e2e/cdp/original/` é a cópia byte-idêntica documentada em `SOURCE-MANIFEST.md`. Seus caminhos internos, hashes e manifestos continuam mencionando `e2e/c4/original/` de propósito: são registro histórico congelado. O mesmo vale para referências antigas em `tmp-c13/`, `R2-relatorio.md` e documentos de proveniência da A11Y. Elas não devem ser reescritas.

O projeto Playwright continua chamado `c4-cdp` por compatibilidade com scripts existentes; o `testMatch` aponta para `e2e/cdp/`.
