#!/usr/bin/env node
/* C.O.D.E. A11Y — sonda runtime de Reduced Motion.
 * Executa no navegador real com conta QA efêmera, mede os efeitos do relatório
 * e grava JSON sanitizado. O preview é recebido por PREVIEW_URL; nenhum token
 * ou credencial é embutido no repositório.
 *
 * Uso: PREVIEW_URL='https://...' node e2e/a11y/tools/rm-audit.mjs [saida.json]
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const require = createRequire(import.meta.url);
const requireRepo = createRequire(path.join(ROOT, 'package.json'));
const { withPlatform, PLATAFORMA_HOST, resolveChromiumExecutable, launchOptions } = require(path.join(ROOT, 'e2e/cdp/core/browser-launch.cjs'));
const protocolo = require(path.join(ROOT, 'e2e/cdp/core/cdp-protocol.cjs'));
const qa = require(path.join(ROOT, 'e2e/cdp/core/qa-session.cjs'));
const app = require(path.join(ROOT, 'e2e/helpers/app.cjs'));
const { chromium } = withPlatform(PLATAFORMA_HOST, () => requireRepo('@playwright/test'));

const PREVIEW = process.env.PREVIEW_URL;
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'e2e', '.artifacts', 'reduced-motion', 'runtime.json'));
if (!PREVIEW) {
  console.error('BLOCKED: defina PREVIEW_URL com a URL autorizada do preview.');
  process.exit(2);
}
const VIEWPORT = { width: 1280, height: 649 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const identity = qa.generateIdentity();
const report = { schema: 1, generatedAt: new Date().toISOString(), environment: { viewport: VIEWPORT, browser: null }, auth: null, items: {}, cleanup: null, harnessFailure: null };
let browser = null;
let session = null;
let page = null;
let createdByCode = false;
let loggedIn = false;

const evaluate = async (expr) => {
  const r = await protocolo.evaluate(session, expr);
  if (r.error) throw new Error(r.error);
  return r.value;
};
const waitFor = async (expr, timeoutMs = 45_000) => {
  const limit = Date.now() + timeoutMs;
  for (;;) {
    const r = await protocolo.evaluate(session, expr);
    if (r.error) throw new Error(r.error);
    if (r.value) return r.value;
    if (Date.now() > limit) throw new Error(`timeout aguardando condição: ${expr.slice(0, 120)}`);
    await sleep(300);
  }
};
const HOOK = `(() => {
  if (window.__rmAuditHook) return;
  window.__rmAuditHook = true;
  window.__ev = [];
  const lab = (e) => e && e.target && e.target.nodeType === 1
    ? e.target.tagName.toLowerCase() + (e.target.id ? '#' + e.target.id : '') + (typeof e.target.className === 'string' && e.target.className.trim() ? '.' + e.target.className.trim().split(/\\s+/)[0] : '')
    : null;
  for (const t of ['transitionrun','transitionend','transitioncancel','animationstart','animationend','animationcancel']) {
    document.addEventListener(t, (e) => window.__ev.push({ t, el: lab(e), p: e.propertyName || e.animationName || null, elapsed: typeof e.elapsedTime === 'number' ? e.elapsedTime : null }), true);
  }
})();`;
const recentEvents = () => evaluate('window.__ev.slice()');
const resetEvents = () => evaluate('window.__ev = []');
const closePanels = () => evaluate("(() => { try { window.closeAllPanels && window.closeAllPanels(); return true; } catch(e) { return false; } })()");
const switchTab = async (tab) => {
  await evaluate(`(() => { try { window.switchTab(${JSON.stringify(tab)}); return true; } catch (e) { return false; } })()`);
  await sleep(600);
};

const CHART_FUNCTIONAL = (canvasId) => `(async () => {
  const canvas = document.getElementById(${JSON.stringify(canvasId)});
  const chart = canvas && window.Chart && Chart.getChart ? Chart.getChart(canvas) : null;
  if (!chart) return { status: 'no-instance' };
  const ds = chart.data.datasets.find(d => Array.isArray(d.data) && d.data.length);
  if (!ds) return { status: 'no-data' };
  const original = ds.data[0];
  const numeric = typeof original === 'number' ? original : Number(original);
  if (!Number.isFinite(numeric)) return { status: 'non-numeric' };
  const meta = () => { const m = chart.getDatasetMeta(0)?.data?.[0]; return m ? { x: m.x, y: m.y } : null; };
  const samples = [];
  const started = performance.now();
  const prevAnim = chart.options.animation;
  const prevOnProgress = prevAnim && typeof prevAnim === 'object' ? prevAnim.onProgress : null;
  if (prevAnim !== false) {
    chart.options.animation = Object.assign({}, typeof prevAnim === 'object' ? prevAnim : {}, {
      onProgress: (ctx) => { samples.push(Math.round(performance.now() - started)); if (typeof prevOnProgress === 'function') prevOnProgress(ctx); },
    });
  }
  ds.data[0] = numeric + 1;
  chart.update();
  await new Promise(r => setTimeout(r, 1800));
  const animatedFinal = meta();
  ds.data[0] = numeric;
  chart.update('none');
  ds.data[0] = numeric + 1;
  chart.update('none');
  const noAnimationFinal = meta();
  const finalEqual = !!animatedFinal && !!noAnimationFinal && Math.abs(animatedFinal.x - noAnimationFinal.x) < 0.01 && Math.abs(animatedFinal.y - noAnimationFinal.y) < 0.01;
  ds.data[0] = original;
  chart.update('none');
  chart.options.animation = prevAnim;
  return { status: samples.length ? 'ACHADO' : 'INCONCLUSIVO', animationDuration: prevAnim?.duration ?? null, sampleCount: samples.length, spanMs: samples.length ? samples[samples.length - 1] - samples[0] : 0, finalEqual };
})()`;

const STYLE_SNAPSHOT = (selector) => `(() => {
  const el = document.querySelector(${JSON.stringify(selector)});
  if (!el) return null;
  const c = getComputedStyle(el);
  return {
    opacity: c.opacity, backgroundColor: c.backgroundColor, color: c.color,
    borderTopColor: c.borderTopColor, borderRightColor: c.borderRightColor,
    borderBottomColor: c.borderBottomColor, borderLeftColor: c.borderLeftColor,
    transform: c.transform, tp: c.transitionProperty, td: c.transitionDuration,
    running: document.getAnimations({ subtree: true }).filter(a => a.effect && a.effect.target === el).map(a => ({ kind: a.constructor && a.constructor.name, prop: a.transitionProperty || a.animationName || null, state: a.playState })),
  };
})()`;

const sample = async (selector, trigger, durationMs = 350) => {
  await resetEvents();
  const before = await evaluate(STYLE_SNAPSHOT(selector));
  const triggered = await trigger();
  await sleep(durationMs);
  return { triggered, before, after: await evaluate(STYLE_SNAPSHOT(selector)), events: await recentEvents() };
};

try {
  browser = await chromium.launch(launchOptions(resolveChromiumExecutable()));
  const context = await browser.newContext({ viewport: VIEWPORT, locale: 'pt-BR' });
  page = await context.newPage();
  const dialogs = [];
  const consoleErrors = [];
  page.on('dialog', async (dialog) => {
    dialogs.push({ type: dialog.type(), message: dialog.message().slice(0, 200) });
    await dialog.dismiss().catch(() => {});
  });
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300));
  });
  session = await context.newCDPSession(page);
  await session.send('Runtime.enable');
  await session.send('Page.enable');
  await protocolo.navigateAndWait(session, PREVIEW, { timeoutMs: 60_000 });
  report.environment.browser = await evaluate('navigator.userAgent');

  await waitFor(`(() => {
    const o = document.getElementById('authOverlay');
    const u = window.firebase && window.firebase.auth ? window.firebase.auth().currentUser : null;
    return (o && !o.classList.contains('hidden') && !!document.getElementById('authSubmit')) || !!u;
  })()`);

  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(250);
  const diag = await evaluate(`(() => {
    const span = document.querySelector('#authDiagnosticToggle > span');
    const btn = document.getElementById('authDiagnosticToggle');
    const cs = span ? getComputedStyle(span) : null;
    const ca = btn ? getComputedStyle(btn, '::after') : null;
    const running = document.getAnimations({ subtree: true })
      .filter(a => a.animationName === 'diag-pulse')
      .map(a => ({ state: a.playState, target: a.effect && a.effect.target && a.effect.target.id ? a.effect.target.id : null, pseudo: (a.effect && a.effect.pseudoElement) || null }));
    return {
      pref: { reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, noPreference: matchMedia('(prefers-reduced-motion: no-preference)').matches },
      span: cs ? { animationName: cs.animationName, animationDuration: cs.animationDuration } : null,
      after: ca ? { animationName: ca.animationName, animationDuration: ca.animationDuration } : null,
      running,
    };
  })()`);
  report.items.diagPulse = {
    status: diag.running.length || diag.span?.animationName === 'diag-pulse' ? 'ACHADO' : 'INCONCLUSIVO',
    ...diag,
  };
  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await sleep(150);

  const authState = () => evaluate(`(() => { const o=document.getElementById('authOverlay'); const e=document.getElementById('authError'); const t=document.getElementById('authTitle'); return {visible:!!o&&!o.classList.contains('hidden'),title:(t?.textContent||'').trim(),error:(e?.textContent||'').trim()}; })()`);
  const submitAuth = async () => {
    await evaluate(`(() => {
      const set = (id, v) => { const el = document.getElementById(id); if (!el) return false; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); return true; };
      set('authEmail', ${JSON.stringify(identity.email)});
      set('authPass', ${JSON.stringify(identity.password)});
      document.getElementById('authSubmit')?.click();
      return true;
    })()`);
    return waitFor(`(() => {
      const o = document.getElementById('authOverlay');
      if (o && o.classList.contains('hidden')) return { loggedIn: true };
      const e = document.getElementById('authError');
      const text = (e?.textContent || '').trim();
      return text ? { loggedIn: false, error: text } : null;
    })()`);
  };
  const estado = await authState();
  let resultado;
  let how = null;
  if (!estado.visible) { resultado = { loggedIn: true }; how = 'sessao-ja-ativa'; }
  else {
    resultado = await submitAuth();
    if (resultado.loggedIn) how = 'login';
    if (!resultado.loggedIn) {
      if (estado.title !== 'Criar conta') await evaluate("document.querySelector('#authToggleLink, #authToggleLink2')?.click()");
      resultado = await submitAuth();
      if (resultado.loggedIn) how = 'signup';
      if (!resultado.loggedIn && String(resultado.error).includes('Já existe')) {
        await evaluate("document.querySelector('#authToggleLink, #authToggleLink2')?.click()");
        resultado = await submitAuth();
        if (resultado.loggedIn) how = 'login-apos-colisao';
      }
    }
  }
  createdByCode = how === 'signup';
  loggedIn = !!resultado.loggedIn;
  await qa.limparSenhaDoFormulario(session);
  report.auth = { status: loggedIn ? 'ok' : 'blocked', how, error: resultado.error || null, email: qa.maskEmail(identity.email) };
  if (!loggedIn) throw new Error(`autenticação QA não concluída: ${resultado.error || 'sem mensagem'}`);

  await app.waitForDataReady(page, 30_000).catch(() => {});
  await sleep(1200);
  await closePanels();
  await app.openTab(page, 'caixa').catch(() => {});
  await app.ensureBankExists(page, 'Banco QA', 1000);
  await app.addEntry(page, { type: 'in', desc: 'QA Reduced Motion', amount: 123.45, bank: 'Banco QA', date: new Date().toISOString().slice(0, 10) });
  await app.waitForDataReady(page, 30_000).catch(() => {});
  await sleep(600);

  const cardResults = [];
  for (const name of ['Cartão QA A', 'Cartão QA B']) {
    let saved = false;
    for (let attempt = 1; attempt <= 2 && !saved; attempt += 1) {
      try {
        await closePanels();
        await switchTab('cards');
        await page.click('#fabAdd', { timeout: 15_000 });
        await page.waitForSelector('#panelCard.open', { timeout: 15_000 });
        await page.fill('#cardNome', name);
        await page.fill('#cardTitular', 'QA');
        await page.fill('#cardFechamento', '10');
        await page.fill('#cardVencimento', '17');
        await page.click('#cardSalvar');
        await page.waitForFunction(() => !document.querySelector('#panelCard.open'), null, { timeout: 60_000 });
        saved = true;
        report.items.cards = { status: 'CONFORME', saved: cardResults.filter(Boolean).length + 1 };
      } catch (e) {
        const diagnostics = await page.evaluate(() => {
          const panel = document.getElementById('panelCard');
          const val = (id) => document.getElementById(id)?.value ?? null;
          return {
            panelOpen: !!panel && panel.classList.contains('open'),
            nome: val('cardNome'),
            banco: val('cardBanco'),
            fechamento: val('cardFechamento'),
            vencimento: val('cardVencimento'),
            visiveis: [...document.querySelectorAll('[role="alert"], .error, .alert')]
              .filter((n) => n.offsetParent !== null)
              .map((n) => (n.textContent || '').trim())
              .filter(Boolean)
              .slice(0, 3),
          };
        }).catch(() => ({ erro: 'sem diagnóstico do painel' }));
        report.items.cards = {
          status: 'BLOCKED',
          error: String(e.message || e).slice(0, 300),
          attempt,
          diagnostics,
          dialogs: dialogs.slice(-5),
          consoleErrors: consoleErrors.slice(-5),
        };
        await closePanels();
      }
    }
    cardResults.push(saved);
  }
  const cardsReady = cardResults.every(Boolean);

  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await sleep(250);
  const pref = await evaluate("({reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,noPreference:matchMedia('(prefers-reduced-motion: no-preference)').matches})");
  if (!pref.reduce || pref.noPreference) throw new Error(`preferência reduce não comprovada: ${JSON.stringify(pref)}`);
  await evaluate(HOOK);

  await closePanels();
  await switchTab('caixa');
  const reload = page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
  const spinnerSamples = [];
  for (let i = 0; i < 100; i++) {
    try {
      const s = await page.evaluate(() => {
        const el = document.querySelector('.sync-spinner');
        const loading = document.body.classList.contains('is-data-loading');
        const pulses = document.getAnimations({ subtree: true })
          .filter(a => a.animationName === 'v1616-pulse')
          .map(a => ({ target: a.effect && a.effect.target && a.effect.target.id ? a.effect.target.id : null, pseudo: (a.effect && a.effect.pseudoElement) || null, state: a.playState }));
        if (!el) return pulses.length || loading ? { an: null, ad: null, display: null, running: [], loading, pulses } : null;
        const c = getComputedStyle(el);
        return { an: c.animationName, ad: c.animationDuration, display: c.display, running: document.getAnimations({ subtree: true }).filter(a => a.animationName === 'sync-spin').map(a => a.playState), loading, pulses };
      });
      if (s) spinnerSamples.push(s);
    } catch {}
    await sleep(100);
  }
  await reload;
  await app.waitForDataReady(page, 30_000).catch(() => {});
  await sleep(700);
  const prefAfterReload = await evaluate("({reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,noPreference:matchMedia('(prefers-reduced-motion: no-preference)').matches})");
  if (!prefAfterReload.reduce || prefAfterReload.noPreference) throw new Error(`preferência reduce não permaneceu após recarga: ${JSON.stringify(prefAfterReload)}`);
  await evaluate(HOOK);
  const valueRefresh = await evaluate(`(() => {
    const els = [...document.querySelectorAll('.value-refresh')];
    const el = els[0];
    if (!el) return null;
    const c = getComputedStyle(el);
    return { count: els.length, animationName: c.animationName, animationDuration: c.animationDuration, transitionProperty: c.transitionProperty, transitionDuration: c.transitionDuration, running: document.getAnimations({ subtree: true }).filter(a => a.animationName === 'v1616-value').map(a => a.playState) };
  })()`);
  report.items.valueRefresh = { status: valueRefresh ? (valueRefresh.animationName === 'none' ? 'CONFORME' : 'ACHADO') : 'NOT OBSERVED', ...valueRefresh };
  const runningSpinner = spinnerSamples.filter(s => s.running.length);
  report.items.syncSpinner = { status: runningSpinner.length ? 'ACHADO' : 'INCONCLUSIVO', samples: spinnerSamples.length, runningSamples: runningSpinner.length, animation: runningSpinner[0] || null };
  const runningSkeletons = spinnerSamples.filter(s => s.pulses && s.pulses.length);
  report.items.skeletons = { status: runningSkeletons.length ? 'ACHADO' : 'INCONCLUSIVO', samples: spinnerSamples.length, runningSamples: runningSkeletons.length, first: runningSkeletons[0] || null };

  await closePanels();
  await switchTab('caixa');
  if (!(await evaluate("document.getElementById('universalPeriodBar')?.classList.contains('is-collapsed')"))) await evaluate("document.getElementById('btnTogglePeriodBar')?.click()");
  await sleep(400);
  const periodExpand = await sample('#periodBarBody', () => evaluate("(() => { document.getElementById('btnTogglePeriodBar')?.click(); return true; })()"), 700);
  const periodCollapse = await sample('#periodBarBody', () => evaluate("(() => { document.getElementById('btnTogglePeriodBar')?.click(); return true; })()"), 700);
  const periodProps = [...new Set([...periodExpand.events, ...periodCollapse.events].map(e => `${e.p}:${e.elapsed}`))];
  report.items.periodBar = { status: periodProps.some(p => p.startsWith('grid-template-rows') || p.startsWith('opacity') || p.startsWith('transform')) ? 'ACHADO' : 'INCONCLUSIVO', properties: periodProps };

  await resetEvents();
  await evaluate(`(() => {
    window.__toastSamples = [];
    const start = performance.now();
    const tick = () => {
      const e = document.querySelector('#toast-container > div');
      if (e) {
        const c = getComputedStyle(e);
        window.__toastSamples.push({ t: Math.round(performance.now() - start), opacity: c.opacity, transform: c.transform, transitionProperty: c.transitionProperty, transitionDuration: c.transitionDuration });
      }
      if (performance.now() - start < 600) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return true;
  })()`);
  const toastTriggered = await evaluate("(() => { if (typeof window.showToast !== 'function') return false; window.showToast('Auditoria Reduced Motion', 'info', 600); return true; })()");
  await sleep(700);
  const toastSamples = await evaluate('window.__toastSamples.slice()');
  const toastEvents = await recentEvents();
  const toastTransforms = [...new Set(toastSamples.filter(Boolean).map(s => s.transform))];
  const toastOpacities = [...new Set(toastSamples.filter(Boolean).map(s => s.opacity))];
  const toastExecuted = toastTransforms.length > 1 || toastOpacities.length > 1 || toastEvents.some(e => (e.p === 'transform' || e.p === 'opacity') && e.elapsed > 0);
  report.items.toast = { status: toastExecuted ? 'ACHADO' : 'INCONCLUSIVO', triggered: toastTriggered, events: toastEvents.filter(e => e.p === 'transform' || e.p === 'opacity').slice(0, 20), distinctTransforms: toastTransforms.slice(0, 10), distinctOpacities: toastOpacities.slice(0, 10), style: toastSamples.find(Boolean) || null };
  await sleep(1200);

  await closePanels();
  await switchTab('dash');
  await resetEvents();
  const dashExpanded = await evaluate("(() => { const b=document.querySelector('#viewDash .dash-expand-btn'); if(!b) return false; b.click(); return true; })()");
  await sleep(400);
  const dashEvents = await recentEvents();
  report.items.dashSlideDown = { status: dashEvents.some(e => e.p === 'dashSlideDown' && e.elapsed === 0.2) ? 'ACHADO' : 'INCONCLUSIVO', triggered: dashExpanded, events: dashEvents.filter(e => e.p === 'dashSlideDown').slice(0, 20) };

  await switchTab('cards');
  const hero = await evaluate("(() => { const e=document.querySelector('.card-hero-viewport'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}; })()");
  if (hero) {
    await resetEvents();
    await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: hero.x, y: hero.y });
    await session.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: hero.x, y: hero.y, button: 'left', clickCount: 1 });
    for (let i = 1; i <= 6; i++) {
      await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: hero.x - (hero.w * 0.25 * i) / 6, y: hero.y, button: 'left' });
      await sleep(50);
    }
    await session.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: hero.x - hero.w * 0.25, y: hero.y, button: 'left', clickCount: 1 });
    await sleep(900);
    const evs = await recentEvents();
    report.items.carousel = { status: evs.some(e => e.p === 'transform' && e.elapsed === 0.5) ? 'ACHADO' : 'INCONCLUSIVO', events: evs.filter(e => e.p === 'transform' || e.p === 'filter' || e.p === 'box-shadow').slice(0, 20) };
  } else {
    report.items.carousel = { status: cardsReady ? 'NOT OBSERVED' : 'BLOCKED', reason: 'hero ausente' };
  }

  await closePanels();
  await switchTab('caixa');
  const overlayOpen = await sample('#modalOverlay', () => evaluate("(() => { document.getElementById('btnOpenFilters')?.click(); return true; })()"), 350);
  await sleep(350);
  const overlayClose = await sample('#modalOverlay', () => evaluate("(() => { const b=document.querySelector('#panelFiltros .modal-close, #modalOverlay .modal-close'); if(!b) return false; b.click(); return true; })()"), 350);
  const overlayEvents = [...overlayOpen.events, ...overlayClose.events].filter(e => e.p === 'opacity');
  report.items.modalOverlay = { status: overlayEvents.length ? 'CONFORME' : 'INCONCLUSIVO', events: overlayEvents.slice(0, 20), exception: 'D.10' };

  const qp = await evaluate("(() => { const e=document.querySelector('.toolbar .quick-action'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()");
  let quickHover = { events: [] };
  if (qp) {
    quickHover = await sample('.toolbar .quick-action', async () => { await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: qp.x, y: qp.y }); return true; }, 300);
    await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
    await sleep(150);
  }
  const quickFocus = await sample('.toolbar .quick-action', () => evaluate("(() => { const e=document.querySelector('.toolbar .quick-action'); if(!e) return false; e.focus(); return true; })()"), 300);
  await evaluate("document.activeElement && document.activeElement.blur && document.activeElement.blur()");
  const quickEvents = [...quickHover.events, ...quickFocus.events].filter(e => e.p && (e.p.includes('background') || e.p.includes('border') || e.p === 'color'));
  const quickTransform = [...quickHover.before ? [quickHover.before.transform, quickHover.after.transform] : [], ...quickFocus.before ? [quickFocus.before.transform, quickFocus.after.transform] : []];
  report.items.quickActionColor = { status: quickTransform.some(t => t && t !== 'none') ? 'ACHADO' : quickEvents.length ? 'CONFORME' : 'INCONCLUSIVO', events: quickEvents.slice(0, 20), transforms: quickTransform, exception: 'D.10' };

  for (const [tab, id] of [['caixa', 'patrimonySparkline'], ['dash', 'dashFlowChart'], ['dashboard', 'dashMonthlyFlowChart']]) {
    await closePanels();
    await switchTab(tab);
    const r = await evaluate(CHART_FUNCTIONAL(id));
    report.items[`chartjs:${id}`] = r;
  }
  const chartStatuses = Object.entries(report.items).filter(([k]) => k.startsWith('chartjs:')).map(([, v]) => v.status);
  report.items.chartjs = { status: chartStatuses.includes('ACHADO') ? 'ACHADO' : chartStatuses.every(s => s === 'INCONCLUSIVO') ? 'INCONCLUSIVO' : 'BLOCKED', instances: Object.fromEntries(Object.entries(report.items).filter(([k]) => k.startsWith('chartjs:'))) };

  const matrixMode = process.env.RM_MATRIX;
  if (['core', 'palettes', 'all'].includes(matrixMode)) {
    const viewports = [
      { name: 'mobile-320', width: 320, height: 568 },
      { name: 'mobile-390', width: 390, height: 844 },
      { name: 'tablet-768', width: 768, height: 1024 },
      { name: 'desktop-1280', width: 1280, height: 649 },
      { name: 'mobile-landscape-844', width: 844, height: 390 },
    ];
    const combos = [];
    if (matrixMode === 'core' || matrixMode === 'all') {
      for (const viewport of viewports) for (const mode of ['light', 'dark']) combos.push({ layer: 'core', viewport, mode, palette: 1 });
    }
    if (matrixMode === 'palettes' || matrixMode === 'all') {
      for (const mode of ['light', 'dark']) for (let palette = 1; palette <= 5; palette += 1) combos.push({ layer: 'palettes', viewport: viewports[3], mode, palette });
    }
    const matrixSelectors = ['#universalPeriodBar', '#periodBarBody', '.period-bar-chevron', '.app-drawer', '#modalOverlay', '#panelFiltros', '.toolbar .quick-action', '.sync-spinner', '.value-refresh', '.card-lancamento', '.card-hero-track', '.card-hero-slide', '.tab-content.active', '.mobile-bottom-nav'];
    report.matrix = { mode: matrixMode, viewports, rows: [] };
    for (const combo of combos) {
      try {
        await session.send('Emulation.setDeviceMetricsOverride', { width: combo.viewport.width, height: combo.viewport.height, deviceScaleFactor: 1, mobile: combo.viewport.width < 600 });
        const light = combo.mode === 'light' ? String(combo.palette) : '1';
        const dark = combo.mode === 'dark' ? String(combo.palette) : '1';
        await evaluate(`(() => { localStorage.setItem('theme', ${JSON.stringify(combo.mode)}); localStorage.setItem('livro-caixa-light-theme', ${JSON.stringify(light)}); localStorage.setItem('livro-caixa-dark-theme', ${JSON.stringify(dark)}); return true; })()`);
        await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
        await app.waitForDataReady(page, 30_000).catch(() => {});
        await sleep(700);
        await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
        await sleep(150);
        await evaluate(HOOK);
        const snapshot = await evaluate(`(() => {
          const styles = {};
          for (const sel of ${JSON.stringify(matrixSelectors)}) {
            const el = document.querySelector(sel);
            if (!el) { styles[sel] = null; continue; }
            const c = getComputedStyle(el);
            const b = getComputedStyle(el, '::before');
            const a = getComputedStyle(el, '::after');
            styles[sel] = { cls: typeof el.className === 'string' ? el.className : null, tp: c.transitionProperty, td: c.transitionDuration, an: c.animationName, ad: c.animationDuration, transform: c.transform, opacity: c.opacity, display: c.display, visibility: c.visibility, before: { tp: b.transitionProperty, td: b.transitionDuration, an: b.animationName, ad: b.animationDuration }, after: { tp: a.transitionProperty, td: a.transitionDuration, an: a.animationName, ad: a.animationDuration } };
          }
          return {
            pref: { reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, noPreference: matchMedia('(prefers-reduced-motion: no-preference)').matches },
            viewport: { width: innerWidth, height: innerHeight },
            bodyClass: document.body.className,
            stored: { theme: localStorage.getItem('theme'), light: localStorage.getItem('livro-caixa-light-theme'), dark: localStorage.getItem('livro-caixa-dark-theme') },
            overflowX: document.documentElement.scrollWidth > innerWidth,
            styles,
            animations: document.getAnimations({ subtree: true }).map(a => ({ name: a.animationName || null, transition: a.transitionProperty || null, state: a.playState, pseudo: (a.effect && a.effect.pseudoElement) || null })),
          };
        })()`);
        let nav = null;
        if (combo.layer === 'core') {
          await evaluate('window.scrollTo(0, 900)');
          await sleep(450);
          nav = await evaluate(`(() => { const e=document.querySelector('.mobile-bottom-nav'); if(!e) return null; const c=getComputedStyle(e); const b=getComputedStyle(e, '::before'); return { cls: e.className, display: c.display, tp: c.transitionProperty, td: c.transitionDuration, transform: c.transform, before: { tp: b.transitionProperty, td: b.transitionDuration, transform: b.transform }, scrollY: window.scrollY }; })()`);
          await evaluate('window.scrollTo(0, 0)');
          await sleep(200);
        }
        report.matrix.rows.push({ ...combo, snapshot, nav });
      } catch (e) {
        report.matrix.rows.push({ ...combo, error: String(e.message || e).slice(0, 300) });
      }
    }
    await session.send('Emulation.setDeviceMetricsOverride', { width: VIEWPORT.width, height: VIEWPORT.height, deviceScaleFactor: 1, mobile: false });
  }
} catch (e) {
  report.harnessFailure = e.stack || e.message;
} finally {
  if (report.harnessFailure) report.harnessFailure = String(report.harnessFailure).split(PREVIEW).join('[PREVIEW]');
  if (loggedIn) {
    try {
      const cleanup = await qa.cleanup({ ...identity, createdByCode });
      report.cleanup = { ...cleanup, uid: cleanup.uid ? `${String(cleanup.uid).slice(0, 6)}***` : null };
    } catch (e) { report.cleanup = { error: String(e.message).split(PREVIEW).join('[PREVIEW]') }; }
  }
  if (browser) await browser.close().catch(() => {});
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ auth: report.auth, items: Object.fromEntries(Object.entries(report.items).map(([k, v]) => [k, v.status])), harnessFailure: report.harnessFailure, cleanup: report.cleanup, out: OUT }));
  if (report.harnessFailure) process.exitCode = 1;
}
