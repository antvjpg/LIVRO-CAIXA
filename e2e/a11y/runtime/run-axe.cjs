'use strict';

/* B7 (11/12/2026) — executor do runtime A11Y real (axe-core + Chromium).
 *
 * Uso:
 *   node e2e/a11y/runtime/run-axe.cjs --url http://127.0.0.1:8000/index.html \
 *     [--tags wcag2a,wcag2aa] [--json-out caminho.json] [--md-out caminho.md] [--fail-on-violations]
 *
 * Não roda no Termux (Playwright: Unsupported platform: android); a execução
 * real ocorre no CI ubuntu do workflow C.O.D.E. A11Y. Saída é estruturada e
 * minimizada; nunca declara PASS. Código de saída 0 somente com
 * executionStatus `completed`; qualquer outro estado sai 1. */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { runAlpha02 } = require('../caller.cjs');
const { createAxeAdapter, DEFAULT_TAGS } = require('../adapters/axe-adapter.cjs');
const { renderA11yReport } = require('../core/render-report.cjs');

function parseArgs(argv) {
  const args = { url: null, tags: null, jsonOut: null, mdOut: null, failOnViolations: false };
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    const next = argv[i + 1];
    if (item === '--url' && next) { args.url = next; i += 1; }
    else if (item === '--tags' && next) { args.tags = next.split(',').map((t) => t.trim()).filter(Boolean); i += 1; }
    else if (item === '--json-out' && next) { args.jsonOut = next; i += 1; }
    else if (item === '--md-out' && next) { args.mdOut = next; i += 1; }
    else if (item === '--fail-on-violations') { args.failOnViolations = true; }
    else if (item === '--help' || item === '-h') { args.help = true; }
    else throw new Error(`argumento desconhecido: ${item}`);
  }
  return args;
}

function buildRequest(url, tags) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('--url deve ser http(s)');
  if (parsed.username || parsed.password) throw new Error('--url não pode conter credenciais');
  parsed.search = '';
  parsed.hash = '';
  return {
    contractVersion: '1.0.0',
    requestId: `a11y-runtime-${Date.now()}`,
    execution: { runId: `local-${crypto.randomUUID()}`, runAttempt: 1, workflowId: 'local' },
    target: { kind: 'page', origin: parsed.origin, url: parsed.href },
    scenario: { id: 'axe-runtime' },
    viewport: { width: 1280, height: 800 },
    profile: { mode: 'public' },
    capability: { id: 'collectAccessibility' },
    ...(tags && tags.length ? { accessibilityScope: { tags } } : {}),
  };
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
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.url) {
    process.stdout.write('uso: node e2e/a11y/runtime/run-axe.cjs --url <http(s)://...> [--tags a,b] [--json-out arquivo] [--md-out arquivo]\n');
    return args.help ? 0 : 1;
  }
  const request = buildRequest(args.url, args.tags);
  const result = await runAlpha02(request, createAxeAdapter({ tags: args.tags || DEFAULT_TAGS }));
  const summary = resumo(result);
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  if (args.mdOut) {
    const relatorio = renderA11yReport({ request, result });
    fs.mkdirSync(path.dirname(path.resolve(args.mdOut)), { recursive: true });
    fs.writeFileSync(args.mdOut, `${relatorio.markdown}\n`, { mode: 0o600 });
  }
  if (args.jsonOut) {
    fs.mkdirSync(path.dirname(path.resolve(args.jsonOut)), { recursive: true });
    fs.writeFileSync(args.jsonOut, `${JSON.stringify(result, null, 2)}\n`, { mode: 0o600 });
  }
  if (result.executionStatus !== 'completed') return 1;
  if (args.failOnViolations && result.accessibility && result.accessibility.counts && result.accessibility.counts.violations > 0) return 1;
  return 0;
}

main()
  .then((code) => { process.exitCode = code; })
  .catch((error) => {
    process.stderr.write(`runtime A11Y falhou: ${error && error.message ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
