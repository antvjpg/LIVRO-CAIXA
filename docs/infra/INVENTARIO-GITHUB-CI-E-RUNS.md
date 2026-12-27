# Inventário do CI do GitHub e das runs do GitHub Actions

Snapshot técnico do repositório `antvjpg/LIVRO-CAIXA`. A seção 1, a seção 2 e a seção 4 abaixo preservam o retrato histórico coletado em 16/12/2026; para o estado corrente, consulte primeiro a seção 0.

- Coletado em: 2026-12-16T02:03Z (UTC).
- Fontes: arquivos em `.github/workflows/`, `.github/scripts/`, `package.json` e consultas `gh run list`.
- Escopo das runs: últimas 100 runs globais e últimas 5 runs por workflow; não é o histórico completo.
- Este documento descreve o estado observado. Alterações futuras nos workflows podem torná-lo desatualizado.

> **Atualização 17/12/2026:** o snapshot abaixo é de 16/12/2026 e foi preservado como registro histórico. Mudanças posteriores:
> - o RM Audit foi incorporado ao `a11y.yml` como job `rm-audit`; o arquivo `rm-audit.yml` foi removido;
> - `a11y.yml`, `firestore.yml` e `worker.yml` não têm mais gatilho `pull_request`;
> - `retention.yml` restringe `push` a `main`;
> - `code-e2e.yml` declara o input `mode` (`auto`/`full`) e foi dividido nos jobs `static-checks` e `e2e`;
> - o job `rm-audit` do `a11y.yml` usa servidor estático local, matriz `runtime`/`all` e confronto não bloqueante.
> - em 17/12/2026 foram removidos os workflows/runs antigos de `Repository sync trigger`, `Repository sync (GitHub → GitLab)`, `Testes` e `RM Audit`; o RM foi incorporado ao A11Y.
>
> Onde este snapshot divergir do estado atual, vale a atualização acima.

## 0. Inventário corrente dos workflows (27/12/2026)

Verificação direta dos oito arquivos versionados em `.github/workflows/` na branch `feat/app-layout-redesign` (revalidação factual da seção 0; seções 1, 2 e 4 permanecem snapshots históricos de 16/12/2026). Esta tabela é a referência para nomes e gatilhos atuais; as seções históricas não devem ser usadas para inferir os gatilhos atuais.

| Workflow | Arquivo | Gatilhos atuais observados |
|---|---|---|
| C.O.D.E. A11Y | `a11y.yml` | `push` em `main` com filtros de paths; `workflow_dispatch`. Sem `pull_request`. |
| C.O.D.E. E2E | `code-e2e.yml` | `push` em `main`; `workflow_dispatch` com input `mode` (`auto`/`full`). Jobs `static-checks` e `e2e`. |
| C.4 — R2.6 | `c4-r26.yml` | `workflow_dispatch`. |
| eol-check | `eol-check.yml` | `schedule` mensal; `workflow_dispatch`. |
| Deploy Firestore Rules | `firestore.yml` | `push` em `main` com filtros de paths; `workflow_dispatch`. Sem `pull_request`. |
| model-failed-alert | `model-failed-alert.yml` | `schedule` horário; `workflow_dispatch`. |
| Retenção A11Y (artifacts) | `retention.yml` | `push` em `main` com filtros de paths; `schedule` diário; `workflow_dispatch`. |
| RM Audit | job `rm-audit` em `a11y.yml` | Herda `push` em `main` e `workflow_dispatch` do A11Y; matriz `runtime` e `all`. |
| worker | `worker.yml` | `push` em `main` com filtros de paths; `workflow_dispatch`. Sem `pull_request`. |

**Contagem corrente:** 8 arquivos de workflow versionados. `pages.yml` foi removido (GitHub Pages em modo legacy no estado observado; ver histórico de CI). O workflow interno `pages-build-deployment` é gerenciado pelo GitHub e não entra nessa contagem. Os workflows de sincronização citados no histórico não estão versionados neste checkout.

**Política de gatilhos:** workflows manuais por padrão; exceções de `push` em branches além de `main` exigem autorização explícita e registro no próprio workflow e em `docs/contexto-ia/PROCESSOS.md`. No estado verificado, não há exceção de branch além de `main`.

---

## 1. Visão geral (snapshot histórico de 16/12/2026)

Existem 9 workflows versionados em `.github/workflows/` e 2 scripts auxiliares em `.github/scripts/`. O GitHub também mantém o workflow interno `pages-build-deployment`, que não é um arquivo do repositório.

| Workflow | Arquivo | Gatilhos principais | Segredos usados |
|---|---|---|---|
| C.O.D.E. A11Y | `a11y.yml` | push/PR com filtros de paths; dispatch | nenhum |
| C.O.D.E. E2E | `code-e2e.yml` | push em `main`; dispatch | nenhum |
| C.4 — R2.6 | `c4-r26.yml` | dispatch manual | nenhum |
| eol-check | `eol-check.yml` | agenda mensal; dispatch | nenhum |
| Deploy Firestore Rules | `firestore.yml` | push/PR em `main` com paths; dispatch | `FIREBASE_TOKEN` |
| model-failed-alert | `model-failed-alert.yml` | agenda horária; dispatch | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`; usa `github.token` |
| Deploy to GitHub Pages | `pages.yml` | push em `main`; dispatch | nenhum |
| Retenção A11Y (artifacts) | `retention.yml` | push com paths; agenda diária; dispatch | usa `github.token` |
| worker | `worker.yml` | push/PR em `main` com paths; dispatch | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; variável `SMOKE_BASE_URL` |

Observação: os workflows de sincronização `Repository sync (GitHub → GitLab)` e `Repository sync trigger` aparecem no histórico de runs, mas não estão mais versionados neste checkout; a branch `chore/repository-sync-infrastructure` foi excluída no remoto; a cópia local permanece no checkout.

## 2. Workflows em detalhe (snapshot histórico de 16/12/2026)

### 2.1 C.O.D.E. A11Y

- Arquivo: `.github/workflows/a11y.yml`
- Nome: `C.O.D.E. A11Y`
- Gatilhos:
  - `push` e `pull_request` com paths: `e2e/a11y/**`, `e2e/helpers/**`, `e2e/reports/**`, `package.json`, `package-lock.json`, `.github/workflows/a11y.yml`.
  - `workflow_dispatch`.
- Permissões: `contents: read`.
- Concorrência: grupo `a11y-${{ github.ref }}`, `cancel-in-progress: true`.
- Jobs:
  - `contract` — "Contrato A11Y (Node, sem browser)"; `ubuntu-24.04`; timeout 10 min.
    - `actions/checkout` (pin `v5.1.0`), `actions/setup-node` (pin `v5.0.0`, Node 24).
    - `npm ci`.
    - `find e2e/a11y -name '*.cjs' -print0 | xargs -0 -n1 node --check`.
    - `node --test "e2e/a11y/tests/*.test.cjs"`.
    - `npm run code:perf` (testes PERF de contrato/Core/record/lifecycle, sem browser).
    - `node --test e2e/helpers/*.test.cjs e2e/reports/*.test.cjs`.
  - `runtime` — "Runtime A11Y (axe + Chromium)"; `ubuntu-24.04`; timeout 20 min.
    - Checkout, Node 24 com cache npm, `npm ci`, `npx playwright install --with-deps chromium`.
    - Sobe `python3 -m http.server 8000 --bind 127.0.0.1 --directory .` e executa `node e2e/a11y/runtime/run-axe.cjs --url http://127.0.0.1:8000/index.html --json-out "$RUNNER_TEMP/a11y-runtime.json" --md-out "$RUNNER_TEMP/a11y-runtime.md" --store --fail-on-violations`.
    - `if: always()`: `node e2e/a11y/runtime/verify-run-artifacts.cjs e2e/.artifacts/a11y`.
    - `if: always()`: publica o artefato `a11y-runtime-${{ github.run_id }}-${{ github.run_attempt }}` com `e2e/.artifacts/a11y/*/proveniencia/minimization-manifest.json` e `e2e/.artifacts/a11y/*/axe-summary.json`; retenção 30 dias.
- Segredos: nenhum.

### 2.2 C.O.D.E. E2E

- Arquivo: `.github/workflows/code-e2e.yml`
- Nome: `C.O.D.E. E2E`
- Gatilhos: `push` em `main`; `workflow_dispatch` (sem inputs declarados no arquivo atual).
- Permissões: `contents: read`.
- Concorrência: grupo `code-e2e-${{ github.ref }}`, `cancel-in-progress: false`.
- Job `e2e` — "Smoke + Movimentações (QA)"; `ubuntu-24.04`; timeout 30 min; env `CODE_BASE_URL=http://127.0.0.1:8000` e `CI=true`.
  - Checkout, Node 24 com cache npm, `npm ci`.
  - `node e2e/scripts/syntax-check.cjs`.
  - `node --test "e2e/livro-caixa/oracles/*.test.mjs"`.
  - `node --test --test-concurrency=1 "e2e/livro-caixa/security/*.test.mjs"`.
  - `node --test "e2e/a11y/tests/*.test.cjs"`.
  - `node --test "e2e/scripts/*.test.cjs" "e2e/reports/*.test.cjs" "e2e/helpers/*.test.cjs"`.
  - `npx playwright install --with-deps chromium`.
  - Decide o modo de execução (`full` por padrão; `auto` reutiliza `CODE_E2E_MODE` quando definido), restaura `e2e/.artifacts/last-run.json` e `last-run-meta.json` via `actions/cache/restore` em execuções que não são PR, executa `node e2e/scripts/cache-decision.cjs` e prepara flags `FULL` ou `LAST-FAILED`.
  - Executa `node e2e/scripts/run-code.cjs` com `--code-report`, `--code-report-strict`, `--code-report-on-failure` e `--config playwright.config.cjs`; no modo `LAST-FAILED`, acrescenta `--last-failed --last-failed-file=e2e/.artifacts/last-run.json`.
  - `if: always()`: confirma limpeza da identidade efêmera e imprime o resumo de cleanup.
  - `if: always()`: publica o artefato sanitizado `code-e2e-report-${{ github.run_id }}-${{ github.run_attempt }}` com `e2e/reports/results.json` e `e2e/reports/CODE-relatorio-*.md`; retenção 14 dias.
  - `if: always() && github.event_name != 'pull_request'`: executa `node e2e/scripts/cache-meta.cjs` e salva o cache de estado seletivo.
- Segredos: nenhum. A identidade QA é efêmera e gerada em memória pelo processo; a conta é criada pela UI real e removida no teardown quando foi criada pela run.

### 2.3 C.4 — R2.6

- Arquivo: `.github/workflows/c4-r26.yml`
- Nome: `C.4 — R2.6`
- Gatilho: `workflow_dispatch` apenas.
- Permissões: `contents: read`.
- Job `r2-6` — "Matriz 10 + regressao 393"; `ubuntu-24.04`; timeout 30 min.
  - Checkout, Node 24, `npm ci`, `npx playwright install --with-deps chromium`.
  - `node e2e/scripts/run-c4-r26.cjs`.
  - `if: always()`: publica o artefato `c4-r2-6-evidencias` com `e2e/.artifacts/r2-6-*.json` e `e2e/.artifacts/r2-6-*.log`; `include-hidden-files: true`; `if-no-files-found: error`; retenção 14 dias.
- Segredos: nenhum.

### 2.4 eol-check

- Arquivo: `.github/workflows/eol-check.yml`
- Nome: `eol-check`
- Gatilhos: agenda mensal (`cron: "17 8 1 * *"`) e `workflow_dispatch`.
- Permissões: `contents: read`.
- Job `eol` — "EOL do runner, toolchain e Actions"; `ubuntu-24.04`; timeout 10 min.
  - Checkout e `bash .github/scripts/eol-check.sh`.
- O script verifica fim de vida do runner/toolchain e se Actions pinadas tiveram tag reescrita/removida ou nova major.
- Segredos: nenhum.

### 2.5 Deploy Firestore Rules

- Arquivo: `.github/workflows/firestore.yml`
- Nome: `Deploy Firestore Rules`
- Gatilhos:
  - `push` em `main` com paths `firestore.rules`, `firebase.json`, `.github/workflows/firestore.yml`.
  - `pull_request` em `main` com os mesmos paths.
  - `workflow_dispatch`.
- Permissões: `contents: read`.
- Job `deploy-firestore-rules`; `ubuntu-24.04`.
  - Checkout, Node 24, `npm install -g firebase-tools`.
  - O deploy (`firebase deploy --only firestore:rules --project livro-caixa-54357`) só executa quando `github.ref == 'refs/heads/main'`, usando o segredo `FIREBASE_TOKEN`.
- Segredos: `FIREBASE_TOKEN`.

### 2.6 model-failed-alert

- Arquivo: `.github/workflows/model-failed-alert.yml`
- Nome: `model-failed-alert`
- Gatilhos: agenda horária (`cron: "17 * * * *"`) e `workflow_dispatch` com input `janela_minutos` (string, opcional, default `75`; a descrição cita 10080 = 7 dias).
- Permissões: `contents: read`, `issues: write`.
- Job `alerta` — "Alerta de model_failed (Workers Logs)"; `ubuntu-24.04`; timeout 10 min.
  - Checkout.
  - Executa `bash .github/scripts/model-failed-alert.sh` com `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_API_TOKEN` (segredos), `GH_TOKEN=${{ github.token }}` e `JANELA_MINUTOS=${{ inputs.janela_minutos || '75' }}`.
- Segredos: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`; usa `github.token`.

### 2.7 Deploy to GitHub Pages

- Arquivo: `.github/workflows/pages.yml`
- Nome: `Deploy to GitHub Pages`
- Gatilhos: `push` em `main`; `workflow_dispatch`.
- Permissões: `contents: read`, `pages: write`, `id-token: write`.
- Concorrência: grupo `pages`, `cancel-in-progress: false`.
- Job `deploy`; environment `github-pages`; `ubuntu-latest`.
  - Checkout (`v4.4.0`), `actions/configure-pages` (`v4.0.0`), `actions/upload-pages-artifact` (`v3.0.1`, path `.`), `actions/deploy-pages` (`v4.0.5`).
- Segredos: nenhum.
- O workflow interno `pages-build-deployment` também aparece nas runs, mas é gerenciado pelo GitHub Pages.

### 2.8 Retenção A11Y (artifacts)

- Arquivo: `.github/workflows/retention.yml`
- Nome: `Retenção A11Y (artifacts)`
- Gatilhos:
  - `push` com paths `e2e/helpers/retention-github.cjs`, `retention-github.test.cjs`, `retention.cjs`, `retention.test.cjs`, `retention-async.cjs`, `retention-async.test.cjs` e `.github/workflows/retention.yml`.
  - Agenda diária (`cron: '17 4 * * *'`).
  - `workflow_dispatch`.
- Permissões: `contents: read`, `actions: read`, `issues: write`.
- Concorrência: grupo `retention-a11y`, `cancel-in-progress: false`.
- Job `relatorio` — "Conferir retenção"; `ubuntu-24.04`; timeout 10 min.
  - Checkout, Node 24.
  - Executa `node e2e/helpers/retention-github.cjs | tee retention-audit.json` e grava o JSON no Step Summary, com `GITHUB_TOKEN` e `GITHUB_REPOSITORY`.
  - Em falha, abre issue com `gh issue create`.
- Segredos: nenhum além do `github.token` automático.

### 2.9 worker

- Arquivo: `.github/workflows/worker.yml`
- Nome: `worker`
- Gatilhos:
  - `push` em `main` com paths `worker/**`, `index.html`, `sw.js`, `js/**`, `.github/workflows/worker.yml`.
  - `pull_request` em `main` com os mesmos paths.
  - `workflow_dispatch`.
- Permissões: `contents: read`.
- Jobs:
  - `test-and-dry-run`; `ubuntu-24.04`.
    - Checkout, Node 24 com cache npm para `package-lock.json` e `worker/package-lock.json`.
    - `npm ci --prefix worker`.
    - `node --test worker/test/*.test.mjs`.
    - `npx --yes wrangler@4 deploy --dry-run` em `worker`.
  - `deploy-production`; executa em dispatch ou push em `main`, depende de `test-and-dry-run`, usa environment `production`, `ubuntu-24.04`.
    - Checkout, Node 24 com cache npm.
    - `npx --yes wrangler@4 deploy 2>&1 | tee "$RUNNER_TEMP/deploy.log"` com `set -o pipefail`, usando `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.
    - Smoke pós-deploy de `GET /health`: determina a base por `SMOKE_BASE_URL` (variável), URL no log do deploy ou API Cloudflare; tenta até 12 vezes com intervalo de 5 s; exige `ok: true`.
- Segredos: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; variável `SMOKE_BASE_URL`.

## 3. Scripts auxiliares e comandos npm

- `.github/scripts/eol-check.sh`: usado pelo workflow `eol-check`.
- `.github/scripts/model-failed-alert.sh`: usado pelo workflow `model-failed-alert`.
- Scripts de `package.json` relevantes para o CI:
  - `code:test`: `node e2e/scripts/run-code.cjs --code-report-strict`
  - `code:oracles`: `node --test "e2e/livro-caixa/oracles/*.test.mjs"`
  - `code:security`: `node --test --test-concurrency=1 "e2e/livro-caixa/security/*.test.mjs"`
  - `code:syntax`: `node e2e/scripts/syntax-check.cjs`
  - `code:a11y`: `node --test "e2e/a11y/tests/*.test.cjs"`
  - `code:perf`: `node --test "e2e/a11y/perf/tests/*.test.cjs"`
  - `code:report`: `node e2e/scripts/run-code.cjs --code-lock-only -- node e2e/reports/generate-report.cjs`
  - `code:report:strict`: `node e2e/scripts/run-code.cjs --code-lock-only -- node e2e/reports/generate-report.cjs --strict`

## 4. Runs do GitHub Actions (snapshot histórico coletado em 16/12/2026)

### 4.1 Contagem nas últimas 100 runs

| Workflow | Conclusões observadas | Total |
|---|---|---|
| C.O.D.E. A11Y | 49 success, 4 cancelled | 53 |
| C.O.D.E. E2E | 5 success, 4 failure | 9 |
| Deploy to GitHub Pages | 1 success | 1 |
| Repository sync (GitHub → GitLab) | 6 success, 2 skipped | 8 |
| Repository sync trigger | 7 success | 7 |
| Retenção A11Y (artifacts) | 16 success | 16 |
| model-failed-alert | 5 success | 5 |
| pages-build-deployment | 1 success | 1 |

Total: 100 runs. Runs em andamento não aparecem nesta contagem.

### 4.2 Últimas 5 runs por workflow

Os SHAs estão abreviados em 7 caracteres. Todas as datas são UTC.

#### C.O.D.E. A11Y

| Run | SHA | Conclusão | Branch | Evento | Criada em | URL |
|---|---|---|---|---|---|---|
| 49652344077 | c88b4af | success | feat/code-accessibility | push | 2026-12-15T21:31:07Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49652344077 |
| 49651996512 | 0541ead | success | feat/code-accessibility | push | 2026-12-15T21:29:26Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49651996512 |
| 49356742660 | 46a1ddf | success | feat/code-accessibility | push | 2026-12-14T18:09:55Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49356742660 |
| 49346415245 | a2ec8ab | success | feat/code-accessibility | push | 2026-12-14T17:20:29Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49346415245 |
| 49342155863 | 1d5f2d9 | success | feat/code-accessibility | push | 2026-12-14T17:00:41Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49342155863 |

#### C.O.D.E. E2E

| Run | SHA | Conclusão | Branch | Evento | Criada em | URL |
|---|---|---|---|---|---|---|
| 49618577452 | d71e8a4 | success | main | push | 2026-12-15T18:44:26Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49618577452 |
| 49413599701 | 3f94645 | success | feat/code-accessibility | workflow_dispatch | 2026-12-14T22:53:54Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49413599701 |
| 49409725301 | e241674 | failure | feat/code-accessibility | workflow_dispatch | 2026-12-14T22:32:36Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49409725301 |
| 49400489405 | 143eda3 | success | feat/code-accessibility | workflow_dispatch | 2026-12-14T21:44:37Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49400489405 |
| 49393842565 | 2e12097 | success | feat/code-accessibility | workflow_dispatch | 2026-12-14T21:11:33Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49393842565 |

#### C.4 — R2.6

| Run | SHA | Conclusão | Branch | Evento | Criada em | URL |
|---|---|---|---|---|---|---|
| 48081546066 | 3652f99 | success | feat/code-accessibility | workflow_dispatch | 2026-12-08T14:27:05Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/48081546066 |
| 45412967605 | ba77545 | success | feat/app-layout-redesign | push | 2026-11-24T14:20:21Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/45412967605 |
| 45406434714 | 05a2822 | success | feat/app-layout-redesign | push | 2026-11-24T13:43:46Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/45406434714 |
| 45403289346 | 6e413a4 | success | feat/app-layout-redesign | push | 2026-11-24T13:25:30Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/45403289346 |
| 45396050813 | 3f3cfbe | success | feat/app-layout-redesign | push | 2026-11-24T12:42:04Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/45396050813 |

#### eol-check

| Run | SHA | Conclusão | Branch | Evento | Criada em | URL |
|---|---|---|---|---|---|---|
| 48085093026 | 3dd8042 | success | feat/code-accessibility | workflow_dispatch | 2026-12-08T14:44:57Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/48085093026 |
| 48081562287 | 3652f99 | failure | feat/code-accessibility | workflow_dispatch | 2026-12-08T14:27:10Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/48081562287 |
| 46819832317 | f513611 | failure | main | schedule | 2026-12-02T05:48:37Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/46819832317 |
| 41320043861 | b1eeb06 | success | main | schedule | 2026-11-01T15:12:32Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/41320043861 |
| 36884526765 | 67a7266 | success | main | schedule | 2026-10-01T15:28:23Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/36884526765 |

#### Deploy Firestore Rules

| Run | SHA | Conclusão | Branch | Evento | Criada em | URL |
|---|---|---|---|---|---|---|
| 48081570189 | 3652f99 | success | feat/code-accessibility | workflow_dispatch | 2026-12-08T14:27:12Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/48081570189 |
| 41244722138 | f69bf49 | success | main | push | 2026-10-31T21:40:59Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/41244722138 |
| 41074860005 | 0ec9331 | failure | main | push | 2026-10-30T14:48:09Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/41074860005 |
| 41074577751 | a3ea757 | failure | main | push | 2026-10-30T14:46:17Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/41074577751 |

#### model-failed-alert

| Run | SHA | Conclusão | Branch | Evento | Criada em | URL |
|---|---|---|---|---|---|---|
| 49542317022 | f513611 | success | main | schedule | 2026-12-15T12:41:14Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49542317022 |
| 49324774203 | f513611 | success | main | schedule | 2026-12-14T15:40:45Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49324774203 |
| 49188435762 | f513611 | success | main | schedule | 2026-12-14T00:57:37Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49188435762 |
| 49087955053 | f513611 | success | main | schedule | 2026-12-13T08:36:12Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49087955053 |
| 49017693218 | f513611 | success | main | schedule | 2026-12-12T19:41:47Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49017693218 |

#### Deploy to GitHub Pages

| Run | SHA | Conclusão | Branch | Evento | Criada em | URL |
|---|---|---|---|---|---|---|
| 49618577239 | d71e8a4 | success | main | push | 2026-12-15T18:44:26Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49618577239 |
| 44756565881 | f513611 | success | main | push | 2026-11-20T14:45:45Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/44756565881 |
| 42534985733 | 9181d0d | success | main | push | 2026-11-08T23:23:57Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42534985733 |
| 42406296309 | cfc7420 | success | main | push | 2026-11-07T19:27:25Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42406296309 |
| 42405119182 | 0f14f0b | success | main | push | 2026-11-07T19:13:00Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42405119182 |

#### Retenção A11Y (artifacts)

| Run | SHA | Conclusão | Branch | Evento | Criada em | URL |
|---|---|---|---|---|---|---|
| 49652343989 | c88b4af | success | feat/code-accessibility | push | 2026-12-15T21:31:07Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49652343989 |
| 49651996762 | 0541ead | success | feat/code-accessibility | push | 2026-12-15T21:29:26Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49651996762 |
| 49044946212 | 68fd5c6 | success | feat/code-accessibility | workflow_dispatch | 2026-12-13T00:18:50Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49044946212 |
| 49043612817 | 9a8adb3 | success | feat/code-accessibility | push | 2026-12-13T00:04:23Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49043612817 |
| 49039096857 | 7766b6d | success | feat/code-accessibility | push | 2026-12-12T23:15:49Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49039096857 |

#### worker

| Run | SHA | Conclusão | Branch | Evento | Criada em | URL |
|---|---|---|---|---|---|---|
| 45208593730 | 82b9e1b | success | feat/app-layout-redesign | push | 2026-11-23T15:44:29Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/45208593730 |
| 44910774077 | c04b6d7 | success | feat/app-layout-redesign | workflow_dispatch | 2026-11-21T13:49:26Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/44910774077 |
| 44793715704 | 23444f0 | success | feat/app-navigation-redesign | push | 2026-11-20T18:32:23Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/44793715704 |
| 42842050434 | 4539c5f | success | feat/app-navigation-redesign | push | 2026-11-10T15:13:10Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42842050434 |
| 42839132947 | 7633e36 | success | feat/app-navigation-redesign | push | 2026-11-10T14:56:02Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42839132947 |

#### pages-build-deployment (workflow interno)

| Run | SHA | Conclusão | Branch | Evento | Criada em | URL |
|---|---|---|---|---|---|---|
| 49618573702 | d71e8a4 | success | main | dynamic | 2026-12-15T18:44:25Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/49618573702 |
| 44756562686 | f513611 | success | main | dynamic | 2026-11-20T14:45:44Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/44756562686 |
| 42534985070 | 9181d0d | success | main | dynamic | 2026-11-08T23:23:57Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42534985070 |
| 42406296007 | cfc7420 | success | main | dynamic | 2026-11-07T19:27:25Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42406296007 |
| 42405118152 | 0f14f0b | success | main | dynamic | 2026-11-07T19:12:59Z | https://github.com/antvjpg/LIVRO-CAIXA/actions/runs/42405118152 |

### 4.3 Falhas e cancelamentos observados no snapshot

- C.O.D.E. E2E:
  - `49364508624` (SHA `72e48fb`): failure.
  - `49390339140` (SHA `5906ae2`): failure.
  - `49409725301` (SHA `e241674`): failure.
  - `49203931853` (SHA `c393343`): failure.
- eol-check:
  - `48081562287` (SHA `3652f99`): failure.
  - `46819832317` (SHA `f513611`): failure.
- Deploy Firestore Rules:
  - `41074860005` (SHA `0ec9331`): failure.
  - `41074577751` (SHA `a3ea757`): failure.
- C.O.D.E. A11Y canceladas no snapshot:
  - `49043892601` (SHA `65b1d42`), `49043700119` (SHA `8a39ef7`), `49043236918` (SHA `7560755`), `49041642079` (SHA `d95db82`).
- Repository sync (GitHub → GitLab) com conclusão `skipped`: `49430528189` (SHA `1184ca5`) e `49426612977` (SHA `bb4976a`).

## 5. Limitações deste inventário

- As runs foram consultadas com limite: 100 runs globais e 5 runs por workflow. Runs mais antigas não foram paginadas.
- O `gh run list` retorna apenas runs visíveis para a conta autenticada no repositório.
- A presença de um workflow no histórico não garante que ele ainda exista no checkout atual; é o caso dos workflows de sincronização.
- Status `success` de uma run de CI não substitui aprovação contratual do C.O.D.E.; o invariante no-PASS continua valendo.
