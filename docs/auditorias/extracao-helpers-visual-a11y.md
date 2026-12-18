> **Recorte histórico:** este documento registra o estado na data original. Afirmações de que o adapter A11Y não existia foram superadas pelo runtime real em `e2e/a11y/adapters/axe-adapter.cjs`; o estado vigente está em `e2e/a11y/docs/b7/` e no registro da B6 no Notion. Conteúdo original preservado.

# Extração dos helpers de infraestrutura visual para o A11Y

Status: F1/F2 executadas em 2026-12-08; F3 (adapter A11Y) pendente.
Data: 2026-12-08.

## Status de execução

| Etapa | Estado | Evidência |
|---|---|---|
| chromium/launch | Feito | `e2e/cdp/core/browser-launch.cjs` |
| static-server | Feito | `e2e/cdp/core/static-server.cjs` |
| repo-root | Feito | `e2e/cdp/core/repo-root.cjs` (descoberta por marcadores) |
| cdp-session | Feito | `e2e/cdp/core/cdp-protocol.cjs` + `cdp-client.mjs` |
| readiness | Feito | `e2e/cdp/core/app-readiness.cjs` (condição única; executores CDP e Playwright) |
| panel-catalog | Feito | `e2e/cdp/core/panel-catalog.cjs` (27 painéis + abridores) |
| panel-opener | Feito | `e2e/cdp/core/panel-opener.cjs` |
| visual-measure | Feito | `e2e/cdp/core/visual-measure.cjs` |
| visual-report | Não extraído | São poucas linhas de `fs` sem segundo consumidor; criar módulo sem reúso contraria a diretriz do projeto. |
| Migração dos scripts | Feita | `audit-modais.cjs` consome todos os módulos; `app-check.mjs` consome readiness; scripts `visual/c3/*.mjs` usam conexão e URL compartilhadas (`connectCdp`/`appBaseUrl`), validado por execução real de `verificar-paletas.mjs`. |
| Adapter A11Y | Pendente | `e2e/a11y/adapters/` só tem `fake-adapter.cjs`. |
| Testes dos helpers | Feito | `e2e/cdp/tests/visual-harness.test.cjs` (6/6) e `cdp-protocol.test.cjs` (21/21). |
| Validação | Feita | Execução real do `audit-modais` no Termux: mesmos 6 achados + `panelPocketReconcile`. |
Documento irmão: `docs/auditorias/reaproveitamento-visual-a11y.md`.

## 1. Objetivo

Extrair a infraestrutura compartilhável dos scripts de `e2e/livro-caixa/visual/`
para `e2e/helpers/`, sem mudar o comportamento dos scripts visuais e sem
transformar medições visuais em asserções A11Y. O adapter A11Y
(`e2e/a11y/adapters/`) é consumidor futuro, não parte desta extração.

## 2. Estado atual verificado

- HEAD: `782fa1ad` fix(e2e): avoid duplicate dialog handler in investment reconciliation.
- Há uma reorganização de `e2e/` em andamento, não commitada (renames para
  `e2e/cdp/` e `e2e/livro-caixa/`). A extração não deve ser misturada com ela.
- `e2e/livro-caixa/visual/` contém 7 scripts, `saida/` e `c3/`.
- Dois estilos de execução convivem:
  - Playwright embutido: `audit-modais.cjs`.
  - CDP direto via `chrome-remote-interface`, porta fixa 9222 e servidor externo
    em `:8000`: `audit-categorias.mjs`, `audit-donut.mjs`,
    `audit-total.mjs`, `expand-final.mjs`,
    `verify-expand.mjs`, `verify-total.mjs`.
- Dependências já presentes em `package.json:30-31`: `@playwright/test ^1.63.0` e
  `chrome-remote-interface ^0.34.0`. Nenhuma dependência nova é necessária.
- `e2e/package.json` declara `commonjs`; os helpers existentes são `.cjs`; seis
  dos scripts visuais são `.mjs`.

## 3. Achado da inspeção (regressão da reorganização)

`audit-modais.cjs:37` faz `ROOT = path.resolve(__dirname, '..', '..')`. Quando o
script vivia em `e2e/visual/`, isso era a raiz do repositório. Após a mudança
para `e2e/livro-caixa/visual/`, resolve para `e2e/`:

- o servidor serviria `e2e/index.html` (inexistente) → 404;
- `OUT_DIR` padrão (`audit-modais.cjs:91`) viraria
  `e2e/e2e/livro-caixa/visual/saida`.

A extração deve tornar a raiz explícita (`rootDir` obrigatório), eliminando a
dependência da localização física do script.

## 4. Inventário do que extrair

| Helper alvo | Fonte | Responsabilidade |
|---|---|---|
| `e2e/helpers/chromium.cjs` | `audit-modais.cjs:24-35, 305-307` | Resolver executável (`PW_CHROMIUM_EXECUTABLE` → default Android) e opções de launch; isolar o override de `process.platform`. |
| `e2e/helpers/static-server.cjs` | `audit-modais.cjs:44-89` | Servidor HTTP somente leitura, porta efêmera (`listen(0)`), MIME, bloqueio de path traversal (403). |
| `e2e/helpers/app-readiness.cjs` | `audit-modais.cjs:328-341` | Espera de DOM/prontidão com timeout e fallback registrado. |
| `e2e/helpers/panel-catalog.cjs` | `audit-modais.cjs:95-124` | Lista `PANELS` + mapa `ABRIDORES` reais. |
| `e2e/helpers/panel-opener.cjs` | `audit-modais.cjs:126-167` | Abrir painel pela função real; fallback por classe marcado como forçado. |
| `e2e/helpers/visual-measure.cjs` | `audit-modais.cjs:169-291` | Medições objetivas (exposto, overflow, fora da tela, sem altura, texto pequeno, rolantes, controles). |
| `e2e/helpers/visual-report.cjs` | `audit-modais.cjs:453-484` | Relatório JSON + Markdown. |
| `e2e/helpers/cdp-session.mjs` | `audit-categorias.mjs:14-18, 140-156` | Sessão CDP com porta configurável; `evalJS` e screenshot. |

Observação: o servidor estático emparelha com o CDP. Os scripts CDP hoje exigem
servidor externo em `:8000`; o helper deve aceitar `{ serverUrl }` ou subir o
servidor embutido.

## 5. Contrato mínimo dos helpers (assinaturas)

```js
// chromium.cjs
resolveChromiumExecutable({ env, platform, exists } = {}) // string|null
launchOptions(executable) // {}
withPlatform(platform, fn) // executa fn e restaura process.platform

// static-server.cjs
startStaticServer({ rootDir }) // Promise<{ url, close }>

// app-readiness.cjs
waitForAppReady(page, { timeoutMs = 45000 } = {}) // Promise<{ ready, warnings }>

// panel-opener.cjs
openPanel(page, panelId, { catalog } = {}) // Promise<{ exists, via, blocked, reason }>

// visual-measure.cjs
measurePanel(page, panelId) // Promise<objeto|null>

// cdp-session.mjs
connectCdp({ port = Number(process.env.CDP_PORT) || 9222 } = {}) // Promise<client>
evalJs(runtime, expression) // Promise<valor | 'ERR: ...'>
captureScreenshot(page, file)
```

## 6. Regras

1. Extração pura: mesma saída dos scripts, exceto timestamps.
2. `rootDir` explícito; nenhum helper deriva a raiz do `__dirname` do consumidor.
3. Nada de autenticação real; overlay escondido somente no navegador de teste e
   declarado no relatório (`modo: estrutura-sem-autenticacao`).
4. Evidência sanitizada (usar `e2e/helpers/sanitize.cjs` quando houver dados do
   app); `saida/` é histórico, não fixture.
5. Não promover métricas visuais a asserções A11Y (ver documento irmão).
6. Nenhum estado não-PASS vira `PASS` nos relatórios.
7. Sem novas dependências; axe-core fica fora desta fase.
8. Helpers `.cjs` testáveis por `node:test`; scripts `.mjs` consomem via
   `createRequire` (decidir caso a caso).
9. Não editar `saida/`, `c3/` nem artefatos históricos.

## 7. Fases

- **F0 — Pré-condições:** reorganização commitada/estabilizada pelo usuário;
  suíte atual verde (A11Y 160/160; oráculos 149/149; segurança 84/94, com 10
  falhas de ambiente por Playwright/Android).
- **F1 — Helpers puros + testes:** criar os módulos da tabela sem tocar nos
  scripts visuais.
- **F2 — Migração script a script:** `audit-modais.cjs` primeiro (Playwright),
  depois os seis CDP; comparar a saída antes/depois em diretório temporário e
  descartá-la.
- **F3 — Adapter A11Y:** fora desta extração.
- **F4 — Validação:** `node --test` dos helpers; executar um script visual no
  Termux com o Chromium do sistema, documentando que os dados são do estado
  vazio; nenhuma alteração em `js/`.

## 8. Testes previstos (node:test)

- `static-server`: porta efêmera, 200/MIME, 404, 403 para `../` e caminho
  absoluto, `close` idempotente.
- `chromium`: env definido, default Android quando existe, `null` fora do
  Android, `withPlatform` restaura mesmo com exceção.
- `readiness`/`opener`/`measure`: página fake (objetos com `evaluate`) cobrindo
  painel aberto por função, bloqueado, ausente e fallback forçado marcado; HTML
  fixture estático servido pelo helper para `measure`.
- `cdp-session`: porta inválida → erro; `evalJS` com `exceptionDetails` →
  `'ERR: ...'`; sem servidor real.
- `report`: JSON determinístico exceto `geradoEm`; Markdown com linhas de
  bloqueado/ausente.

## 9. Riscos

- Porta CDP fixa (9222) e servidor externo `:8000` → parametrizar.
- Override global de `process.platform` → encapsular e restaurar.
- Overlay oculto → painéis medidos no estado vazio; declarar no relatório.
- Screenshots e payloads brutos → sanitizar antes de publicar.
- `ROOT` relativo ao script → corrigir com `rootDir` explícito.
- Reorganização em andamento → não misturar commits.
- Node ESM x CJS → definir a importação antes de migrar os `.mjs`.

## 10. Pendências de decisão

- Confirmar o commit da reorganização de `e2e/` (e o push) antes de iniciar F1.
- Porta CDP: enviar por argumento, env (`CDP_PORT`) ou ambas.
- Scripts `.mjs`: `createRequire` ou helper duplo ESM/CJS.
- Nome final dos módulos (a tabela é proposta, não contrato).

## 11. Critério de aceite

- Scripts visuais importam os helpers e mantêm relatório equivalente.
- Nenhum helper depende do `__dirname` do script consumidor.
- `node --test` dos helpers verde; nenhuma dependência nova.
- A11Y não é alterado; nenhum estado não-PASS convertido em `PASS`.

## 12. Fora de escopo

- Adapter A11Y em runtime e axe-core (exigem autorização).
- Autenticação real / conta QA.
- Alterar o app (`js/`, `index.html`, `style/`).
- Reorganizar `e2e/` (responsabilidade da mudança em andamento).
