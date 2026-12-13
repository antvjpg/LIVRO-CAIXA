#!/usr/bin/env node
'use strict';

/* C.O.D.E. PERF — runner local com Chromium + CDP.
 *
 * Sobe o app num servidor estático somente leitura, abre o Chromium do
 * sistema (Termux) via Playwright, cria uma CDPSession e executa o contrato
 * PERF com o adapter CDP real. Grava o resultado JSON em e2e/.artifacts/.
 *
 * Uso:
 *   node e2e/a11y/performance/tools/perf-run.cjs
 *   node e2e/a11y/performance/tools/perf-run.cjs --path / --dims component,animation,paint
 *   node e2e/a11y/performance/tools/perf-run.cjs --reduced-motion reduce
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const { withPlatform, PLATAFORMA_HOST, resolveChromiumExecutable, launchOptions } = require('../../../cdp/core/browser-launch.cjs');
const { startStaticServer } = require('../../../cdp/core/static-server.cjs');
const { findRepoRoot } = require('../../../cdp/core/repo-root.cjs');
const { chromium } = withPlatform(PLATAFORMA_HOST, () => require('@playwright/test'));
const { runPerfAlpha01 } = require('../caller.cjs');
const { createCdpPerfAdapter } = require('../adapters/cdp-perf-adapter.cjs');
const { PERFORMANCE_DIMENSIONS } = require('../core/request-contract.cjs');

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function parseDimensions(raw) {
  if (!raw) return undefined;
  const list = raw.split(',').map((item) => item.trim()).filter(Boolean);
  if (list.length === 0) return undefined;
  for (const dimension of list) {
    if (!PERFORMANCE_DIMENSIONS.includes(dimension)) {
      throw new Error(`dimensão inválida: ${dimension} (aceitas: ${PERFORMANCE_DIMENSIONS.join(', ')})`);
    }
  }
  return list;
}

function buildRequest({ baseUrl, pathname, dimensions, reducedMotion, cpuThrottle }) {
  const url = new URL(pathname || '/', baseUrl);
  if (url.search || url.hash) throw new Error('--path não pode conter query string ou fragmento');
  const request = {
    contractVersion: '1.0.0',
    requestId: crypto.randomUUID(),
    execution: { runId: `local-${crypto.randomUUID()}`, runAttempt: 1, workflowId: 'perf-local' },
    target: { kind: 'page', origin: new URL(baseUrl).origin, url: url.href },
    scenario: { id: 'cdp-local-run' },
    viewport: { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true, orientation: 'portrait' },
    profile: { mode: 'public' },
    capability: { id: 'cdp' },
  };
  if (dimensions) request.performanceScope = { dimensions };
  if (reducedMotion || cpuThrottle) {
    request.configuration = { values: {} };
    if (reducedMotion) request.configuration.values.reducedMotion = reducedMotion;
    if (cpuThrottle) request.configuration.values.cpuThrottlingRate = Number(cpuThrottle);
  }
  return request;
}

function printSummary(result, file) {
  const lines = [];
  lines.push(`executionStatus: ${result.executionStatus}`);
  if (result.operationError) lines.push(`operationError: ${result.operationError.name}`);
  const performance = result.performance;
  if (performance) {
    if (performance.component && Array.isArray(performance.component.measures)) {
      const top = performance.component.measures.slice(0, 5)
        .map((measure) => `${measure.name}=${measure.duration}ms`);
      lines.push(`top medidas: ${top.join(', ')}`);
    }
    if (performance.component && Array.isArray(performance.component.longTasks)) {
      lines.push(`long tasks: ${performance.component.longTasks.length}`);
    }
    if (performance.animation) {
      lines.push(`frames perdidos: ${performance.animation.summary.withJank} (máx por intervalo: ${performance.animation.summary.maxDroppedFrames})`);
    }
    if (performance.paint && performance.paint.vitals) {
      const vitals = performance.paint.vitals;
      lines.push(`vitals: TTFB=${vitals.ttfbMs}ms FCP=${vitals.fcpMs}ms LCP=${vitals.lcpMs}ms CLS=${vitals.cls} INP=${vitals.inpMs}ms`);
    }
    if (performance.meta) lines.push(`notas: ${performance.meta.notes.length ? performance.meta.notes.join(' | ') : 'nenhuma'}`);
  }
  lines.push(`artefato: ${file}`);
  console.log(lines.join('\n'));
}

async function main() {
  const root = findRepoRoot(process.cwd());
  const dimensions = parseDimensions(arg('dims', null));
  const reducedMotion = arg('reduced-motion', null);
  const server = await startStaticServer({ rootDir: root });
  let browser = null;
  try {
    browser = await chromium.launch(launchOptions(resolveChromiumExecutable()));
    const context = await browser.newContext();
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    const request = buildRequest({ baseUrl: server.url, pathname: arg('path', '/'), dimensions, reducedMotion, cpuThrottle: arg('cpu-throttle', null) });
    const result = await runPerfAlpha01(request, createCdpPerfAdapter({ session }));

    const outDir = path.resolve(arg('out', path.join(root, 'e2e', '.artifacts', 'performance')));
    fs.mkdirSync(outDir, { recursive: true });
    const file = path.join(outDir, `perf-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(file, JSON.stringify(result, null, 2));
    printSummary(result, file);
    process.exitCode = result.executionStatus === 'failed' || result.executionStatus === 'rejected' ? 1 : 0;
  } finally {
    if (browser) {
      try { await browser.close(); } catch (e) { console.warn('[perf] falha ao fechar navegador:', e.message); }
    }
    await server.close();
  }
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
