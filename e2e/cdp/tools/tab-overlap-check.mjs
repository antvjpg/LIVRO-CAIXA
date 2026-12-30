/* C.O.D.E. CDP — verificação de sobreposição entre abas/páginas.
 *
 * Percorre todas as abas e confirma que exatamente uma página (`.tab-content`)
 * está visível por vez, que ela é a ativa e que nenhum par de páginas visíveis
 * se sobrepõe. Detecta o caso de uma página "repetida" fora da aba dela.
 *
 * Uso:
 *   node e2e/cdp/tools/tab-overlap-check.mjs [--port 9222] [--url http://127.0.0.1:8000] [--out dir]
 *
 * Pré-requisitos: app servido e Chromium com --remote-debugging-port.
 * Escopo: SOMENTE QA. Não altera arquivos de produção.
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import {
  connectCdp, cdpPort, appBaseUrl, artifactDir,
  setViewport, navigateAndWait, evalJs,
} from '../core/cdp-client.mjs';

const require = createRequire(import.meta.url);
const { analyzeTabState, summarizeTabStates } = require('../core/tab-overlap.cjs');

const VIEWPORT = Object.freeze({ width: 390, height: 844 });
const TAB_FALLBACK = ['inicio', 'contas', 'invest', 'pockets', 'cards', 'receivables', 'bills', 'goals', 'menu', 'dashboard', 'dash'];
/* Subpáginas do Menu: cada card troca a subview exibida. */
const MENU_STATES = [
  ['account', '[data-profile-section="account"]', '.menu-profile-subview:not([hidden]) .menu-profile-back'],
  ['preferences', '[data-profile-section="preferences"]', '.menu-profile-subview:not([hidden]) .menu-profile-back'],
  ['security', '[data-profile-section="security"]', '.menu-profile-subview:not([hidden]) .menu-profile-back'],
  ['reconciliation', '[data-profile-section="reconciliation"]', '.menu-profile-subview:not([hidden]) .menu-profile-back'],
  ['intelligence', '[data-profile-section="intelligence"]', '.menu-profile-subview:not([hidden]) .menu-profile-back'],
  ['lab', '[data-drawer-action="lab"]', '[data-labs-back]'],
  ['log', '[data-drawer-action="novoLog"]', '[data-log-back]'],
];

/* Elementos com [hidden] que continuam visíveis (display != none e com área). */
const LEAK_EXPRESSION = `(() => {
  const leaks = [];
  for (const el of document.querySelectorAll('[hidden]')) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (s.display !== 'none' && r.width > 0 && r.height > 0) {
      leaks.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '.' + String(el.className || '').split(' ').slice(0, 2).join('.') + ' display=' + s.display);
    }
  }
  return leaks;
})()`;
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function esperarPronto(client, timeoutMs = 20000) {
  const inicio = Date.now();
  while (Date.now() - inicio < timeoutMs) {
    const r = await evalJs(client, "typeof switchTab === 'function' && !!document.querySelector('.tab-content')");
    if (r && r.value === true) return true;
    await dormir(250);
  }
  throw new Error('app não ficou pronto (switchTab ausente)');
}

function stateExpression(tab) {
  return `(async () => {
    switchTab(${JSON.stringify(tab)});
    await new Promise((r) => setTimeout(r, 180));
    const views = [...document.querySelectorAll('.tab-content')].map((v) => {
      const s = getComputedStyle(v);
      const r = v.getBoundingClientRect();
      return {
        id: v.id,
        active: v.classList.contains('active'),
        display: s.display,
        visibility: s.visibility,
        opacity: Number(s.opacity),
        rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height },
      };
    });
    return { tab: ${JSON.stringify(tab)}, views };
  })()`;
}

(async () => {
  const client = await connectCdp({ port: cdpPort() });
  try {
    await client.Page.enable();
    await client.Runtime.enable();
    await setViewport(client, VIEWPORT);
    await navigateAndWait(client, `${appBaseUrl()}/index.html`, { timeoutMs: 60000 });
    await esperarPronto(client);
    await evalJs(client, "document.getElementById('authOverlay')?.classList.add('hidden'); true");

    const tabsRaw = await evalJs(client, "typeof TAB_NAMES !== 'undefined' && Array.isArray(TAB_NAMES) ? TAB_NAMES.slice() : null");
    const tabs = Array.isArray(tabsRaw.value) && tabsRaw.value.length ? tabsRaw.value : TAB_FALLBACK;

    const estados = [];
    const vistos = new Set();
    for (const tab of tabs) {
      const r = await evalJs(client, stateExpression(tab));
      if (!r || r.error) throw new Error(`medição falhou em ${tab}: ${r ? r.error : 'sem resposta'}`);
      const estado = analyzeTabState(r.value);
      const chave = estado.active.join(',') || tab;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      estados.push(estado);
    }

    /* Vazamento em subpáginas do Menu: [hidden] que continua visível. */
    await evalJs(client, "switchTab('menu'); true");
    await dormir(200);
    const menuEstados = [];
    for (const [name, openSel, backSel] of MENU_STATES) {
      await evalJs(client, `document.querySelector(${JSON.stringify(openSel)})?.click(); true`);
      await dormir(200);
      const leaksRaw = await evalJs(client, LEAK_EXPRESSION);
      const leaks = Array.isArray(leaksRaw.value) ? leaksRaw.value : [];
      menuEstados.push({
        tab: 'menu:' + name,
        active: [],
        visible: [],
        overlaps: [],
        problems: leaks.map((l) => 'elemento [hidden] visível: ' + l),
        status: leaks.length ? 'FAIL' : 'PASS',
      });
      await evalJs(client, `document.querySelector(${JSON.stringify(backSel)})?.click(); true`);
      await dormir(200);
    }

    const resumoTabs = summarizeTabStates(estados);
    const resumoMenu = summarizeTabStates(menuEstados);
    const resumo = {
      total: resumoTabs.total + resumoMenu.total,
      passed: resumoTabs.passed + resumoMenu.passed,
      failed: resumoTabs.failed + resumoMenu.failed,
      status: resumoTabs.status === 'PASS' && resumoMenu.status === 'PASS' ? 'PASS' : 'FAIL',
      failedTabs: [...resumoTabs.failedTabs, ...resumoMenu.failedTabs],
    };
    const relatorio = {
      schema: 'code-cdp-tab-overlap/1.0',
      generatedAt: new Date().toISOString(),
      url: appBaseUrl(),
      viewport: VIEWPORT,
      summary: resumo,
      states: estados,
      menuStates: menuEstados,
    };
    const dir = artifactDir('tab-overlap');
    fs.mkdirSync(dir, { recursive: true });
    const arquivo = path.join(dir, 'tab-overlap.json');
    fs.writeFileSync(arquivo, JSON.stringify(relatorio, null, 2) + '\n');

    console.log(`sobreposição de abas · viewport ${VIEWPORT.width}px`);
    console.log('alvo'.padEnd(16), 'ativa'.padEnd(16), 'visíveis'.padEnd(16), 'status');
    for (const e of estados) {
      console.log(String(e.tab).padEnd(16), String(e.active.join(',') || '—').padEnd(16), String(e.visible.join(',') || '—').padEnd(16), e.status);
      for (const p of e.problems) console.log('  ! ' + p);
    }
    console.log('--- subpáginas do Menu (vazamento de [hidden]) ---');
    for (const e of menuEstados) {
      console.log(String(e.tab).padEnd(22), e.status);
      for (const p of e.problems) console.log('  ! ' + p);
    }
    console.log(`resultado: ${resumo.status} (${resumo.passed}/${resumo.total} alvos conformes)`);
    console.log(`artefato: ${path.relative(process.cwd(), arquivo)}`);
    if (resumo.status !== 'PASS') process.exitCode = 1;
  } finally {
    try { await client.close(); } catch (e) { console.warn('[cdp] falha ao fechar cliente:', e.message); }
  }
})().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
