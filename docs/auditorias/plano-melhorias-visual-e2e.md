# Plano de melhorias — scripts visuais de `e2e/`

Status: proposta — nenhum código alterado.
Data: 2026-12-08.
> **Recorte histórico (atualizado em 27/12/2026):** plano datado; itens marcados “Implementado” refletem execução registrada na época. O adapter A11Y citado como “consumidor futuro bloqueado” passou a existir no código (`e2e/a11y/adapters/axe-adapter.cjs`); validar estado/runtime atual antes de reutilizar este plano.
Base: inspeção de `e2e/livro-caixa/visual/` registrada em
`docs/auditorias/extracao-helpers-visual-a11y.md` e
`docs/auditorias/reaproveitamento-visual-a11y.md`.
Escolha: lado **visual**, por ser onde há evidência verificada no código da época;
o adapter A11Y era consumidor futuro no momento do plano.

## 0. Status de execução

| Item | Status | Evidência prática |
|---|---|---|
| V-P0-01 | Implementado (2026-12-08) | `audit-modais.cjs`: `ROOT` descoberto por marcadores (`index.html` + `js/`) com `--root` explícito; execução real serviu `index.html` (200). |
| V-P0-04 | Implementado (2026-12-08) | Servidor usa `path.relative(ROOT, file)`; vetores `%2e%2e%2f` retornam 403. |
| V-P0-03 | Implementado (2026-12-08) | `withPlatform()` restaura `process.platform`; probe ao final da execução: `android`. |
| V-P0-05 | Implementado (2026-12-08) | URI malformada (`/%E0%A4%A`) retorna 400 sem derrubar o servidor. |
| V-P0-06 | Implementado (2026-12-08) | `limpar()` roda em sucesso e falha; execução forçada a falhar saiu com exit 1 e sem processo chromium órfão. |
| V-P0-02 | Implementado (2026-12-08) | `cdp-session` consolidado em `e2e/cdp/core/cdp-protocol.cjs` + `cdp-client.mjs`; porta `--port`/`CDP_PORT` e URL `--url`/`APP_URL`; 6 scripts visuais migrados; execução real de `audit-categorias.mjs` com Chromium headless: 6 capturas, exit 0. |
| V-P0-07 | Pendente | — |
| V-P1-01..06 | Pendente | — |
| V-P1-07 | Implementado (2026-12-08) | `artifactDir()` em `e2e/cdp/core/cdp-client.mjs` (`--out` > `ARTIFACTS_DIR` > `<cwd>/e2e/.artifacts`). |
| V-P2-01..06 | Pendente | — |
| V-P2-07 | Implementado (2026-12-08) | Núcleo `startScreencast`/`recordScreencast` em `e2e/cdp/core/cdp-protocol.cjs`; gravação real no Termux: 20 quadros, 0 falhas de ack, 8 JPEGs 390x400; 21 testes no total. Codificação ffmpeg fica no consumidor. |

## 1. Princípios

- Nada de promoção de medições visuais a asserções A11Y.
- Nenhuma alteração no app (`js/`, `index.html`, `style/`).
- Sem novas dependências.
- Nenhum estado não-PASS convertido em `PASS` nos relatórios.
- Cada item tem evidência, mudança proposta, risco e validação.

## 2. P0 — correção e segurança

### V-P0-01 — Raiz do projeto derivada da localização do script
- Evidência: `audit-modais.cjs` (`ROOT` derivado de `__dirname`; era
  `__dirname/../..` e a reorganização o mudou para `__dirname/../../..`,
  mostrando que o valor dependia da profundidade do script) e `OUT_DIR`
  resolvido a partir dele.
- Mudança: `rootDir` explícito (argumento obrigatório ou descoberta por
  `package.json` subindo a árvore); remover resolução relativa ao script.
- Risco: baixo (script de QA). Validação: `GET /index.html` 200 e saída no
  diretório esperado.

### V-P0-02 — Porta CDP fixa e servidor externo obrigatório
- Evidência: seis scripts `.mjs` usam `CDP({ port: 9222 })` e exigem servidor em
  `:8000` (ex.: `audit-categorias.mjs:3,18`; `:8000` em `:12`).
- Mudança: `CDP_PORT`/argumento; servidor embutido com porta efêmera (helper de
  `static-server`), `serverUrl` opcional.
- Risco: médio (colisão de porta em CI). Validação: execução sem Chromium
  externo configurado deve falhar com mensagem clara; com porta ocupada, erro
  explícito.

### V-P0-03 — Override global de `process.platform`
- Evidência: `audit-modais.cjs:28-29` altera `process.platform` sem restaurar.
- Mudança: encapsular em `withPlatform()` com restauração em `finally`.
- Risco: baixo. Validação: teste provando restauração mesmo com exceção.

### V-P0-04 — Checagem de path traversal por prefixo de string
- Evidência: `audit-modais.cjs:71` (`if (!file.startsWith(ROOT))`). Um caminho
  irmão como `/repo-x/...` passa quando `ROOT=/repo`.
- Mudança: comparar com `path.relative(ROOT, file)` (rejeitar `..` e absoluto)
  ou `file === ROOT || file.startsWith(ROOT + path.sep)`.
- Risco: baixo. Validação: testes `../`, absoluto, irmão com mesmo prefixo → 403;
  arquivo dentro da raiz → 200.

### V-P0-05 — `decodeURIComponent` sem tratamento
- Evidência: `audit-modais.cjs:67`. `%` malformado lança `URIError` dentro do
  handler HTTP.
- Mudança: try/catch → 400.
- Risco: baixo. Validação: requisição `/%E0%A4%A` retorna 400 sem derrubar o
  servidor.

### V-P0-06 — Limpeza de recursos em falha
- Evidência: `audit-modais.cjs:293-493`; em erro o `.catch` faz `process.exit(1)`
  sem `browser.close()` nem `server.close()`.
- Mudança: `try/finally` (ou `AbortSignal`) fechando navegador e servidor.
- Risco: baixo. Validação: simular exceção e confirmar que portas/processos são
  liberados.

### V-P0-07 — Evidência bruta não sanitizada
- Evidência: `audit-modais.cjs:318-326` (mensagens de console e diálogos),
  screenshots em `saida/modais/`. Em estado autenticado podem conter valores
  financeiros e dados pessoais.
- Mudança: aplicar `e2e/helpers/sanitize.cjs` às mensagens; nunca publicar
  screenshots não revisados; `saida/` permanece fora do versionamento.
- Risco: médio (perda de detalhe útil). Validação: canários (`cpf`, `email`,
  `token`) ausentes na saída.

## 3. P1 — qualidade e duplicação

### V-P1-01 — Catálogo de painéis divergente do DOM
- Evidência: `PANELS` fixo em `audit-modais.cjs:96-103`.
- Mudança: derivar do DOM (`#panel*` abertos por `data-panel`/classe `.panel`) e
  comparar com o catálogo; relatar novos/removidos.
- Validação: painel adicionado ao `index.html` aparece no relatório sem edição do
  script.

### V-P1-02 — Fallback por classe sem destaque no resumo
- Evidência: `audit-modais.cjs:158-166` marca `via: 'classe-forcada'`.
- Mudança: contador explícito no resumo e no JSON (`forcados: n`) e proibição de
  o A11Y consumir resultados forçados.
- Validação: relatório mostra a contagem.

### V-P1-03 — Esperas fixas em vez de condição
- Evidência: `waitForTimeout(600)`, `sleep(3000)`, `sleep(1000)` etc.
- Mudança: `waitForAppReady` compartilhado e esperas por condição; manter timeout
  como limite superior.
- Validação: mesma saída com execução mais rápida e estável.

### V-P1-04 — Seis cópias do mesmo bootstrap CDP
- Evidência: `audit-categorias.mjs`, `audit-donut.mjs`,
  `audit-total.mjs`, `expand-final.mjs`,
  `verify-expand.mjs`, `verify-total.mjs`.
- Mudança: `cdp-session` + `evalJs` + `screenshot`; cada script mantém apenas
  seus passos.
- Validação: um script migrado produz as mesmas capturas.

### V-P1-05 — Saída não determinística
- Evidência: `geradoEm` em `audit-modais.cjs:454` e uso de `Date` nos `.mjs`.
- Mudança: separar metadados voláteis do conteúdo estável; opção `--no-timestamp`
  para comparação.
- Validação: duas execuções geram JSON idêntico exceto metadados.

### V-P1-06 — Exit code sempre 0
- Evidência: `audit-modais.cjs:486-488`.
- Mudança: `--fail-on-findings` (opt-in) e resumo de contagens; padrão atual
  preservado para não quebrar usos existentes.
- Validação: com achado e flag → exit 1; sem flag → exit 0.

### V-P1-07 — Caminhos de saída dependentes do script
- Evidência: `audit-categorias.mjs:11` (`__dirname/../.artifacts`).
- Mudança: `--out` obrigatório com default na raiz do repositório via `rootDir`.
- Validação: saída sempre em `e2e/.artifacts` (ou escolhido), independente da
  localização do script.

## 4. P2 — evolução

- V-P2-01: matriz de viewports e tema claro/escuro parametrizada.
- V-P2-02: separar estado vazio, autenticado e tema como dimensões do relatório.
- V-P2-03: versão de schema nos JSONs (`schemaVersion`) e campos estáveis.
- V-P2-04: `README` do diretório visual com comandos, interpretação e limitações.
- V-P2-05: testes `node:test` dos helpers extraídos (previstos no plano de
  extração).
- V-P2-06: documentar a fronteira com o adapter A11Y (o que pode e o que não pode
  ser consumido).
- V-P2-07: screencast opcional via CDP.
  - Evidência: hoje só há screenshots pontuais (`Page.captureScreenshot`,
    `audit-categorias.mjs:150-156`).
  - Mudança: núcleo em `e2e/cdp/core/cdp-protocol.cjs`
    (`startScreencast(session, { onFrame, ... })`) usando
    `Page.startScreencast({ format: 'jpeg', quality, maxWidth, maxHeight,
    everyNthFrame })`, respondendo `Page.screencastFrameAck({ sessionId })` a
    cada `Page.screencastFrame` (sem o ack o stream para), com `stop()`
    idempotente. A codificação (`encodeRecording({ outDir, format })` com o
    ffmpeg do sistema em `/data/data/com.termux/files/usr/bin/ffmpeg`,
    webm/mp4/gif) fica no consumidor, não no núcleo.
  - Regras: limpar os frames antes de cada execução; nunca gravar estado
    autenticado sem máscara (vídeo não passa pela sanitização de texto);
    degradar para "somente frames" quando ffmpeg não existir no ambiente.
  - Risco: custo de disco e tempo; frames inúteis em fluxos lentos de rede.
  - Validação: testes `node:test` com cliente CDP fake (acumulador, ack
    obrigatório, stop idempotente) e uma gravação curta real no Termux
    (estado vazio).

## 5. O que este plano não faz

- Não instala axe-core nem altera dependências.
- Não autentica de verdade nem usa a conta QA.
- Não altera o app.
- Não promove asserções visuais a A11Y.
- Não mexe na reorganização de `e2e/` em andamento.

## 6. Ordem sugerida

1. V-P0-01 e V-P0-04 (raiz e traversal) — pré-requisito para confiar na extração.
2. V-P0-03, V-P0-05, V-P0-06 (isolamento de efeitos e limpeza).
3. V-P0-02 (porta/servidor) junto da extração de `cdp-session`.
4. V-P0-07 (sanitização) antes de publicar qualquer evidência nova.
5. V-P1-01..07 após os helpers existirem.
6. V-P2 conforme demanda.

## 7. Critério de aceite

- Os scripts visuais rodam no Termux com Chromium do sistema e no CI sem porta
  fixa.
- Relatórios reproduzíveis, sanitizados e com estados `bloqueado/ausente`
  preservados.
- Nenhum item deste plano altera o A11Y; a extração continua pura e testada.
