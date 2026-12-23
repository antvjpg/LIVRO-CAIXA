/* C.O.D.E. PERF/SIM — varredura de interações (variante CDP, Termux).
 *
 * Descobre os elementos interativos de todas as abas, classifica o risco,
 * aciona cada alvo com eventos reais (Input domain) e mede: duração do evento
 * (Event Timing), tempo somado das funções render*, long tasks e layout shift.
 * Somente relatório: não reprova por limite.
 *
 * Uso:
 *   node e2e/cdp/tools/interaction-sweep-cdp.mjs [--port 9222] [--url http://127.0.0.1:8000]
 *     [--max-targets 120] [--budget-min 30] [--tabs inicio,contas,...] [--only regex]
 *     [--dry-run] [--out dir]
 *
 * Pré-requisitos: app servido e Chromium com --remote-debugging-port.
 * Escopo: SOMENTE QA (conta local sem autenticação; estado em memória).
 */
import fs from 'fs';
import path from 'path';
import code from '../../api.cjs';

const { protocol, loadStandaloneClient } = code.cdp;
const { buildPlan, aggregateResults } = code.a11y.perf.core.interactionPlan;

const TABS_FALLBACK = ['inicio', 'contas', 'invest', 'pockets', 'cards', 'receivables', 'bills', 'goals', 'menu', 'dashboard', 'dash'];
const VIEWPORT = Object.freeze({ width: 390, height: 844 });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

function arg(nome, argv) {
  const i = argv.indexOf(`--${nome}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : null;
}
const temFlag = (nome, argv) => argv.includes(`--${nome}`);

const SEED = `(() => {
  const hoje = new Date().toISOString().slice(0, 10);
  banks = [{ id: 'b1', name: 'Banco QA', initial: 5000 }, { id: 'b2', name: 'Carteira QA', initial: 500 }];
  categories = [{ id: 'c1', name: 'Mercado', type: 'out' }, { id: 'c2', name: 'Salário', type: 'in' }, { id: 'c3', name: 'Transporte', type: 'out' }];
  entries = [
    { id: 'e1', type: 'out', amount: 120, date: hoje, bank: 'b1', category: 'c1', desc: 'Mercado QA' },
    { id: 'e2', type: 'in', amount: 3000, date: hoje, bank: 'b1', category: 'c2', desc: 'Salário QA' },
    { id: 'e3', type: 'out', amount: 45, date: hoje, bank: 'b2', category: 'c3', desc: 'Ônibus QA' },
    { id: 'e4', type: 'out', amount: 80, date: '2026-11-10', bank: 'b1', category: 'c1', desc: 'Mercado antigo' }
  ];
  investments = [
    { id: 'i1', name: 'Ativo QA', type: 'Ações', institution: 'Corretora QA', value: 2500, order: 0, createdAt: hoje },
    { id: 'i2', name: 'Tesouro QA', type: 'Tesouro', institution: 'Banco QA', value: 1500, dueDate: '2027-05-01', order: 1, createdAt: hoje }
  ];
  pockets = [{ id: 'p1', name: 'Reserva QA', initial: 1000, goal: 'Emergência', goalAmount: 5000, createdAt: hoje, order: 0 }];
  yieldsLog = [
    { id: 'y1', targetType: 'invest', targetId: 'i1', kind: 'rendimento', amount: 50, date: hoje, desc: 'Rendimento QA' },
    { id: 'y2', targetType: 'pocket', targetId: 'p1', kind: 'aporte', amount: 200, date: hoje, desc: 'Aporte QA' }
  ];
  try { render(); } catch (_) {}
  window.__sweepSeed = JSON.stringify({ banks, categories, entries, investments, pockets, yieldsLog });
  window.__sweepStorage = JSON.stringify(Object.fromEntries(Object.entries(localStorage)));
  return true;
})()`;

const RESTORE = `(() => {
  try {
    const s = JSON.parse(window.__sweepSeed || '{}');
    for (const k of ['banks', 'categories', 'entries', 'investments', 'pockets', 'yieldsLog']) {
      if (s[k] !== undefined) window.eval(k + ' = s[k]');
    }
  } catch (_) {}
  try {
    const st = JSON.parse(window.__sweepStorage || '{}');
    localStorage.clear();
    for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v);
  } catch (_) {}
  try { closeAllPanels(); } catch (_) {}
  try { render(); } catch (_) {}
  return true;
})()`;

const INSTALL = `(() => {
  window.__sweep = window.__sweep || { renders: [], longTasks: [], shifts: [], t0: 0, instalado: false };
  if (window.__sweep.instalado) return true;
  window.__sweep.instalado = true;
  for (const nome of Object.keys(window)) {
    if (!/^render[A-Z]/.test(nome) || typeof window[nome] !== 'function') continue;
    const orig = window[nome];
    window[nome] = function (...a) {
      const t = performance.now();
      try { return orig.apply(this, a); }
      finally { window.__sweep.renders.push({ name: nome, duration: performance.now() - t }); }
    };
  }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__sweep.longTasks.push({ startTime: e.startTime, duration: e.duration }); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__sweep.shifts.push({ startTime: e.startTime, value: e.value }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  return true;
})()`;

const ZERAR = `(() => { const s = window.__sweep; s.renders.length = 0; s.longTasks.length = 0; s.shifts.length = 0; s.t0 = performance.now(); return true; })()`;

const LER = `(() => {
  const s = window.__sweep; const t0 = s.t0;
  const eventos = performance.getEntriesByType('event').filter((e) => e.startTime >= t0);
  const cliques = eventos.filter((e) => e.name === 'click');
  const dur = cliques.length ? Math.max(...cliques.map((e) => e.duration)) : (eventos.length ? Math.max(...eventos.map((e) => e.duration)) : 0);
  const renderMs = s.renders.reduce((a, r) => a + r.duration, 0);
  const lt = s.longTasks.filter((e) => e.startTime >= t0);
  const ls = s.shifts.filter((e) => e.startTime >= t0).reduce((a, e) => a + e.value, 0);
  return {
    ms: +Math.max(dur, renderMs).toFixed(1),
    eventMs: +dur.toFixed(1),
    renderMs: +renderMs.toFixed(1),
    renders: s.renders.length,
    renderNames: [...new Set(s.renders.map((r) => r.name))].slice(0, 4),
    longTasks: lt.length,
    longTaskMs: +lt.reduce((a, e) => a + e.duration, 0).toFixed(1),
    layoutShift: +ls.toFixed(3)
  };
})()`;

const DESCOBERTA = (tab) => `(async () => {
  switchTab(${JSON.stringify(tab)});
  await new Promise((r) => setTimeout(r, 220));
  const view = document.querySelector('.tab-content.active');
  if (!view) return { tab: ${JSON.stringify(tab)}, alvos: [] };
  const visivel = (el) => {
    if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const seletor = (el) => {
    if (el.id && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) return '#' + CSS.escape(el.id);
    for (const attr of ['data-invest-view', 'data-profile-section', 'data-destination', 'data-menu-item', 'data-entry-details', 'data-invest-panel', 'data-drawer-action', 'data-icon', 'data-theme']) {
      const v = el.getAttribute(attr);
      if (v == null) continue;
      const sel = el.tagName.toLowerCase() + '[' + attr + '="' + CSS.escape(v) + '"]';
      if (document.querySelectorAll(sel).length === 1) return sel;
    }
    const aria = el.getAttribute('aria-label');
    if (aria) {
      const sel = el.tagName.toLowerCase() + '[aria-label="' + aria.replace(/"/g, '\\\\"') + '"]';
      if (document.querySelectorAll(sel).length === 1) return sel;
    }
    const partes = [];
    let n = el;
    while (n && n.nodeType === 1 && n !== document.body) {
      let s = n.tagName.toLowerCase();
      const pai = n.parentElement;
      if (!pai) break;
      const irmaos = [...pai.children].filter((c) => c.tagName === n.tagName);
      if (irmaos.length > 1) s += ':nth-of-type(' + (irmaos.indexOf(n) + 1) + ')';
      partes.unshift(s);
      n = pai;
    }
    return partes.join('>');
  };
  const candidatos = [...view.querySelectorAll('a[href],button,input,select,textarea,[role="button"],[tabindex]:not([tabindex="-1"])')]
    .filter((el) => el.tagName !== 'A' || String(el.getAttribute('href') || '').startsWith('#') || !el.getAttribute('href'))
    .filter(visivel);
  const alvos = candidatos.map((el) => ({
    tab: view.id, tabKey: ${JSON.stringify(tab)}, selector: seletor(el),
    tag: el.tagName.toLowerCase(), id: el.id || null, classes: String(el.className || '').slice(0, 80),
    type: el.getAttribute('type'), role: el.getAttribute('role'), href: el.getAttribute('href'),
    label: (el.getAttribute('aria-label') || el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 60),
    disabled: !!el.disabled, download: el.hasAttribute('download'),
    ariaPressed: el.getAttribute('aria-pressed'), ariaExpanded: el.getAttribute('aria-expanded'),
    ariaHasPopup: el.getAttribute('aria-haspopup'), ariaControls: el.getAttribute('aria-controls')
  }));
  return { tab: view.id, alvos };
})()`;

(async () => {
  const port = Number(arg('port', process.argv) || process.env.CDP_PORT || 9222);
  const base = (arg('url', process.argv) || process.env.APP_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
  const maxTargets = Number(arg('max-targets', process.argv) || 120);
  const budgetMin = Number(arg('budget-min', process.argv) || 30);
  const only = arg('only', process.argv);
  const dryRun = temFlag('dry-run', process.argv);
  const tabsFiltro = (arg('tabs', process.argv) || '').split(',').map((t) => t.trim()).filter(Boolean);

  const cdp = await loadStandaloneClient();
  /* No CI o Chromium pode subir logo depois do passo; tenta conectar por até 20s. */
  let client = null;
  let ultimoErro = null;
  for (let i = 0; i < 20 && !client; i += 1) {
    try { client = await cdp.connectCdp({ port }); }
    catch (e) { ultimoErro = e; await dormir(1000); }
  }
  if (!client) throw ultimoErro || new Error('CDP indisponível na porta ' + port);
  const iniciadoEm = Date.now();
  const resultados = [];
  try {
    await client.Page.enable();
    await client.Runtime.enable();
    await cdp.setViewport(client, { ...VIEWPORT, mobile: true });
    await cdp.navigateAndWait(client, `${base}/index.html`, { timeoutMs: 60000 });
    for (let i = 0; i < 60; i += 1) {
      const r = await protocol.evaluate(client, "typeof switchTab === 'function' && !!document.querySelector('.tab-content')");
      if (r.value === true) break;
      await dormir(250);
    }
    await protocol.evaluate(client, "document.getElementById('authOverlay')?.classList.add('hidden'); true");
    await protocol.evaluate(client, SEED);
    await dormir(300);
    await protocol.evaluate(client, INSTALL);

    /* Diálogos nativos (confirm/prompt/alert) são aceitos e registrados. */
    client.Page.javascriptDialogOpening(async () => {
      try { await client.Page.handleJavaScriptDialog({ accept: true }); } catch (_) {}
    });

    const tabsRaw = await protocol.evaluate(client, "typeof TAB_NAMES !== 'undefined' && Array.isArray(TAB_NAMES) ? TAB_NAMES.slice() : null");
    const tabs = (Array.isArray(tabsRaw.value) ? tabsRaw.value : TABS_FALLBACK).filter((t) => !tabsFiltro.length || tabsFiltro.includes(t));

    const descritores = [];
    const vistos = new Set();
    for (const tab of tabs) {
      const r = await protocol.evaluate(client, DESCOBERTA(tab), { awaitPromise: true });
      if (!r || r.error) { console.warn('descoberta falhou em', tab, r ? r.error : ''); continue; }
      if (vistos.has(r.value.tab)) continue;
      vistos.add(r.value.tab);
      descritores.push(...r.value.alvos);
    }
    const plano = buildPlan(descritores, { maxTargets });
    if (only) {
      const re = new RegExp(only, 'i');
      plano.alvos = plano.alvos.filter((a) => re.test(a.selector + ' ' + a.label));
    }
    if (dryRun) {
      for (const a of plano.alvos) console.log([a.tab, a.categoria, a.selector, a.label].join(' | '));
      console.log('total', plano.alvos.length, 'de', plano.resumo.total, JSON.stringify(plano.resumo.porCategoria));
      return;
    }

    for (const alvo of plano.alvos) {
      if (Date.now() - iniciadoEm > budgetMin * 60 * 1000) {
        resultados.push({ ...alvo, status: 'NOT RUN', motivo: 'orçamento de tempo esgotado' });
        continue;
      }
      const localizar = `(() => {
        const el = document.querySelector(${JSON.stringify(alvo.selector)});
        if (!el) return { found: false };
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect();
        return { found: true, x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`;
      let reg = { ...alvo };
      try {
        await protocol.evaluate(client, RESTORE);
        const atual = await protocol.evaluate(client, `(document.querySelector('.tab-content.active')?.id) || null`);
        if (atual.value !== alvo.tab) await protocol.evaluate(client, `switchTab(${JSON.stringify(alvo.tabKey)}); true`);
        await dormir(120);
        const pos = await protocol.evaluate(client, localizar);
        if (!pos.value || !pos.value.found) {
          resultados.push({ ...reg, status: 'NOT FOUND' });
          continue;
        }
        await protocol.evaluate(client, ZERAR);
        const { x, y } = pos.value;
        await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x, y });
        await client.Input.dispatchMouseEvent({ type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
        await client.Input.dispatchMouseEvent({ type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
        await dormir(350);
        const leitura = await protocol.evaluate(client, LER);
        resultados.push({ ...reg, status: 'MEASURED', ...(leitura.value || {}) });
      } catch (e) {
        resultados.push({ ...reg, status: 'ERROR', motivo: e && e.message ? e.message.slice(0, 120) : String(e) });
        await protocol.evaluate(client, RESTORE).catch(() => {});
      }
      if (alvo.categoria === 'PAINEL') {
        await protocol.evaluate(client, "try { closeAllPanels(); } catch (_) {} true").catch(() => {});
      }
    }
  } finally {
    try { await client.close(); } catch (e) { console.warn('[cdp] falha ao fechar cliente:', e.message); }
  }

  const agregado = aggregateResults(resultados);
  const relatorio = {
    schema: 'code-interaction-sweep-cdp/1.0',
    generatedAt: new Date().toISOString(),
    modo: 'report-only',
    duracaoMs: Date.now() - iniciadoEm,
    orcamentoMin: budgetMin,
    viewport: VIEWPORT,
    summary: agregado,
    porStatus: resultados.reduce((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {}),
    alvos: resultados,
  };
  const dir = cdp.artifactDir('interaction-sweep');
  fs.mkdirSync(dir, { recursive: true });
  const arquivo = path.join(dir, 'interaction-sweep-cdp.json');
  fs.writeFileSync(arquivo, JSON.stringify(relatorio, null, 2) + '\n');

  console.log(`varredura de interações (CDP) · viewport ${VIEWPORT.width}×${VIEWPORT.height}`);
  console.log(`alvos: ${agregado.total} · medidos: ${agregado.medidos} · não executados: ${agregado.naoExecutados}`);
  console.log(`p50 ${agregado.p50 ?? '-'}ms · p95 ${agregado.p95 ?? '-'}ms · máx ${agregado.max ?? '-'}ms`);
  console.log(`com long task: ${agregado.comLongTask} · com layout shift: ${agregado.comLayoutShift}`);
  console.log('--- top ofensores ---');
  for (const o of agregado.ofensores) console.log(`${String(o.ms).padStart(7)}ms  ${String(o.tab).padEnd(14)} ${String(o.categoria).padEnd(8)} ${o.selector}  ${o.renderMs ? '(render ' + o.renderMs + 'ms)' : ''}`);
  console.log(`artefato: ${path.relative(process.cwd(), arquivo)}`);
})().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
