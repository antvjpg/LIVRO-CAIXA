#!/usr/bin/env node
'use strict';

/* Matriz de contraste por tema via Chromium + CDP (Termux).
 * Diagnóstico local; não substitui a execução oficial da B7 no CI.
 *
 * Uso:
 *   node e2e/a11y/tools/theme-contrast-cdp.cjs --url http://127.0.0.1:8000/index.html \
 *     [--port 9222] [--tabs inicio,pockets,caixa,invest,menu] [--width 1280] [--out arquivo.json]
 */

const fs = require('node:fs');
const path = require('node:path');
const CDP = require('chrome-remote-interface');
const {
  THEMES, CONTRAST_RULE_TAGS, THEME_SCAN_VIEWPORT, classifyContrast, summarizeThemeScans,
} = require('../runtime/theme-matrix.cjs');

const AXE_SOURCE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const VIEW_BY_TAB = { inicio: 'viewInicio', pockets: 'viewPockets', caixa: 'viewContas', contas: 'viewContas', invest: 'viewInvest', menu: 'viewMenu', dash: 'viewDash', dashboard: 'viewDashboard', cards: 'viewCards', receivables: 'viewReceivables', bills: 'viewBills', goals: 'viewGoals' };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseArgs(argv) {
  const out = { url: null, port: 9222, tabs: Object.keys(VIEW_BY_TAB), width: THEME_SCAN_VIEWPORT, tags: [...CONTRAST_RULE_TAGS], out: 'e2e/.artifacts/a11y/temas-local.json' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const value = argv[i + 1];
    if (arg === '--url') { out.url = value; i += 1; }
    else if (arg === '--port') { out.port = Number(value); i += 1; }
    else if (arg === '--tabs') { out.tabs = String(value).split(',').map((v) => v.trim()).filter(Boolean); i += 1; }
    else if (arg === '--width') { out.width = Number(value); i += 1; }
    else if (arg === '--tags') { out.tags = String(value).split(',').map((v) => v.trim()).filter(Boolean); i += 1; }
    else if (arg === '--out') { out.out = value; i += 1; }
    else if (arg === '--help' || arg === '-h') { console.log('uso: --url <url> [--port 9222] [--tabs a,b] [--width 1280] [--tags wcag2a,...] [--out arquivo.json]'); process.exit(0); }
    else throw new Error(`argumento desconhecido: ${arg}`);
  }
  if (!out.url) throw new Error('--url é obrigatório');
  if (!out.tags.length) throw new Error('--tags não pode ser vazio');
  for (const tab of out.tabs) if (!VIEW_BY_TAB[tab]) throw new Error(`aba desconhecida: ${tab}`);
  return out;
}

(async () => {
  const args = parseArgs(process.argv.slice(2));
  const client = await CDP({ port: args.port });
  const { Page, Runtime, Emulation } = client;
  await Page.enable();
  await Runtime.enable();
  const evaluate = async (expression, awaitPromise = false) => {
    const response = await Runtime.evaluate({ expression, awaitPromise, returnByValue: true, timeout: 60000 });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
    return response.result.value;
  };

  try {
    await Emulation.setDeviceMetricsOverride({ width: args.width, height: 800, deviceScaleFactor: 1, mobile: false });
    const loaded = Page.loadEventFired();
    await Page.navigate({ url: args.url });
    await loaded;
    await sleep(2500);
    await evaluate("document.getElementById('authOverlay')?.classList.add('hidden')");
    await evaluate(AXE_SOURCE);

    const scans = [];
    for (const tab of args.tabs) {
      const activated = await evaluate(`(() => { try { if (typeof window.switchTab === 'function') { window.switchTab(${JSON.stringify(tab)}); return 'switchTab'; } } catch (error) {} return null; })()`);
      if (!activated) {
        await evaluate(`(() => {
          document.querySelectorAll('.tab-content').forEach((view) => view.classList.remove('active'));
          document.getElementById(${JSON.stringify(VIEW_BY_TAB[tab])})?.classList.add('active');
          document.body.dataset.tab = ${JSON.stringify(tab)};
          return true;
        })()`);
      }
      await sleep(400);
      for (const theme of THEMES) {
        await evaluate(`(() => { document.body.classList.toggle('dark-mode', ${theme.dark}); document.body.dataset.lightTheme='${theme.id}'; document.body.dataset.darkTheme='${theme.id}'; return true; })()`);
        await sleep(150);
        const result = await evaluate(`axe.run(document, { runOnly: { type: 'tag', values: ${JSON.stringify(args.tags)} } }).then((r) => ({
          violations: r.violations.filter((v) => v.id === 'color-contrast').map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length, targets: v.nodes.map((n) => n.target.join(' ')).slice(0, 20) })),
          incomplete: r.incomplete.reduce((acc, v) => acc + v.nodes.length, 0),
          passes: r.passes.reduce((acc, v) => acc + v.nodes.length, 0)
        }))`, true);
        const counts = { violations: result.violations.length, incomplete: result.incomplete, passes: result.passes };
        scans.push({ theme: theme.key, tab, counts, classification: classifyContrast(counts), violations: result.violations });
      }
    }

    const output = {
      schema: 'code-a11y-theme-matrix-local/1.0',
      generatedAt: new Date().toISOString(),
      url: args.url,
      viewport: args.width,
      tags: args.tags,
      summary: summarizeThemeScans(scans),
      scans,
    };
    const target = path.resolve(process.cwd(), args.out);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(output, null, 2) + '\n');
    console.log(`matriz de temas: ${scans.length} varreduras; estados com violação: ${output.summary.statesWithViolations}`);
    console.log(`artefato: ${path.relative(process.cwd(), target)}`);
  } finally {
    await client.close();
  }
})().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exit(1);
});
