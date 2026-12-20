'use strict';

/* B7 (11/12/2026) — CLI do runtime A11Y real (axe-core + Chromium).
 *
 * Uso:
 *   node e2e/a11y/runtime/run-axe.cjs --url http://127.0.0.1:8000/index.html \
 *     [--tags wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa] [--json-out caminho.json] [--md-out caminho.md] \
 *     [--diagnostic-out arquivo.json] [--fail-on-violations] [--store]
 *
 * Não roda no Termux (Playwright: Unsupported platform: android); a execução
 * real ocorre no CI ubuntu. Saída estruturada e minimizada; nunca declara PASS.
 * Código de saída 0 somente com executionStatus `completed`, sem falha de
 * limpeza e, com --fail-on-violations, sem violações. */

const fs = require('node:fs');
const path = require('node:path');
const a11y = require('../../api.cjs').a11y;
const { runAxe, toRuntimeRecord } = a11y.runtime.axeRunner;
const { renderA11yReport } = a11y.core.renderReport;
const { storeRunArtifacts } = a11y.runtime.artifactStore;
const { serializeA11yRecord } = require('../core/record.cjs');

/* F10: em falha de launch o runAxe devolve cleanup null de propósito (nenhum
 * release é fabricado). O CLI precisa tratar o null sem desreferenciá-lo. */
function cleanupReleased(cleanup) {
  return cleanup !== null && cleanup !== undefined && cleanup.state === 'released';
}

function cleanupDetail(cleanup) {
  return cleanup === null || cleanup === undefined ? 'runtime não iniciado' : JSON.stringify(cleanup);
}

/* F03: o --json-out grava o record canônico validado pelo serializer
 * (shape + re-sanitização), nunca um JSON.stringify direto do record. */
function serializeJsonOut(record) {
  return `${JSON.stringify(JSON.parse(serializeA11yRecord(record)), null, 2)}\n`;
}

function parseArgs(argv) {
  const args = { url: null, tags: null, jsonOut: null, mdOut: null, diagnosticOut: null, failOnViolations: false, store: false };
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    const next = argv[i + 1];
    const requireValue = () => {
      if (typeof next !== 'string' || next === '' || next.startsWith('--')) throw new Error(`argumento exige valor: ${item}`);
      return next;
    };
    if (item === '--url') { args.url = requireValue(); i += 1; }
    else if (item === '--tags') {
      const tags = requireValue().split(',').map((tag) => tag.trim()).filter(Boolean);
      if (!tags.length) throw new Error('argumento exige ao menos uma tag: --tags');
      args.tags = tags; i += 1;
    }
    else if (item === '--json-out') { args.jsonOut = requireValue(); i += 1; }
    else if (item === '--md-out') { args.mdOut = requireValue(); i += 1; }
    else if (item === '--diagnostic-out') { args.diagnosticOut = requireValue(); i += 1; }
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
    process.stdout.write('uso: node e2e/a11y/runtime/run-axe.cjs --url <http(s)://...> [--tags a,b] [--json-out arquivo] [--md-out arquivo] [--diagnostic-out arquivo.json] [--fail-on-violations] [--store]\n');
    return args.help ? 0 : 1;
  }

  const diagnosticos = [];
  const execucao = await runAxe({
    url: args.url,
    tags: args.tags,
    onDiagnostic: (findings) => {
      diagnosticos.push(...findings);
      process.stdout.write('[A11Y][FINDINGS] ' + JSON.stringify(findings) + '\n');
    },
  });
  if (execucao.error && execucao.result === null) {
    process.stderr.write(`runtime A11Y falhou: ${execucao.error.message || String(execucao.error)}\n`);
  }
  if (!cleanupReleased(execucao.cleanup)) {
    process.stderr.write(`limpeza do runtime A11Y não confirmada: ${cleanupDetail(execucao.cleanup)}\n`);
  }
  if (execucao.result === null) return 1;

  const result = execucao.result;
  const runId = execucao.request.execution.runId;
  const record = args.jsonOut || args.store ? toRuntimeRecord(execucao.request, result) : null;
  process.stdout.write(`${JSON.stringify(resumo(result), null, 2)}\n`);
  if (args.diagnosticOut) {
    fs.mkdirSync(path.dirname(path.resolve(args.diagnosticOut)), { recursive: true });
    fs.writeFileSync(args.diagnosticOut, `${JSON.stringify({ schema: 'code-a11y-findings/1.0', scans: [{ state: 'public-document', findings: diagnosticos }] }, null, 2)}\n`, { mode: 0o600 });
  }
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
    fs.writeFileSync(args.jsonOut, serializeJsonOut(record), { mode: 0o600 });
  }
  if (result.executionStatus !== 'completed') return 1;
  if (!cleanupReleased(execucao.cleanup)) return 1;
  if (args.failOnViolations && result.accessibility && result.accessibility.counts && result.accessibility.counts.violations > 0) return 1;
  return 0;
}

if (require.main === module) {
  main()
    .then((code) => { process.exitCode = code; })
    .catch((error) => {
      process.stderr.write(`runtime A11Y falhou: ${error && error.message ? error.message : String(error)}\n`);
      process.exitCode = 1;
    });
}

module.exports = { parseArgs, resumo, cleanupReleased, cleanupDetail, serializeJsonOut };
