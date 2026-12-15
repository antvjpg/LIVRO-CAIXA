# Inventário de workflows/CI e runs do GitHub — LIVRO-CAIXA

- Repositório: `antvjpg/LIVRO-CAIXA`
- Data da coleta: `2026-12-15` (timestamps das runs em UTC, conforme retornados pela API do GitHub)
- Fonte: arquivos versionados em `.github/workflows/`, scripts em `.github/scripts/` e consulta `gh run list`
- Escopo das runs: últimas 5 runs por workflow + últimas 100 runs globais + falhas históricas relevantes
- Convenção: `success`, `failure`, `cancelled` e `skipped` abaixo são a **conclusão bruta informada pelo GitHub Actions**. Não são convertidas em `PASS` contratual; o estado contratual do C.O.D.E. continua separado e segue a regra no-PASS do AGENTS.md.
- Segredos: apenas os **nomes** das variáveis/segredos foram inventariados; nenhum valor foi copiado.

## 1. Visão geral

| # | Arquivo | Nome exibido | Gatilhos | Finalidade |
|---|---|---|---|---|
| 1 | `.github/workflows/a11y.yml` | `C.O.D.E. A11Y` | `push`, `pull_request`, `workflow_dispatch` | Contrato A11Y sem browser + runtime axe/Chromium |
| 2 | `.github/workflows/code-e2e.yml` | `C.O.D.E. E2E` | `push` em `main`, `workflow_dispatch` | Suíte E2E C.O.D.E. com identidade QA efêmera |
| 3 | `.github/workflows/c4-r26.yml` | `C.4 — R2.6` | `workflow_dispatch` | Matriz manual R2.6 e regressão 393 |
| 4 | `.github/workflows/eol-check.yml` | `eol-check` | `schedule`, `workflow_dispatch` | Aviso de EOL do runner/toolchain e supply chain de Actions |
| 5 | `.github/workflows/firestore.yml` | `Deploy Firestore Rules` | `push`, `pull_request`, `workflow_dispatch` | Deploy das regras do Firestore |
| 6 | `.github/workflows/model-failed-alert.yml` | `model-failed-alert` | `schedule`, `workflow_dispatch` | Alerta de `model_failed` nos Workers Logs |
| 7 | `.github/workflows/pages.yml` | `Deploy to GitHub Pages` | `push` em `main`, `workflow_dispatch` | Publicação do site no GitHub Pages |
| 8 | `.github/workflows/retention.yml` | `Retenção A11Y (artifacts)` | `push`, `schedule`, `workflow_dispatch` | Auditoria diária da retenção de artifacts A11Y |
| 9 | `.github/workflows/worker.yml` | `worker` | `push`, `pull_request`, `workflow_dispatch` | Testes/dry-run e deploy do Worker Cloudflare |

Superfícies relacionadas sem arquivo próprio em `.github/workflows/`:

- `pages-build-deployment`: workflow **dinâmico** do GitHub Pages, gerado automaticamente em conjunto com `Deploy to GitHub Pages`. Aparece nas runs, mas não é um arquivo versionado.
- `.github/scripts/eol-check.sh`: executado por `eol-check`.
- `.github/scripts/model-failed-alert.sh`: executado por `model-failed-alert`.
- `package.json`: fornece scripts usados pela CI, especialmente `code:perf` (`node --test "e2e/a11y/perf/tests/*.test.cjs"`).
- Workflows históricos `Repository sync (GitHub → GitLab)` e `Repository sync trigger`: ainda possuem runs no histórico, mas os arquivos foram removidos e a branch `chore/repository-sync-infrastructure` foi excluída; não fazem parte da CI ativa.

## 2. Detalhamento dos workflows versionados

### 2.1 `.github/workflows/a11y.yml` — `C.O.D.E. A11Y`

- Gatilhos:
  - `push` e `pull_request` com filtros de path: `e2e/a11y/**`, `e2e/helpers/**`, `e2e/reports/**`, `package.json`, `package-lock.json`, `.github/workflows/a11y.yml`, `.gitlab-ci.yml`, `index.html`, `js/**`, `style/**`, `playwright.config.cjs`, `e2e/livro-caixa/smoke/a11y-runtime.spec.js`, `e2e/scripts/run-code.cjs`.
  - `workflow_dispatch`.
- Finalidade atual: contrato unitário, runtime axe/Chromium, runtime autenticado B7 com conta QA efêmera e runtime PERF/CDP; nenhum job usa credenciais persistentes.
- Permissões: `contents: read`.
- Concorrência: `group: a11y-${{ github.ref }}`, `cancel-in-progress: true`.
- Runner: `ubuntu-24.04`.

**Job `contract` — Contrato A11Y (Node, sem browser)**

- Timeout: 10 min.
- Etapas: `actions/checkout`, `actions/setup-node` (Node 24), `npm ci`.
- Sintaxe: `find e2e/a11y -name '*.cjs' -print0 | xargs -0 -n1 node --check`.
- Testes: `node --test "e2e/a11y/tests/*.test.cjs"`.
- Performance: `npm run code:perf`.
- Camada compartilhada: `node --test e2e/helpers/*.test.cjs e2e/reports/*.test.cjs`.

**Job `runtime` — Runtime A11Y (axe + Chromium)**

- Timeout: 20 min.
- Etapas: checkout, setup-node 24 com cache npm, `npm ci`, `npx playwright install --with-deps chromium`.
- Execução: servidor local `python3 -m http.server 8000 --bind 127.0.0.1 --directory .` seguido de `node e2e/a11y/runtime/run-axe.cjs --url http://127.0.0.1:8000/index.html --json-out "$RUNNER_TEMP/a11y-runtime.json" --md-out "$RUNNER_TEMP/a11y-runtime.md" --store --fail-on-violations`.
- Verificação sempre executada (`if: always()`): `node e2e/a11y/runtime/verify-run-artifacts.cjs e2e/.artifacts/a11y`.
- Artefato: `a11y-runtime-${{ github.run_id }}-${{ github.run_attempt }}`.
  - Inclui `e2e/.artifacts/a11y/*/proveniencia/minimization-manifest.json` e `e2e/.artifacts/a11y/*/axe-summary.json`.
  - `if-no-files-found: warn`, retenção 30 dias.

**Job `a11y-authenticated-runtime` — Runtime A11Y autenticado (B7)**

- Runner: `ubuntu-24.04`, timeout 20 min.
- Env: `CODE_BASE_URL=http://127.0.0.1:8000`, `CI=true`.
- Etapas: checkout, setup-node 24 com cache npm, `npm ci`, `npx playwright install --with-deps chromium`.
- Execução: `node e2e/scripts/run-code.cjs --config playwright.config.cjs --project smoke --grep "B7: abas autenticadas sem violações de axe"`.
- Conta QA efêmera provisionada e removida pelo fluxo já existente; sem credenciais persistentes.

**Job `perf-runtime` — Runtime PERF (CDP + Chromium)**

- Runner: `ubuntu-24.04`, timeout 20 min.
- Etapas: checkout, setup-node 24 com cache npm, `npm ci`, `npx playwright install --with-deps chromium`.
- Execuções:
  - `node e2e/a11y/perf/tools/perf-run.cjs --dims component,animation,paint`.
  - `node e2e/a11y/perf/tools/perf-run.cjs --dims animation --reduced-motion reduce`.
- Artefato: `perf-runtime-${{ github.run_id }}-${{ github.run_attempt }}`.
  - Inclui `e2e/.artifacts/performance/*.json`.
  - `if-no-files-found: warn`, retenção 30 dias.
- Segredos: nenhum em todo o workflow.

### 2.2 `.github/workflows/code-e2e.yml` — `C.O.D.E. E2E`

- Gatilhos: `push` em `main` e `workflow_dispatch`.
- Permissões: `contents: read`.
- Concorrência: `group: code-e2e-${{ github.ref }}`, `cancel-in-progress: false` (uma run por branch).
- Runner: `ubuntu-24.04`, timeout 30 min.
- Variáveis de ambiente do job: `CODE_BASE_URL=http://127.0.0.1:8000`, `CI=true`.
- Segredos: **nenhum**. A identidade QA (e-mail/senha) é efêmera, gerada em memória e removida no teardown.
- Etapas principais:
  - checkout; `actions/setup-node` Node 24 com cache npm; `npm ci`.
  - Sintaxe: `node e2e/scripts/syntax-check.cjs`.
  - Oracles: `node --test "e2e/livro-caixa/oracles/*.test.mjs"`.
  - Segurança: `node --test --test-concurrency=1 "e2e/livro-caixa/security/*.test.mjs"`.
  - A11Y contrato: `node --test "e2e/a11y/tests/*.test.cjs"`.
  - Cache/relatórios: `node --test "e2e/scripts/*.test.cjs" "e2e/reports/*.test.cjs" "e2e/helpers/*.test.cjs"`.
  - Chromium: `npx playwright install --with-deps chromium`.
  - Decisão de modo: `e2e/scripts/cache-decision.cjs`, com fallback conservador para `full` quando `CODE_E2E_MODE` está vazio, `undefined` ou inválido.
  - Restauração/salvamento de estado do Playwright via `actions/cache/restore` e `actions/cache/save`:
    - Chave completa: `coded-e2e-v2-${{ runner.os }}-${{ hashFiles('package-lock.json') }}-${{ github.ref }}-${{ github.sha }}-${{ github.run_id }}-${{ github.run_attempt }}`.
    - Chave de restauração: prefixo até `${{ github.sha }}-`.
    - Arquivos: `e2e/.artifacts/last-run.json` e `e2e/.artifacts/last-run-meta.json`.
    - `pull_request` não restaura nem salva esse estado.
  - Flags: `LAST-FAILED` usa `--last-failed --last-failed-file=e2e/.artifacts/last-run.json`; caso contrário, execução completa com `--config playwright.config.cjs`.
  - Suíte: `node e2e/scripts/run-code.cjs --code-report --code-report-strict --code-report-on-failure ...`.
  - Confirmação de limpeza sempre executada: verifica `e2e/.state/qa-identity.json` e `e2e/.state/qa-summary.json`.
  - Resumo de publicação: apenas relatório sanitizado é publicado; bruto, sessão/identidade, forense, dependências e configuração local não são publicados.
- Artefato: `code-e2e-report-${{ github.run_id }}-${{ github.run_attempt }}`.
  - Inclui `e2e/reports/results.json` e `e2e/reports/CODE-relatorio-*.md`.
  - `if-no-files-found: warn`, retenção 14 dias.

### 2.3 `.github/workflows/c4-r26.yml` — `C.4 — R2.6`

- Gatilho: apenas `workflow_dispatch`.
- Permissões: `contents: read`.
- Runner: `ubuntu-24.04`, timeout 30 min.
- Etapas: checkout, setup-node 24, `npm ci`, `npx playwright install --with-deps chromium`, `node e2e/scripts/run-c4-r26.cjs`.
- Artefato: `c4-r2-6-evidencias`.
  - Inclui `e2e/.artifacts/r2-6-*.json` e `e2e/.artifacts/r2-6-*.log`.
  - `include-hidden-files: true`, `if-no-files-found: error`, retenção 14 dias.
- Segredos: nenhum.

### 2.4 `.github/workflows/eol-check.yml` — `eol-check`

- Gatilhos:
  - `schedule`: cron `17 8 1 * *` (mensal).
  - `workflow_dispatch`.
- Permissões: `contents: read`.
- Runner: `ubuntu-24.04`, timeout 10 min.
- Etapa principal: `bash .github/scripts/eol-check.sh`.
- Finalidade: avisar por anotações e resumo quando runner/toolchain se aproximam do fim de vida e quando uma Action pinada teve tag reescrita/removida ou ganhou nova major.
- Secrets/variáveis: nenhuma declarada no workflow.

### 2.5 `.github/workflows/firestore.yml` — `Deploy Firestore Rules`

- Gatilhos:
  - `push` em `main` e `pull_request` para `main` com filtros: `firestore.rules`, `firebase.json`, `.github/workflows/firestore.yml`.
  - `workflow_dispatch`.
- Permissões: `contents: read`.
- Runner: `ubuntu-24.04`.
- Etapas: checkout, setup-node 24, `npm install -g firebase-tools`.
- Deploy somente em `main` (`if: github.ref == 'refs/heads/main'`): `firebase deploy --only firestore:rules --project livro-caixa-54357`.
- Segredo: `FIREBASE_TOKEN`.
- Observação: em `pull_request`, o job é executado até a etapa anterior ao deploy; o deploy real é condicionado a `main`.

### 2.6 `.github/workflows/model-failed-alert.yml` — `model-failed-alert`

- Gatilhos:
  - `schedule`: cron `17 * * * *` (hourly).
  - `workflow_dispatch` com input opcional `janela_minutos`, padrão `75`, descrito como validação até `10080` (7 dias).
- Permissões: `contents: read`, `issues: write`.
- Runner: `ubuntu-24.04`, timeout 10 min.
- Etapa principal: `bash .github/scripts/model-failed-alert.sh`.
- Variáveis/segredos:
  - `CLOUDFLARE_ACCOUNT_ID` (segredo).
  - `CLOUDFLARE_API_TOKEN` (segredo).
  - `GH_TOKEN: ${{ github.token }}` (token automático do GitHub).
  - `JANELA_MINUTOS: ${{ inputs.janela_minutos || '75' }}`.
- Finalidade: consultar Workers Logs e abrir/comentar issue quando há `model_failed`.

### 2.7 `.github/workflows/pages.yml` — `Deploy to GitHub Pages`

- Gatilhos: `push` em `main` e `workflow_dispatch`.
- Permissões: `contents: read`, `pages: write`, `id-token: write`.
- Concorrência: `group: "pages"`, `cancel-in-progress: false`.
- Runner: `ubuntu-latest`.
- Environment obrigatório: `github-pages`, com URL retornada por `steps.deployment.outputs.page_url`.
- Etapas:
  - `actions/checkout` (v4.4.0 pinada).
  - `actions/configure-pages`.
  - `actions/upload-pages-artifact` com `path: '.'`.
  - `actions/deploy-pages` (step id `deployment`).
- Segredos: nenhum.
- Relação: gera a run dinâmica `pages-build-deployment`, listada separadamente nas runs.

### 2.8 `.github/workflows/retention.yml` — `Retenção A11Y (artifacts)`

- Gatilhos:
  - `push` com filtros: `e2e/helpers/retention-github.cjs`, `retention-github.test.cjs`, `retention.cjs`, `retention.test.cjs`, `retention-async.cjs`, `retention-async.test.cjs`, `.github/workflows/retention.yml`.
  - `schedule`: cron `17 4 * * *` (diário).
  - `workflow_dispatch`.
- Concorrência: `group: retention-a11y`, `cancel-in-progress: false`.
- Permissões: `contents: read`, `actions: read`, `issues: write`.
- Runner: `ubuntu-24.04`, timeout 10 min.
- Etapas:
  - checkout; setup-node 24.
  - Auditoria: `node e2e/helpers/retention-github.cjs | tee retention-audit.json`.
  - Resumo com data UTC, run, evento, SHA e JSON da auditoria.
  - Em `failure()`: `gh issue create --title "Retenção A11Y falhou (run ${{ github.run_id }})" ...`.
- Variáveis: `GITHUB_TOKEN: ${{ github.token }}`, `GITHUB_REPOSITORY: ${{ github.repository }}`.
- Regra explícita: **não apaga nada**; exclusão é operação destrutiva e exige autorização.

### 2.9 `.github/workflows/worker.yml` — `worker`

- Gatilhos:
  - `push` em `main` e `pull_request` para `main` com filtros: `worker/**`, `index.html`, `sw.js`, `js/**`, `.github/workflows/worker.yml`.
  - `workflow_dispatch`.
- Permissões: `contents: read`.

**Job `test-and-dry-run`**

- Runner: `ubuntu-24.04`.
- Etapas: checkout, setup-node 24 com cache npm (`package-lock.json` e `worker/package-lock.json`), `npm ci --prefix worker`, `node --test worker/test/*.test.mjs`, `npx --yes wrangler@4 deploy --dry-run` em `worker/`.

**Job `deploy-production`**

- Condição: `workflow_dispatch` ou `push` em `refs/heads/main`; depende de `test-and-dry-run`.
- Environment: `production`.
- Etapas:
  - checkout; setup-node 24.
  - Deploy: `set -o pipefail; npx --yes wrangler@4 deploy 2>&1 | tee "$RUNNER_TEMP/deploy.log"` em `worker/`.
  - Smoke pós-deploy (`GET /health`): até 12 tentativas com intervalo de 5s; aceita somente resposta com `ok: true` validada por `jq`.
  - Ordem de descoberta da URL: variável `SMOKE_BASE_URL`, URL `*.workers.dev` extraída do log de deploy, ou API Cloudflare `workers/subdomain`.
- Segredos: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
- Variável: `SMOKE_BASE_URL` (opcional; `vars.SMOKE_BASE_URL`).
- Observação: falha de deploy sem resposta `/health` é tratada como falha, nunca sucesso.

## 3. Inventário das runs do GitHub

### 3.1 Como os dados foram coletados

- Comando: `gh run list --limit 100 --json databaseId,workflowName,name,status,conclusion,headBranch,headSha,createdAt,event,url`.
- Para detalhamento por workflow: `gh run list --workflow "<nome>" --limit 5 ...`.
- A API retorna `status` (por exemplo, `completed`) e `conclusion` (por exemplo, `success`, `failure`, `cancelled`, `skipped`).
- Limitação: as tabelas abaixo cobrem as últimas 5 runs por workflow e um recorte global das últimas 100 runs. Runs mais antigas podem existir fora desse recorte.

### 3.2 Contagem nas últimas 100 runs globais

| Workflow | Conclusões observadas | Total |
|---|---|---:|
| `C.O.D.E. A11Y` | 49 `success`, 4 `cancelled` | 53 |
| `C.O.D.E. E2E` | 5 `success`, 4 `failure` | 9 |
| `Retenção A11Y (artifacts)` | 16 `success` | 16 |
| `Repository sync (GitHub → GitLab)` | 6 `success`, 2 `skipped` | 8 |
| `Repository sync trigger` | 7 `success` | 7 |
| `model-failed-alert` | 5 `success` | 5 |
| `Deploy to GitHub Pages` | 1 `success` | 1 |
| `pages-build-deployment` | 1 `success` | 1 |

Workflows sem runs no recorte global das últimas 100: `C.4 — R2.6`, `eol-check`, `Deploy Firestore Rules`, `worker`. Suas runs mais recentes estão na seção 3.3.

### 3.3 Últimas 5 runs por workflow

#### `C.O.D.E. A11Y`

| Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|
| [49652344077](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49652344077) | `c88b4af` | completed / success | `feat/code-accessibility` | push | 2026-12-15T21:31:07Z |
| [49651996512](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49651996512) | `0541ead` | completed / success | `feat/code-accessibility` | push | 2026-12-15T21:29:26Z |
| [49356742660](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49356742660) | `46a1ddf` | completed / success | `feat/code-accessibility` | push | 2026-12-14T18:09:55Z |
| [49346415245](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49346415245) | `a2ec8ab` | completed / success | `feat/code-accessibility` | push | 2026-12-14T17:20:29Z |
| [49342155863](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49342155863) | `1d5f2d9` | completed / success | `feat/code-accessibility` | push | 2026-12-14T17:00:41Z |

#### `C.O.D.E. E2E`

| Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|
| [49618577452](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49618577452) | `d71e8a4` | completed / success | `main` | push | 2026-12-15T18:44:26Z |
| [49413599701](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49413599701) | `3f94645` | completed / success | `feat/code-accessibility` | workflow_dispatch | 2026-12-14T22:53:54Z |
| [49409725301](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49409725301) | `e241674` | completed / failure | `feat/code-accessibility` | workflow_dispatch | 2026-12-14T22:32:36Z |
| [49400489405](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49400489405) | `143eda3` | completed / success | `feat/code-accessibility` | workflow_dispatch | 2026-12-14T21:44:37Z |
| [49393842565](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49393842565) | `2e12097` | completed / success | `feat/code-accessibility` | workflow_dispatch | 2026-12-14T21:11:33Z |

#### `C.4 — R2.6`

| Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|
| [48081546066](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/48081546066) | `3652f99` | completed / success | `feat/code-accessibility` | workflow_dispatch | 2026-12-08T14:27:05Z |
| [45412967605](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/45412967605) | `ba77545` | completed / success | `feat/app-layout-redesign` | push | 2026-11-24T14:20:21Z |
| [45406434714](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/45406434714) | `05a2822` | completed / success | `feat/app-layout-redesign` | push | 2026-11-24T13:43:46Z |
| [45403289346](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/45403289346) | `6e413a4` | completed / success | `feat/app-layout-redesign` | push | 2026-11-24T13:25:30Z |
| [45396050813](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/45396050813) | `3f3cfbe` | completed / success | `feat/app-layout-redesign` | push | 2026-11-24T12:42:04Z |

#### `eol-check`

| Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|
| [48085093026](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/48085093026) | `3dd8042` | completed / success | `feat/code-accessibility` | workflow_dispatch | 2026-12-08T14:44:57Z |
| [48081562287](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/48081562287) | `3652f99` | completed / failure | `feat/code-accessibility` | workflow_dispatch | 2026-12-08T14:27:10Z |
| [46819832317](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/46819832317) | `f513611` | completed / failure | `main` | schedule | 2026-12-02T05:48:37Z |
| [41320043861](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/41320043861) | `b1eeb06` | completed / success | `main` | schedule | 2026-11-01T15:12:32Z |
| [36884526765](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/36884526765) | `67a7266` | completed / success | `main` | schedule | 2026-10-01T15:28:23Z |

#### `Deploy Firestore Rules`

| Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|
| [48081570189](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/48081570189) | `3652f99` | completed / success | `feat/code-accessibility` | workflow_dispatch | 2026-12-08T14:27:12Z |
| [41244722138](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/41244722138) | `f69bf49` | completed / success | `main` | push | 2026-10-31T21:40:59Z |
| [41074860005](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/41074860005) | `0ec9331` | completed / failure | `main` | push | 2026-10-30T14:48:09Z |
| [41074577751](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/41074577751) | `a3ea757` | completed / failure | `main` | push | 2026-10-30T14:46:17Z |

#### `model-failed-alert`

| Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|
| [49542317022](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49542317022) | `f513611` | completed / success | `main` | schedule | 2026-12-15T12:41:14Z |
| [49324774203](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49324774203) | `f513611` | completed / success | `main` | schedule | 2026-12-14T15:40:45Z |
| [49188435762](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49188435762) | `f513611` | completed / success | `main` | schedule | 2026-12-14T00:57:37Z |
| [49087955053](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49087955053) | `f513611` | completed / success | `main` | schedule | 2026-12-13T08:36:12Z |
| [49017693218](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49017693218) | `f513611` | completed / success | `main` | schedule | 2026-12-12T19:41:47Z |

#### `Deploy to GitHub Pages`

| Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|
| [49618577239](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49618577239) | `d71e8a4` | completed / success | `main` | push | 2026-12-15T18:44:26Z |
| [44756565881](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/44756565881) | `f513611` | completed / success | `main` | push | 2026-11-20T14:45:45Z |
| [42534985733](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42534985733) | `9181d0d` | completed / success | `main` | push | 2026-11-08T23:23:57Z |
| [42406296309](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42406296309) | `cfc7420` | completed / success | `main` | push | 2026-11-07T19:27:25Z |
| [42405119182](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42405119182) | `0f14f0b` | completed / success | `main` | push | 2026-11-07T19:13:00Z |

#### `Retenção A11Y (artifacts)`

| Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|
| [49652343989](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49652343989) | `c88b4af` | completed / success | `feat/code-accessibility` | push | 2026-12-15T21:31:07Z |
| [49651996762](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49651996762) | `0541ead` | completed / success | `feat/code-accessibility` | push | 2026-12-15T21:29:26Z |
| [49044946212](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49044946212) | `68fd5c6` | completed / success | `feat/code-accessibility` | workflow_dispatch | 2026-12-13T00:18:50Z |
| [49043612817](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49043612817) | `9a8adb3` | completed / success | `feat/code-accessibility` | push | 2026-12-13T00:04:23Z |
| [49039096857](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49039096857) | `7766b6d` | completed / success | `feat/code-accessibility` | push | 2026-12-12T23:15:49Z |

#### `worker`

| Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|
| [45208593730](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/45208593730) | `82b9e1b` | completed / success | `feat/app-layout-redesign` | push | 2026-11-23T15:44:29Z |
| [44910774077](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/44910774077) | `c04b6d7` | completed / success | `feat/app-layout-redesign` | workflow_dispatch | 2026-11-21T13:49:26Z |
| [44793715704](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/44793715704) | `23444f0` | completed / success | `feat/app-navigation-redesign` | push | 2026-11-20T18:32:23Z |
| [42842050434](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42842050434) | `4539c5f` | completed / success | `feat/app-navigation-redesign` | push | 2026-11-10T15:13:10Z |
| [42839132947](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42839132947) | `7633e36` | completed / success | `feat/app-navigation-redesign` | push | 2026-11-10T14:56:02Z |

#### `pages-build-deployment` (dinâmico, sem arquivo versionado)

| Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|
| [49618573702](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49618573702) | `d71e8a4` | completed / success | `main` | dynamic | 2026-12-15T18:44:25Z |
| [44756562686](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/44756562686) | `f513611` | completed / success | `main` | dynamic | 2026-11-20T14:45:44Z |
| [42534985070](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42534985070) | `9181d0d` | completed / success | `main` | dynamic | 2026-11-08T23:23:57Z |
| [42406296007](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42406296007) | `cfc7420` | completed / success | `main` | dynamic | 2026-11-07T19:27:25Z |
| [42405118152](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42405118152) | `0f14f0b` | completed / success | `main` | dynamic | 2026-11-07T19:12:59Z |

#### Workflows históricos removidos (runs ainda visíveis)

| Workflow | Run | SHA | Status/conclusão | Branch | Evento | Criada em (UTC) |
|---|---|---|---|---|---|---|
| Repository sync trigger | [49643071561](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49643071561) | `f3914a9` | completed / success | `chore/repository-sync-infrastructure` | push | 2026-12-15T20:44:29Z |
| Repository sync trigger | [49640345166](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49640345166) | `ebfae62` | completed / success | `chore/repository-sync-infrastructure` | push | 2026-12-15T20:30:53Z |
| Repository sync trigger | [49636385139](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49636385139) | `d60cadd` | completed / success | `chore/repository-sync-infrastructure` | push | 2026-12-15T20:11:20Z |
| Repository sync (GitHub → GitLab) | [49547828464](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49547828464) | `4f66005` | completed / success | `feat/code-accessibility` | push | 2026-12-15T13:10:53Z |
| Repository sync (GitHub → GitLab) | [49451485829](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49451485829) | `915ff3e` | completed / success | `chore/repository-sync-infrastructure` | workflow_dispatch | 2026-12-15T03:00:40Z |
| Repository sync (GitHub → GitLab) | [49430528189](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49430528189) | `1184ca5` | completed / skipped | `chore/repository-sync-infrastructure` | push | 2026-12-15T00:35:59Z |
| Repository sync (GitHub → GitLab) | [49426612977](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49426612977) | `bb4976a` | completed / skipped | `chore/repository-sync-infrastructure` | push | 2026-12-15T00:10:52Z |

Esses workflows não devem ser reativados por iniciativa própria: o projeto de sincronização automática foi encerrado e a branch foi arquivada localmente como `refs/archive/repository-sync-infrastructure`.

### 3.4 Falhas e cancelamentos relevantes no histórico consultado

| Workflow | Run | SHA | Conclusão | Registro/contexto |
|---|---|---|---|---|
| C.O.D.E. E2E | [49364508624](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49364508624) | `72e48fb` | failure | Run inicial da triagem: 3 falhas, corrigidas nos commits `5906ae2c`, `2e120976` e `e3dde14f`; run verde subsequente `49393842565`. |
| C.O.D.E. E2E | [49390339140](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49390339140) | `5906ae2` | failure | `ReferenceError: waitDialog is not defined`; corrigido em `2e120976`. |
| C.O.D.E. E2E | [49409725301](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49409725301) | `e241674` | failure | Falha intermitente do seletor de ícone; run verde posterior `49413599701`. |
| C.O.D.E. E2E | [49203931853](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49203931853) | `c393343` | failure | Falha histórica de E2E com referência a `page` indefinida. |
| eol-check | [48081562287](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/48081562287) | `3652f99` | failure | Falha em disparo manual; run manual posterior `48085093026` teve conclusão success. |
| eol-check | [46819832317](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/46819832317) | `f513611` | failure | Falha na execução agendada de 2026-12-02. |
| Deploy Firestore Rules | [41074860005](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/41074860005) | `0ec9331` | failure | Falha histórica de deploy; run verde posterior `41244722138`. |
| Deploy Firestore Rules | [41074577751](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/41074577751) | `a3ea757` | failure | Falha histórica de deploy; run verde posterior `41244722138`. |
| C.O.D.E. A11Y | [49043892601](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49043892601) | `65b1d42` | cancelled | Cancelada por concorrência (`cancel-in-progress: true`). |
| C.O.D.E. A11Y | [49043700119](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49043700119) | `8a39ef7` | cancelled | Cancelada por concorrência. |
| C.O.D.E. A11Y | [49043236918](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49043236918) | `7560755` | cancelled | Cancelada por concorrência. |
| C.O.D.E. A11Y | [49041642079](https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49041642079) | `d95db82` | cancelled | Cancelada por concorrência. |

As execuções canceladas do A11Y são coerentes com a política de concorrência do workflow; não indicam, por si só, falha de teste.

## 4. Relação com o C.O.D.E. e com o GitLab

- `C.O.D.E. E2E` e `C.O.D.E. A11Y` são as fontes de evidências usadas pelo processo C.O.D.E.; os status acima são **status de CI**, não rótulos contratuais de aprovação.
- O inventário de runs do GitHub não substitui a auditoria C.O.D.E.: um run com conclusão `success` não autoriza registrar `PASS` contratual sem a verificação específica do agregador/relatório sanitizado.
- Os workflows ativos foram portados para `.gitlab-ci.yml` na branch `feat/code-accessibility`; `retention.yml` e `model-failed-alert.yml` permanecem dependentes de APIs do GitHub e não têm equivalente completo no GitLab.
- GitHub é mantido como espelho manual; a publicação de mudanças deve ser feita nos dois provedores quando autorizada.

## 5. Limitações

- As tabelas de runs são um recorte; não representam o histórico completo do repositório.
- Timestamps foram preservados em UTC exatamente como retornados pela API.
- Não foi executada uma correlação automática entre cada conclusão de CI e o estado contratual do C.O.D.E.; essa correlação exige leitura dos relatórios sanitizados e do agregador.
- Não foram lidos valores de secrets; apenas seus nomes aparecem neste inventário.
- `pages-build-deployment` é gerado pelo GitHub e não pode ser editado diretamente neste repositório.
