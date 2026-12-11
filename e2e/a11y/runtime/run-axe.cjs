'use strict';

/* B7 (11/12/2026) — CLI do runtime A11Y real (axe-core + Chromium).
 *
 * Uso:
 *   node e2e/a11y/runtime/run-axe.cjs --url http://127.0.0.1:8000/index.html \
 *     [--tags wcag2a,wcag2aa] [--json-out caminho.json] [--md-out caminho.md] \
 *     [--fail-on-violations] [--store]
 *
 * Não roda no Termux (Playwright: Unsupported platform: android); a execução
 * real ocorre no CI ubuntu. Saída estruturada e minimizada; nunca declara PASS.
 * Código de saída 0 somente com executionStatus `completed`, sem falha de
 * limpeza e, com --fail-on-violations, sem violações. */

const fs = require('node:fs');
const path = require('node:path');
const { runAxe, toRuntimeRecord } = require('./axe-runner.cjs');
const { renderA11yReport } = require('../core/render-report.cjs');
const { storeRunArtifacts } = require('./artifact-store.cjs');

function parseArgs(argv) {
  const args = { url: null, tags: null, jsonOut: null, mdOut: null, failOnViolations: false, store: false };
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    const next = argv[i + 1];
    if (item === '--url' && next) { args.url = next; i += 1; }
    else if (item === '--tags' && next) { args.tags = next.split(',').map((t) => t.trim()).filter(Boolean); i += 1; }
    else if (item === '--json-out' && next) { args.jsonOut = next; i += 1; }
    else if (item === '--md-out' && next) { args.mdOut = next; i += 1; }
    else if (item === '--fail-on-violations') { args.failOnViolations = true; }
    else if (item === '--store') { args.store = true; }
    else if (item === '--help' || item === '-h') { args.help = true; }
    else throw new Error(`argumento desconhecido: ${item}`);
  }
  return args;
}

function resumo(result) {
  const a = result.accessibility || {};
  return {
    executionStatus: result.executionStatus,
    accessibilityState: a.state ?? null,
    counts: a.counts ?? null,
    violations: (a.violations || []).map((v) => `${v.id}${v.impact ? `:${v.impact}` : ''}(${v.count})`),
    operationError: result.operationError
      ? { name: result.operationError.name, code: result.operationError.code, message: result.operationError.message }
      : null,
    cleanupWarning: result.cleanupWarning ?? null,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.url) {
    process.stdout.write('uso: node e2e/a11y/runtime/run-axe.cjs --url <http(s)://...> [--tags a,b] [--json-out arquivo] [--md-out arquivo] [--fail-on-violations] [--store]\n');
    return args.help ? 0 : 1;
  }

  const execucao = await runAxe({ url: args.url, tags: args.tags });
  if (execucao.error && execucao.result === null) {
    process.stderr.write(`runtime A11Y falhou: ${execucao.error.message || String(execucao.error)}\n`);
  }
  if (execucao.cleanup.state !== 'released') {
    process.stderr.write(`limpeza do runtime A11Y não confirmada: ${JSON.stringify(execucao.cleanup)}\n`);
  }
  if (execucao.result === null) return 1;

  const result = execucao.result;
  const runId = execucao.request.execution.runId;
  const record = args.jsonOut || args.store ? toRuntimeRecord(execucao.request, result) : null;
  process.stdout.write(`${JSON.stringify(resumo(result), null, 2)}\n`);
  if (args.mdOut) {
    const relatorio = renderA11yReport({ request: execucao.request, result });
    fs.mkdirSync(path.dirname(path.resolve(args.mdOut)), { recursive: true });
    fs.writeFileSync(args.mdOut, `${relatorio.markdown}\n`, { mode: 0o600 });
  }
  if (args.store) {
    const baseDir = path.join(path.resolve(__dirname, '..', '..', '..'), 'e2e', '.artifacts', 'a11y');
    storeRunArtifacts({ baseDir, runId, record, result });
    process.stdout.write(`evidência armazenada: e2e/.artifacts/a11y/${runId}\n`);
  }
  if (args.jsonOut) {
    fs.mkdirSync(path.dirname(path.resolve(args.jsonOut)), { recursive: true });
    fs.writeFileSync(args.jsonOut, `${JSON.stringify(record, null, 2)}\n`, { mode: 0o600 });
  }
  if (result.executionStatus !== 'completed') return 1;
  if (execucao.cleanup.state !== 'released') return 1;
  if (args.failOnViolations && result.accessibility && result.accessibility.counts && result.accessibility.counts.violations > 0) return 1;
  return 0;
}

main()
  .then((code) => { process.exitCode = code; })
  .catch((error) => {
    process.stderr.write(`runtime A11Y falhou: ${error && error.message ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
