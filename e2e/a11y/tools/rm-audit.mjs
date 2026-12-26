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
const codeApi = require(path.join(ROOT, 'e2e/api.cjs'));
const { withPlatform, PLATAFORMA_HOST, resolveChromiumExecutable, launchOptions } = codeApi.cdp.browser;
const protocolo = codeApi.cdp.protocol;
const qa = codeApi.cdp.qaSession;
const app = codeApi.helpers.app;
const sim = codeApi.sim;
const { VIEWPORTS, mediaFeatures } = sim;
const { createLivroCaixaAdapter } = require(path.join(ROOT, 'e2e/adapters/livro-caixa-sim.cjs'));
const { validateThemeRow } = codeApi.a11y.tools.rmMatrixUtils;
const { chromium } = withPlatform(PLATAFORMA_HOST, () => requireRepo('@playwright/test'));

const PREVIEW = process.env.PREVIEW_URL;
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'e2e', '.artifacts', 'reduced-motion', 'runtime.json'));
if (!PREVIEW) {
  console.error('BLOCKED: defina PREVIEW_URL com a URL autorizada do preview.');
  process.exit(2);
}
const allowedPreviewHosts = (process.env.PREVIEW_ALLOWED_HOSTS || 'caixa-git-feat-code-accessibility-antvjpg.vercel.app')
  .split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
let previewUrl;
try { previewUrl = new URL(PREVIEW); } catch { previewUrl = null; }
const localHost = previewUrl && ['127.0.0.1', 'localhost', '::1'].includes(previewUrl.hostname.toLowerCase());
const allowedHttps = previewUrl && previewUrl.protocol === 'https:' && allowedPreviewHosts.includes(previewUrl.hostname.toLowerCase());
if (!previewUrl || (!localHost && !allowedHttps)) {
  console.error('BLOCKED: PREVIEW_URL fora dos hosts autorizados (HTTPS permitido ou localhost).');
  process.exit(2);
}
const VIEWPORT = { width: 1280, height: 649 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const identity = qa.generateIdentity();
const report = { schema: 1, generatedAt: new Date().toISOString(), environment: { viewport: VIEWPORT, browser: null }, auth: null, items: {}, errors: [], cleanup: null, harnessFailure: null };
function sanitizeArtifact(value) {
  if (typeof value === 'string') return value.split(PREVIEW).join('[PREVIEW]');
  if (Array.isArray(value)) return value.map(sanitizeArtifact);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, sanitizeArtifact(v)]));
  return value;
}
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
const setReducedMotion = (mode) => session.send('Emulation.setEmulatedMedia', { features: mediaFeatures({ reducedMotion: mode }) });
const cdpOrientation = (vp) => vp.orientation === 'landscape-primary'
  ? { type: 'landscapePrimary', angle: 90 }
  : { type: 'portraitPrimary', angle: 0 };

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
  const meta = () => chart.data.datasets.flatMap((d, di) => chart.getDatasetMeta(di).data.map((m, pi) => ({ di, pi, x: m.x, y: m.y })));
  const equalMeta = (a, b) => a.length === b.length && a.every((p, i) => Math.abs(p.x - b[i].x) < 0.01 && Math.abs(p.y - b[i].y) < 0.01);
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
  const finalEqual = equalMeta(animatedFinal, noAnimationFinal);
  ds.data[0] = original;
  chart.update('none');
  chart.options.animation = prevAnim;
  return { status: samples.length ? 'ACHADO' : 'CONFORME', animationDuration: prevAnim?.duration ?? null, sampleCount: samples.length, spanMs: samples.length ? samples[samples.length - 1] - samples[0] : 0, pointsCompared: animatedFinal.length, finalEqual };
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
const hover = async (selector) => {
  const p = await evaluate(`(() => { const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()`);
  if (!p) return false;
  await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y });
  return true;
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
  const simActions = sim.createContext({ page, session, step: async (_name, fn) => fn(), adapter: createLivroCaixaAdapter(page) }).actions;
  await protocolo.navigateAndWait(session, PREVIEW, { timeoutMs: 60_000 });
  report.environment.browser = await evaluate('navigator.userAgent');

  await waitFor(`(() => {
    const o = document.getElementById('authOverlay');
    const u = window.firebase && window.firebase.auth ? window.firebase.auth().currentUser : null;
    return (o && !o.classList.contains('hidden') && !!document.getElementById('authSubmit')) || !!u;
  })()`);

  await setReducedMotion('reduce');
  await sleep(250);
  const diag = await evaluate(`(() => {
    const span = document.querySelector('#authDiagnosticToggle > span');
    const btn = document.getElementById('authDiagnosticToggle');
    const cs = span ? getComputedStyle(span) : null;
    const ca = btn ? getComputedStyle(btn, '::after') : null;
    const running = document.getAnimations({ subtree: true })
      .filter(a => a.animationName === 'diag-pulse')
      .map(a => ({ state: a.playState, target: a.effect && a.effect.target && a.effect.target.id ? a.effect.target.id : null, pseudo: (a.effect && a.effect.pseudoElement) || null }));
    const rect = span ? span.getBoundingClientRect() : null;
    return {
      pref: { reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, noPreference: matchMedia('(prefers-reduced-motion: no-preference)').matches },
      visible: !!(span && span.offsetParent !== null && rect && rect.width > 0 && rect.height > 0),
      span: cs ? { animationName: cs.animationName, animationDuration: cs.animationDuration } : null,
      after: ca ? { animationName: ca.animationName, animationDuration: ca.animationDuration } : null,
      running,
    };
  })()`);
  report.items.diagPulse = {
    status: diag.visible && (diag.running.length || diag.span?.animationName === 'diag-pulse') ? 'ACHADO' : diag.visible ? 'CONFORME' : 'INCONCLUSIVO',
    ...diag,
  };
  await setReducedMotion('no-preference');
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
      if (estado.title !== 'Criar conta') await evaluate("document.querySelector('#authToggleLink, #authToggleLinkAlt')?.click()");
      resultado = await submitAuth();
      if (resultado.loggedIn) how = 'signup';
      if (!resultado.loggedIn && String(resultado.error).includes('Já existe')) {
        await evaluate("document.querySelector('#authToggleLink, #authToggleLinkAlt')?.click()");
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
  await simActions.closePanels();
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
        await simActions.closePanels();
        await switchTab('cards');
        await simActions.openPanel('#fabAdd', '#panelCard.open', 15_000);
        await page.fill('#cardNome', name);
        await page.fill('#cardTitular', 'QA');
        await page.fill('#cardFechamento', '10');
        await page.fill('#cardVencimento', '17');
        await page.click('#cardSalvar');
        await simActions.waitPanelClosed('#panelCard.open', 60_000);
        saved = true;
        report.setup = { ...(report.setup || {}), cards: { status: 'OK', saved: cardResults.filter(Boolean).length + 1 } };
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
        report.setup = {
          ...(report.setup || {}),
          cards: {
            status: 'BLOCKED',
            error: String(e.message || e).slice(0, 300),
            attempt,
            diagnostics,
            dialogs: dialogs.slice(-5),
            consoleErrors: consoleErrors.slice(-5),
          },
        };
        await simActions.closePanels();
      }
    }
    cardResults.push(saved);
  }
  const cardsReady = cardResults.every(Boolean);

  await setReducedMotion('reduce');
  await sleep(250);
  const pref = await evaluate("({reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,noPreference:matchMedia('(prefers-reduced-motion: no-preference)').matches})");
  if (!pref.reduce || pref.noPreference) throw new Error(`preferência reduce não comprovada: ${JSON.stringify(pref)}`);
  await evaluate(HOOK);

  await simActions.closePanels();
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
          .map(a => {
            const t = a.effect && a.effect.target;
            const target = t ? (t.id ? '#' + t.id : t.tagName.toLowerCase() + (typeof t.className === 'string' && t.className.trim() ? '.' + t.className.trim().split(/\s+/)[0] : '')) : null;
            return { target, pseudo: (a.effect && a.effect.pseudoElement) || null, state: a.playState };
          });
        if (!el) return pulses.length || loading ? { an: null, ad: null, display: null, running: [], loading, pulses, parent: null } : null;
        const c = getComputedStyle(el);
        const parent = el.closest('#syncOverlay, .sync-box, .sync-overlay, body');
        const pc = parent ? getComputedStyle(parent) : null;
        return {
          an: c.animationName, ad: c.animationDuration, display: c.display,
          running: document.getAnimations({ subtree: true }).filter(a => a.animationName === 'sync-spin').map(a => a.playState),
          loading, pulses,
          parent: parent ? { id: parent.id || null, cls: typeof parent.className === 'string' ? parent.className : null, display: pc.display, visibility: pc.visibility, opacity: pc.opacity, text: (parent.innerText || '').trim().slice(0, 120) } : null,
        };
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
  let valueUpdate = { status: 'NOT RUN' };
  try {
    await simActions.closePanels();
    await app.openTab(page, 'caixa');
    await app.ensureBankExists(page, 'Banco QA', 1000);
    await resetEvents();
    await app.addEntry(page, { type: 'in', desc: 'QA RM update', amount: 1.23, bank: 'Banco QA', date: new Date().toISOString().slice(0, 10) });
    await app.waitForDataReady(page, 30_000);
    await sleep(400);
    const updateEvents = (await recentEvents()).filter((e) => e.p === 'v1616-value');
    valueUpdate = { status: updateEvents.length ? 'ACHADO' : 'CONFORME', events: updateEvents.slice(0, 20) };
  } catch (e) {
    valueUpdate = { status: 'NOT RUN', error: String(e.message || e).slice(0, 200) };
  }
  if (valueRefresh) {
    if (report.items.valueRefresh.animationName !== 'none' || valueUpdate.status === 'ACHADO') report.items.valueRefresh.status = 'ACHADO';
    else if (valueUpdate.status === 'CONFORME') report.items.valueRefresh.status = 'CONFORME';
    else report.items.valueRefresh.status = 'INCONCLUSIVO';
  }
  report.items.valueRefresh.update = valueUpdate;
  const runningSpinner = spinnerSamples.filter(s => s.running.length);
  const visibleRunningSpinner = runningSpinner.filter(s => s.parent && s.parent.display !== 'none' && s.parent.visibility !== 'hidden' && Number(s.parent.opacity) > 0);
  report.items.syncSpinner = { status: visibleRunningSpinner.length ? 'ACHADO' : spinnerSamples.length ? 'CONFORME' : 'INCONCLUSIVO', samples: spinnerSamples.length, runningSamples: runningSpinner.length, visibleRunningSamples: visibleRunningSpinner.length, animation: visibleRunningSpinner[0] || null };
  const runningSkeletons = spinnerSamples.filter(s => s.pulses && s.pulses.length);
  report.items.skeletons = { status: runningSkeletons.length ? 'ACHADO' : spinnerSamples.length ? 'CONFORME' : 'INCONCLUSIVO', samples: spinnerSamples.length, runningSamples: runningSkeletons.length, first: runningSkeletons[0] || null };

  await simActions.closePanels();
  await switchTab('caixa');
  const periodVisible = await evaluate("(() => { const e=document.getElementById('universalPeriodBar'); if(!e) return false; const r=e.getBoundingClientRect(); return getComputedStyle(e).display!=='none' && r.width>0 && r.height>0; })()");
  let periodProps = [];
  let periodTriggered = false;
  if (periodVisible) {
    if (!(await evaluate("document.getElementById('universalPeriodBar')?.classList.contains('is-collapsed')"))) await evaluate("document.getElementById('btnTogglePeriodBar')?.click()");
    await sleep(400);
    const periodExpand = await sample('#periodBarBody', () => evaluate("(() => { const b=document.getElementById('btnTogglePeriodBar'); if(!b) return false; b.click(); return true; })()"), 700);
    const periodCollapse = await sample('#periodBarBody', () => evaluate("(() => { const b=document.getElementById('btnTogglePeriodBar'); if(!b) return false; b.click(); return true; })()"), 700);
    periodProps = [...new Set([...periodExpand.events, ...periodCollapse.events].map(e => `${e.p}:${e.elapsed}`))];
    periodTriggered = !!(periodExpand.triggered && periodCollapse.triggered);
  }
  report.items.periodBar = periodVisible
    ? { status: periodProps.some(p => p.startsWith('grid-template-rows') || p.startsWith('opacity') || p.startsWith('transform')) ? 'ACHADO' : periodTriggered ? 'CONFORME' : 'INCONCLUSIVO', properties: periodProps, triggered: periodTriggered }
    : { status: 'NOT OBSERVED', reason: 'barra de período não visível' };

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
  report.items.toast = { status: toastExecuted ? 'ACHADO' : toastTriggered ? 'CONFORME' : 'INCONCLUSIVO', triggered: toastTriggered, events: toastEvents.filter(e => e.p === 'transform' || e.p === 'opacity').slice(0, 20), distinctTransforms: toastTransforms.slice(0, 10), distinctOpacities: toastOpacities.slice(0, 10), style: toastSamples.find(Boolean) || null };
  await sleep(1200);

  await simActions.closePanels();
  await switchTab('dash');
  await resetEvents();
  const dashExpanded = await evaluate("(() => { const b=document.querySelector('#viewDash .dash-expand-btn'); if(!b) return false; b.click(); return true; })()");
  await sleep(400);
  const dashEvents = await recentEvents();
  report.items.dashSlideDown = { status: dashEvents.some(e => e.p === 'dashSlideDown' && e.elapsed === 0.2) ? 'ACHADO' : dashExpanded ? 'CONFORME' : 'INCONCLUSIVO', triggered: dashExpanded, events: dashEvents.filter(e => e.p === 'dashSlideDown').slice(0, 20) };

  await switchTab('cards');
  const hero = await evaluate("(() => { const e=document.querySelector('.card-hero-viewport'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}; })()");
  if (hero) {
    const activeIndex = () => evaluate("(() => { const dots=[...document.querySelectorAll('.card-hero-dots button')]; return dots.findIndex(d => d.classList.contains('is-active')); })()");
    const activeBefore = await activeIndex();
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
    const activeAfter = await activeIndex();
    const keyboardTarget = await evaluate("(() => { const dots=[...document.querySelectorAll('.card-hero-dots button')]; if(dots.length<2) return null; const active=dots.findIndex(d => d.classList.contains('is-active')); const target=active===0?1:0; dots[target].focus(); return target; })()");
    let keyboardAfter = null;
    if (keyboardTarget !== null) {
      await page.keyboard.press('Enter');
      await sleep(700);
      keyboardAfter = await activeIndex();
    }
    const operationChanged = activeBefore !== activeAfter || (keyboardTarget !== null && keyboardAfter === keyboardTarget);
    report.items.carousel = {
      status: evs.some(e => e.p === 'transform' && e.elapsed === 0.5) && operationChanged ? 'ACHADO' : operationChanged ? 'CONFORME' : 'INCONCLUSIVO',
      events: evs.filter(e => e.p === 'transform' || e.p === 'filter' || e.p === 'box-shadow').slice(0, 20),
      activeBefore, activeAfter, keyboardTarget, keyboardAfter, operationChanged,
    };
  } else {
    report.items.carousel = { status: cardsReady ? 'NOT OBSERVED' : 'BLOCKED', reason: 'hero ausente' };
  }

  await simActions.closePanels();
  await switchTab('caixa');
  const overlayOpen = await sample('#modalOverlay', () => evaluate("(() => { const b=document.getElementById('btnOpenFilters'); if(!b) return false; b.click(); return true; })()"), 350);
  await sleep(350);
  const overlayClose = await sample('#modalOverlay', () => evaluate("(() => { const b=document.querySelector('#panelFiltros .modal-close, #modalOverlay .modal-close'); if(!b) return false; b.click(); return true; })()"), 350);
  const overlayEvents = [...overlayOpen.events, ...overlayClose.events].filter(e => e.p);
  const overlaySpatial = overlayEvents.filter(e => ['transform', 'width', 'height', 'top', 'left', 'margin', 'grid-template-rows'].some(p => e.p.startsWith(p)));
  const overlayNonSpatial = overlayEvents.filter(e => ['opacity', 'background-color', 'color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color'].includes(e.p));
  report.items.modalOverlay = {
    status: overlaySpatial.length ? 'ACHADO' : (overlayOpen.triggered && overlayClose.triggered) || overlayNonSpatial.length ? 'CONFORME' : 'INCONCLUSIVO',
    events: overlayEvents.slice(0, 20),
    spatialProperties: [...new Set(overlaySpatial.map(e => e.p))],
    exception: overlayNonSpatial.length && !overlaySpatial.length ? 'D.10' : null,
  };

  const qp = await evaluate("(() => { const e=document.querySelector('.toolbar .quick-action'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()");
  let quickHover = { events: [] };
  if (qp) {
    quickHover = await sample('.toolbar .quick-action', async () => { await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: qp.x, y: qp.y }); return true; }, 300);
    await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
    await sleep(150);
  }
  const quickFocus = await sample('.toolbar .quick-action', () => evaluate("(() => { const e=document.querySelector('.toolbar .quick-action'); if(!e) return false; e.focus(); return true; })()"), 300);
  await evaluate("document.activeElement && document.activeElement.blur && document.activeElement.blur()");
  let quickActive = { events: [], style: null };
  if (qp) {
    await resetEvents();
    await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: qp.x, y: qp.y });
    await session.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: qp.x, y: qp.y, button: 'left', clickCount: 1 });
    await sleep(200);
    quickActive = { events: await recentEvents(), style: await evaluate(STYLE_SNAPSHOT('.toolbar .quick-action')) };
    await session.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: qp.x, y: qp.y, button: 'left', clickCount: 1 });
  }
  const quickEvents = [...quickHover.events, ...quickFocus.events, ...quickActive.events].filter(e => e.p && (e.p.includes('background') || e.p.includes('border') || e.p === 'color'));
  const quickTransform = [
    ...quickHover.before ? [quickHover.before.transform, quickHover.after.transform] : [],
    ...quickFocus.before ? [quickFocus.before.transform, quickFocus.after.transform] : [],
    ...quickActive.style ? [quickActive.style.transform] : [],
  ];
  const quickSpatial = quickTransform.some(t => t && t !== 'none') || quickActive.events.some(e => e.p === 'transform' && e.elapsed > 0);
  report.items.quickActionColor = { status: quickSpatial ? 'ACHADO' : qp && (quickHover.triggered || quickFocus.triggered) ? 'CONFORME' : 'INCONCLUSIVO', events: quickEvents.slice(0, 20), transforms: quickTransform, activeEvents: quickActive.events.filter(e => e.p === 'transform').slice(0, 10), exception: quickSpatial ? null : 'D.10' };

  for (const [tab, id] of [['caixa', 'patrimonySparkline'], ['dash', 'dashFlowChart'], ['dashboard', 'dashMonthlyFlowChart']]) {
    await simActions.closePanels();
    await switchTab(tab);
    const r = await evaluate(CHART_FUNCTIONAL(id));
    report.items[`chartjs:${id}`] = r;
  }
  const chartStatuses = Object.entries(report.items).filter(([k]) => k.startsWith('chartjs:')).map(([, v]) => v.status);
  report.items.chartjs = { status: chartStatuses.includes('ACHADO') ? 'ACHADO' : chartStatuses.length && chartStatuses.every(s => s === 'CONFORME') ? 'CONFORME' : chartStatuses.every(s => s === 'INCONCLUSIVO') ? 'INCONCLUSIVO' : 'BLOCKED', instances: Object.fromEntries(Object.entries(report.items).filter(([k]) => k.startsWith('chartjs:'))) };

  const matrixMode = process.env.RM_MATRIX;
  if (['core', 'palettes', 'all'].includes(matrixMode)) {
    const viewports = Object.values(VIEWPORTS);
    const combos = [];
    if (matrixMode === 'core' || matrixMode === 'all') {
      for (const viewport of viewports) for (const mode of ['light', 'dark']) combos.push({ layer: 'core', viewport, mode, palette: 1 });
    }
    if (matrixMode === 'palettes' || matrixMode === 'all') {
      for (const viewport of [viewports[1], viewports[3]]) for (const mode of ['light', 'dark']) for (let palette = 1; palette <= 5; palette += 1) combos.push({ layer: 'palettes', viewport, mode, palette });
    }
    const matrixSelectors = ['#universalPeriodBar', '#periodBarBody', '.period-bar-chevron', '.app-drawer', '#modalOverlay', '#panelFiltros', '.toolbar .quick-action', '.sync-spinner', '.value-refresh', '.card-lancamento', '.card-hero-track', '.card-hero-slide', '.tab-content.active', '.mobile-bottom-nav'];
    report.matrix = { mode: matrixMode, viewports, rows: [] };
    for (const combo of combos) {
      try {
        await session.send('Emulation.setDeviceMetricsOverride', {
          width: combo.viewport.width,
          height: combo.viewport.height,
          deviceScaleFactor: combo.viewport.dpr || 1,
          mobile: !!combo.viewport.mobile,
          screenOrientation: cdpOrientation(combo.viewport),
        });
        await session.send('Emulation.setTouchEmulationEnabled', { enabled: !!combo.viewport.hasTouch, maxTouchPoints: combo.viewport.hasTouch ? 5 : 1 });
        const light = combo.mode === 'light' ? String(combo.palette) : '1';
        const dark = combo.mode === 'dark' ? String(combo.palette) : '1';
        await evaluate(`(() => { localStorage.setItem('theme', ${JSON.stringify(combo.mode)}); localStorage.setItem('livro-caixa-light-theme', ${JSON.stringify(light)}); localStorage.setItem('livro-caixa-dark-theme', ${JSON.stringify(dark)}); return true; })()`);
        let loaded = false;
        let loadError = null;
        for (let attempt = 1; attempt <= 2 && !loaded; attempt += 1) {
          try {
            await page.reload({ waitUntil: 'domcontentloaded' });
            await app.waitForDataReady(page, 30_000);
            await page.waitForFunction(() => document.getElementById('authOverlay')?.classList.contains('hidden') === true, null, { timeout: 30_000 });
            loaded = true;
          } catch (e) {
            loadError = e;
            await sleep(1000);
          }
        }
        if (!loaded) throw loadError;
        await sleep(500);
        await setReducedMotion('reduce');
        await sleep(150);
        const prefAfterReload = await evaluate("({reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,noPreference:matchMedia('(prefers-reduced-motion: no-preference)').matches})");
        if (!prefAfterReload.reduce || prefAfterReload.noPreference) throw new Error(`reduce não permaneceu após reload: ${JSON.stringify(prefAfterReload)}`);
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
            orientation: (screen.orientation && screen.orientation.type) || null,
            devicePixelRatio: window.devicePixelRatio,
            visualViewportScale: (window.visualViewport && window.visualViewport.scale) || null,
            hasTouch: 'ontouchstart' in window,
            maxTouchPoints: navigator.maxTouchPoints || 0,
            bodyClass: document.body.className,
            lightTheme: document.body.dataset.lightTheme || null,
            darkTheme: document.body.dataset.darkTheme || null,
            themeColor: document.querySelector('meta[name="theme-color"]')?.content || null,
            authHidden: document.getElementById('authOverlay')?.classList.contains('hidden') === true,
            stored: { theme: localStorage.getItem('theme'), light: localStorage.getItem('livro-caixa-light-theme'), dark: localStorage.getItem('livro-caixa-dark-theme') },
            overflowX: document.documentElement.scrollWidth > innerWidth,
            styles,
            animations: document.getAnimations({ subtree: true }).map(a => ({ name: a.animationName || null, transition: a.transitionProperty || null, state: a.playState, pseudo: (a.effect && a.effect.pseudoElement) || null })),
          };
        })()`);
        if (snapshot.viewport.width !== combo.viewport.width || snapshot.viewport.height !== combo.viewport.height) {
          throw new Error(`viewport divergente: esperado ${combo.viewport.width}x${combo.viewport.height}, obtido ${snapshot.viewport.width}x${snapshot.viewport.height}`);
        }
        const validation = validateThemeRow({ mode: combo.mode, palette: combo.palette, snapshot });
        if (!validation.ok) throw new Error(`tema não aplicado: ${validation.reason}`);
        if (!snapshot.authHidden) throw new Error('sessão não autenticada após reload da matriz');
        let nav = null;
        if (combo.layer === 'core') {
          await evaluate('window.scrollTo(0, 900)');
          await sleep(450);
          const scrollY = await evaluate('window.scrollY');
          if (!(scrollY > 0)) throw new Error('scroll da matriz não foi aplicado');
          nav = await evaluate(`(() => { const e=document.querySelector('.mobile-bottom-nav'); if(!e) return null; const c=getComputedStyle(e); const b=getComputedStyle(e, '::before'); return { cls: e.className, navHidden: e.classList.contains('nav-hidden'), display: c.display, tp: c.transitionProperty, td: c.transitionDuration, transform: c.transform, before: { tp: b.transitionProperty, td: b.transitionDuration, transform: b.transform }, scrollY: window.scrollY }; })()`);
          await evaluate('window.scrollTo(0, 0)');
          await sleep(200);
        }
        const interactions = { period: false, filters: false, quick: false };
        await resetEvents();
        interactions.period = await evaluate("(() => { const b=document.getElementById('btnTogglePeriodBar'); if(!b) return false; b.click(); return true; })()");
        if (interactions.period) { await sleep(250); await evaluate("document.getElementById('btnTogglePeriodBar')?.click()"); }
        interactions.filters = await evaluate("(() => { const b=document.getElementById('btnOpenFilters'); if(!b) return false; b.click(); return true; })()");
        if (interactions.filters) { await sleep(250); await evaluate("document.querySelector('#panelFiltros .modal-close, #modalOverlay .modal-close')?.click()"); }
        interactions.quick = await hover('.toolbar .quick-action');
        interactions.carousel = await evaluate("(() => { const dots=[...document.querySelectorAll('.card-hero-dots button')]; if(dots.length<2) return false; const active=dots.findIndex(d=>d.classList.contains('is-active')); dots[active===0?1:0].click(); return true; })()");
        await sleep(350);
        const interactionEvents = await recentEvents();
        interactions.properties = [...new Set(interactionEvents.map(e => e.p).filter(Boolean))];
        interactions.spatial = interactionEvents
          .filter(e => e.p && ['transform', 'grid-template-rows'].some(p => e.p.startsWith(p)))
          .map(e => ({ p: e.p, elapsed: e.elapsed, el: e.el }));
        report.matrix.rows.push({ ...combo, snapshot, nav, validation, interactions });
      } catch (e) {
        const message = String(e.message || e).slice(0, 500);
        const context = { layer: combo.layer, viewport: combo.viewport.name, width: combo.viewport.width, height: combo.viewport.height, mode: combo.mode, palette: combo.palette };
        report.matrix.rows.push({ ...combo, error: message });
        report.errors.push({ type: 'matrix-row-invalid', severity: 'operational', message, context });
      }
    }
    const invalidRows = report.matrix.rows.filter((row) => row.error);
    report.matrix.invalidRows = invalidRows.map((row) => ({ layer: row.layer, viewport: row.viewport?.name || null, width: row.viewport?.width || null, height: row.viewport?.height || null, mode: row.mode || null, palette: row.palette ?? null, reason: row.error }));
    if (invalidRows.length) {
      console.error(`RM-AUDIT: ${invalidRows.length} linha(s) inválida(s) na matriz ${matrixMode}:`);
      for (const row of report.matrix.invalidRows) console.error(JSON.stringify({ type: 'matrix-row-invalid', ...row }));
      const details = report.matrix.invalidRows.map((row) => `${row.layer}/${row.viewport} ${row.width}x${row.height} ${row.mode} palette=${row.palette}: ${row.reason}`).join(' | ');
      throw new Error(`matriz ${matrixMode} com ${invalidRows.length} linha(s) inválida(s): ${details}`);
    }
    const themeToggle = await sample('body', () => evaluate("(() => { const b=document.getElementById('btnThemeToggle'); if(!b) return false; b.click(); return true; })()"), 400);
    await sleep(300);
    await evaluate("document.getElementById('btnThemeToggle')?.click()");
    const themeToggleEvents = themeToggle.events.filter(e => ['background-color', 'color', 'opacity', 'transform'].includes(e.p));
    report.items.themeToggle = { status: themeToggleEvents.length ? 'ACHADO' : themeToggle.triggered ? 'CONFORME' : 'INCONCLUSIVO', events: themeToggleEvents.slice(0, 20) };
    report.matrix.themeToggle = {
      triggered: themeToggle.triggered,
      events: themeToggleEvents.slice(0, 20),
      before: { backgroundColor: themeToggle.before?.backgroundColor || null, color: themeToggle.before?.color || null, tp: themeToggle.before?.tp || null, td: themeToggle.before?.td || null },
      after: { backgroundColor: themeToggle.after?.backgroundColor || null, color: themeToggle.after?.color || null },
    };
    const matrixSpatial = report.matrix.rows.flatMap(row => row.interactions?.spatial || []);
    const overflowRows = report.matrix.rows.filter(row => row.snapshot?.overflowX);
    const interactionsComplete = report.matrix.rows.every(row => row.interactions && row.interactions.period && row.interactions.filters && row.interactions.quick);
    report.items.matrix = {
      status: matrixSpatial.length || overflowRows.length ? 'ACHADO' : interactionsComplete ? 'CONFORME' : 'INCONCLUSIVO',
      rows: report.matrix.rows.length,
      rowsWithInteractions: report.matrix.rows.filter(row => row.interactions).length,
      overflowRows: overflowRows.length,
      interactionsComplete,
      byViewport: Object.fromEntries(viewports.map(v => [v.name, report.matrix.rows.filter(row => row.viewport.name === v.name).length])),
      byTheme: { light: report.matrix.rows.filter(row => row.mode === 'light').length, dark: report.matrix.rows.filter(row => row.mode === 'dark').length },
      spatialEvents: matrixSpatial.slice(0, 20),
    };
    await session.send('Emulation.setDeviceMetricsOverride', { width: VIEWPORT.width, height: VIEWPORT.height, deviceScaleFactor: 1, mobile: false });
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  }
} catch (e) {
  report.harnessFailure = e.stack || e.message;
  report.errors.push({ type: 'harness-failure', severity: 'operational', message: String(e.message || e).slice(0, 1000) });
} finally {
  let cleanupFailed = false;
  if (loggedIn) {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const cleanup = await qa.cleanup({ ...identity, createdByCode });
        report.cleanup = { ...cleanup, uid: cleanup.uid ? `${String(cleanup.uid).slice(0, 6)}***` : null };
        cleanupFailed = false;
        break;
      } catch (e) {
        cleanupFailed = true;
        report.cleanup = { error: String(e.message), attempt, email: qa.maskEmail(identity.email) };
        report.errors.push({ type: 'cleanup-failure', severity: 'operational', message: String(e.message || e).slice(0, 500), context: { attempt } });
        if (attempt < 2) await sleep(2000);
      }
    }
  }
  if (browser) await browser.close().catch(() => {});
  const artifact = sanitizeArtifact(report);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(artifact, null, 2));
  console.log(JSON.stringify({ auth: artifact.auth, items: Object.fromEntries(Object.entries(artifact.items).map(([k, v]) => [k, v.status])), errors: artifact.errors, matrixInvalidRows: artifact.matrix?.invalidRows || [], harnessFailure: artifact.harnessFailure, cleanup: artifact.cleanup, out: OUT }));
  if (artifact.harnessFailure || cleanupFailed) process.exitCode = 1;
}
