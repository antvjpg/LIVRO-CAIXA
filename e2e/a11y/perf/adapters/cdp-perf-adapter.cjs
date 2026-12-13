'use strict';

/* C.O.D.E. PERF — adapter CDP real (capability `cdp`).
 *
 * Reutiliza a infraestrutura existente de e2e/cdp/:
 *   cdp-protocol.cjs  -> validateSession, evaluate, navigateAndWait, setViewport
 *   app-readiness.cjs -> waitForApp (prontidão canônica do app)
 *
 * Toda instrumentação acontece em memória, via Runtime.evaluate, e é
 * desfeita ao final (wrappers de render e observers de PerformanceObserver).
 * Nenhum arquivo de js/, style/, index.html ou do worker é alterado.
 *
 * O adapter NÃO classifica rápido/lento e NÃO deriva PASS. Ele devolve
 * métricas descritivas; os thresholds pedidos em performanceScope são
 * avaliados aqui e gravados em performance.meta.thresholds (limit, observed,
 * available, exceeded) apenas como orientação de relatório: nunca alteram
 * executionStatus nem viram PASS.
 */

const { validateSession, evaluate, navigateAndWait, setViewport, startScreencast, waitForEvent } = require('../../../cdp/core/cdp-protocol.cjs');
const { waitForApp } = require('../../../cdp/core/app-readiness.cjs');
const { PERFORMANCE_DIMENSIONS } = require('../core/request-contract.cjs');
const {
  roundMs,
  summarizeDurations,
  summarizeFrames,
  summarizeHeapSamples,
  computeTbt,
  summarizeFilmstrip,
  rankMeasures,
} = require('../core/metrics.cjs');
const { summarizeVitals } = require('../core/vitals.cjs');
const { evaluateThresholds } = require('../core/thresholds.cjs');

const DEFAULT_DIMENSIONS = Object.freeze(['component', 'animation', 'longtask', 'paint']);
const DEFAULT_TABS = Object.freeze([
  'inicio', 'caixa', 'dash', 'cards', 'bills', 'receivables', 'pockets', 'invest', 'goals', 'profile',
]);
const TAB_SETTLE_MS = 150;
const NAVIGATION_TIMEOUT_MS = 45_000;

/* Teto por buffer de observação. Ao atingir o limite o item novo é contado em
 * `dropped` (e devolvido em `collect`), para que o resultado nunca pareça
 * completo quando houve truncamento. */
const BUFFER_LIMITS = Object.freeze({
  render: 5000,
  frames: 5000,
  longTasks: 1000,
  lcpCandidates: 500,
  layoutShifts: 1000,
  events: 5000,
  loafFrames: 1000,
  animations: 500,
});

/* Métricas de tempo do Performance.getMetrics vêm em segundos. */
const CDP_TIME_METRICS = Object.freeze([
  'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration', 'TaskDuration',
]);

/* Trace agregado de forma incremental: os eventos são resumidos e descartados
 * na chegada, nunca acumulados. O teto evita crescimento sem limite. */
const TRACE_CATEGORIES = Object.freeze(['devtools.timeline', 'disabled-by-default-devtools.timeline']);
const TRACE_PHASES = Object.freeze({
  scripting: Object.freeze(['EvaluateScript', 'FunctionCall', 'v8.run', 'ScriptEvaluation']),
  styling: Object.freeze(['UpdateLayoutTree', 'RecalculateStyles']),
  layout: Object.freeze(['Layout', 'InvalidateLayout']),
  painting: Object.freeze(['Paint', 'CompositeLayers', 'RasterTask']),
});
const TRACE_INTERESTING = new Set([
  ...Object.values(TRACE_PHASES).flat(),
  'Task', 'ParseHTML',
]);
const TRACE_MAX_EVENTS = 300_000;

/* Executa uma interação sob Tracing e devolve só a agregação. */
async function collectTrace(session, runInteraction) {
  const byName = new Map();
  const longest = [];
  let eventCount = 0;
  let capped = false;

  const onData = (payload) => {
    const values = payload && Array.isArray(payload.value) ? payload.value : [];
    for (const event of values) {
      eventCount += 1;
      if (eventCount > TRACE_MAX_EVENTS) { capped = true; continue; }
      const name = event && event.name;
      if (typeof name !== 'string' || !TRACE_INTERESTING.has(name)) continue;
      const durationMs = Number.isFinite(event.dur) ? event.dur / 1000 : 0;
      const entry = byName.get(name) || { count: 0, totalMs: 0, maxMs: 0 };
      entry.count += 1;
      entry.totalMs += durationMs;
      if (durationMs > entry.maxMs) entry.maxMs = durationMs;
      byName.set(name, entry);
      if (durationMs > 0) {
        longest.push({
          name,
          durationMs,
          url: event.args && event.args.data ? event.args.data.url || null : null,
          functionName: event.args && event.args.data ? event.args.data.functionName || null : null,
        });
        longest.sort((a, b) => b.durationMs - a.durationMs);
        if (longest.length > 10) longest.length = 10;
      }
    }
  };

  session.on('Tracing.dataCollected', onData);
  try {
    /* traceConfig é o formato aceito pelo Chromium atual; o parâmetro legado
       `categories` é rejeitado com "Invalid parameters" (verificado em runtime). */
    await session.send('Tracing.start', {
      traceConfig: { includedCategories: [...TRACE_CATEGORIES], transferMode: 'ReportEvents' },
    });
  } catch (e) {
    session.off('Tracing.dataCollected', onData);
    await runInteraction();
    return { error: e.message };
  }
  try {
    await runInteraction();
  } finally {
    const complete = waitForEvent(session, 'Tracing.tracingComplete', { timeoutMs: 30_000 }).catch(() => null);
    try { await session.send('Tracing.end'); } catch (_) {}
    await complete;
    session.off('Tracing.dataCollected', onData);
  }

  const phases = {};
  for (const [phase, names] of Object.entries(TRACE_PHASES)) {
    let totalMs = 0;
    for (const name of names) {
      const entry = byName.get(name);
      if (entry) totalMs += entry.totalMs;
    }
    phases[phase] = roundMs(totalMs);
  }
  const summary = {};
  for (const [name, entry] of byName) {
    summary[name] = { count: entry.count, totalMs: roundMs(entry.totalMs), maxMs: roundMs(entry.maxMs) };
  }
  return {
    categories: [...TRACE_CATEGORIES],
    eventCount,
    capped,
    phases,
    byName: summary,
    longest: longest.map((item) => ({ ...item, durationMs: roundMs(item.durationMs) })),
  };
}

const PAGE_SCRIPTS = Object.freeze({
  now: 'performance.now()',

  install: `/*PERF:install*/
(() => {
  const LIMITS = ${JSON.stringify(BUFFER_LIMITS)};
  const state = window.__codePerf = {
    render: [], frames: [], longTasks: [], lcpCandidates: [], layoutShifts: [], events: [],
    loafFrames: [], firstInput: null, dropped: {},
    animations: new Map(), renderNames: [], installedAt: performance.now(),
  };
  const push = (bucket, item) => {
    const limit = LIMITS[bucket];
    if (Number.isFinite(limit) && state[bucket].length >= limit) {
      state.dropped[bucket] = (state.dropped[bucket] || 0) + 1;
      return;
    }
    state[bucket].push(item);
  };
  for (const name of Object.keys(window)) {
    if (!/^render[A-Z]/.test(name)) continue;
    const original = window[name];
    if (typeof original !== 'function' || original.__codePerfWrapped) continue;
    const wrapped = function (...args) {
      const startTime = performance.now();
      try { return original.apply(this, args); }
      finally { push('render', { name, startTime, duration: performance.now() - startTime }); }
    };
    Object.defineProperty(wrapped, '__codePerfWrapped', { value: true });
    Object.defineProperty(wrapped, '__codePerfOriginal', { value: original });
    window[name] = wrapped;
    state.renderNames.push(name);
  }
  state.frameLoop = true;
  /* Identidade por objeto: elementos e animações recebem um número interno
     estável (WeakMap), nunca um id novo no DOM. Dois elementos do mesmo tipo
     com animações simultâneas e tempos iguais não colidem. */
  const elementIds = new WeakMap();
  const animationIds = new WeakMap();
  let nextElementId = 0;
  let nextAnimationId = 0;
  const frame = (t) => {
    if (!state.frameLoop) return;
    push('frames', t);
    const animations = document.getAnimations ? document.getAnimations() : [];
    for (const animation of animations) {
      const effect = animation.effect;
      const target = effect && effect.target;
      const timing = effect ? effect.getTiming() : {};
      if (target && !elementIds.has(target)) elementIds.set(target, ++nextElementId);
      if (!animationIds.has(animation)) animationIds.set(animation, ++nextAnimationId);
      const key = String(animationIds.get(animation));
      if (!state.animations.has(key) && state.animations.size >= LIMITS.animations) {
        state.dropped.animations = (state.dropped.animations || 0) + 1;
        continue;
      }
      const previous = state.animations.get(key);
      const ctor = animation.constructor && animation.constructor.name;
      state.animations.set(key, {
        name: animation.animationName || animation.transitionProperty || ctor || 'animation',
        target: target ? target.tagName.toLowerCase() + (target.id ? '#' + target.id : '') : null,
        elementRef: target ? 'el-' + elementIds.get(target) : null,
        type: ctor === 'CSSAnimation' ? 'css-animation' : (ctor === 'CSSTransition' ? 'css-transition' : 'waapi'),
        declaredDurationMs: typeof timing.duration === 'number' ? timing.duration : null,
        delayMs: typeof timing.delay === 'number' ? timing.delay : null,
        iterations: timing.iterations ?? null,
        fill: timing.fill ?? null,
        easing: timing.easing ?? null,
        playState: animation.playState,
        startTime: previous ? previous.startTime : t,
        endTime: t,
        measuredDurationMs: previous ? t - previous.startTime : 0,
      });
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  try {
    state.longTaskObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        push('longTasks', {
          startTime: entry.startTime,
          duration: entry.duration,
          attribution: entry.attribution ? entry.attribution.map((a) => ({
            name: a.name, containerType: a.containerType, containerSrc: a.containerSrc, containerId: a.containerId,
          })) : undefined,
        });
      }
    });
    state.longTaskObserver.observe({ type: 'longtask', buffered: true });
  } catch (e) { state.longTaskError = String((e && e.message) || e); }
  try {
    state.lcpObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        push('lcpCandidates', { startTime: entry.startTime, size: entry.size, id: entry.id || null, url: entry.url || null });
      }
    });
    state.lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
  } catch (e) { state.lcpError = String((e && e.message) || e); }
  try {
    state.layoutShiftObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        push('layoutShifts', {
          startTime: entry.startTime,
          value: entry.value,
          hadRecentInput: entry.hadRecentInput,
          sources: (entry.sources || []).slice(0, 5).map((source) => ({
            node: source.node ? source.node.tagName.toLowerCase() + (source.node.id ? '#' + source.node.id : '') : null,
            previousRect: source.previousRect ? {
              x: source.previousRect.x, y: source.previousRect.y,
              width: source.previousRect.width, height: source.previousRect.height,
            } : null,
            currentRect: source.currentRect ? {
              x: source.currentRect.x, y: source.currentRect.y,
              width: source.currentRect.width, height: source.currentRect.height,
            } : null,
          })),
        });
      }
    });
    state.layoutShiftObserver.observe({ type: 'layout-shift', buffered: true });
  } catch (e) { state.layoutShiftError = String((e && e.message) || e); }
  try {
    state.eventObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        /* interactionId 0/ausente significa "sem identidade de interação" no
           navegador; não é convertido em uma identidade artificial. */
        const interactionId = Number.isFinite(entry.interactionId) && entry.interactionId > 0
          ? entry.interactionId
          : null;
        push('events', { name: entry.name, startTime: entry.startTime, duration: entry.duration, interactionId });
      }
    });
    state.eventObserver.observe({ type: 'event', buffered: true, durationThreshold: 16 });
  } catch (e) { state.eventError = String((e && e.message) || e); }
  try {
    state.firstInputObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        state.firstInput = { name: entry.name, startTime: entry.startTime, processingStart: entry.processingStart, duration: entry.duration };
      }
    });
    state.firstInputObserver.observe({ type: 'first-input', buffered: true });
  } catch (e) { state.firstInputError = String((e && e.message) || e); }
  try {
    state.loafObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        push('loafFrames', {
          startTime: entry.startTime,
          duration: entry.duration,
          blockingDuration: entry.blockingDuration,
          renderStart: entry.renderStart,
          styleAndLayoutStart: entry.styleAndLayoutStart,
          scripts: (entry.scripts || []).map((s) => ({
            invoker: s.invoker,
            sourceURL: s.sourceURL,
            sourceFunctionName: s.sourceFunctionName,
            sourceCharPosition: s.sourceCharPosition,
            duration: s.duration,
            forcedStyleAndLayoutDuration: s.forcedStyleAndLayoutDuration,
          })),
        });
      }
    });
    state.loafObserver.observe({ type: 'long-animation-frame', buffered: true });
  } catch (e) { state.loafError = String((e && e.message) || e); }
  return { renderNames: state.renderNames.slice(), installedAt: state.installedAt };
})()`,

  uninstall: `/*PERF:uninstall*/
(() => {
  const state = window.__codePerf;
  if (!state) return { restored: 0 };
  state.frameLoop = false;
  for (const name of state.renderNames) {
    const current = window[name];
    if (current && current.__codePerfWrapped && current.__codePerfOriginal) window[name] = current.__codePerfOriginal;
  }
  for (const key of ['longTaskObserver', 'lcpObserver', 'layoutShiftObserver', 'eventObserver', 'firstInputObserver', 'loafObserver']) {
    const observer = state[key];
    if (observer) { try { observer.disconnect(); } catch (e) {} }
  }
  const restored = state.renderNames.length;
  delete window.__codePerf;
  return { restored };
})()`,

  collect: `/*PERF:collect*/
(() => {
  const state = window.__codePerf || null;
  const navigationEntry = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  return {
    render: state ? state.render.slice() : [],
    frames: state ? state.frames.slice() : [],
    longTasks: state ? state.longTasks.slice() : [],
    animations: state ? Array.from(state.animations.values()) : [],
    lcpCandidates: state ? state.lcpCandidates.slice() : [],
    layoutShifts: state ? state.layoutShifts.slice() : [],
    events: state ? state.events.slice() : [],
    loafFrames: state ? state.loafFrames.slice() : [],
    firstInput: state ? state.firstInput : null,
    dropped: state ? { ...state.dropped } : {},
    longTaskError: state ? state.longTaskError || null : null,
    lcpError: state ? state.lcpError || null : null,
    layoutShiftError: state ? state.layoutShiftError || null : null,
    eventError: state ? state.eventError || null : null,
    firstInputError: state ? state.firstInputError || null : null,
    loafError: state ? state.loafError || null : null,
    paint: (performance.getEntriesByType ? performance.getEntriesByType('paint') : []).map((e) => ({
      name: e.name, entryType: e.entryType, startTime: e.startTime, duration: e.duration || 0,
    })),
    resources: (performance.getEntriesByType ? performance.getEntriesByType('resource') : []).map((e) => {
      let name = e.name;
      try { name = new URL(e.name).pathname; } catch (_) {}
      return {
        name,
        initiatorType: e.initiatorType,
        startTime: e.startTime,
        duration: e.duration,
        transferSize: e.transferSize,
        encodedBodySize: e.encodedBodySize,
        decodedBodySize: e.decodedBodySize,
      };
    }),
    navigation: navigationEntry ? {
      startTime: navigationEntry.startTime,
      responseStart: navigationEntry.responseStart,
      domContentLoadedEventEnd: navigationEntry.domContentLoadedEventEnd,
      loadEventEnd: navigationEntry.loadEventEnd,
      type: navigationEntry.type,
    } : null,
    timeOrigin: performance.timeOrigin,
    now: performance.now(),
    reducedMotion: window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : null,
    heap: performance.memory ? {
      usedJSHeapSize: performance.memory.usedJSHeapSize,
      totalJSHeapSize: performance.memory.totalJSHeapSize,
      jsHeapSizeLimit: performance.memory.jsHeapSizeLimit,
    } : null,
    userAgent: navigator.userAgent,
  };
})()`,
});

/* Interação real: clica no controle de navegação via Input (eventos
 * confiáveis, os mesmos que alimentam o INP). Sem controle clicável, o
 * consumidor cai para window.switchTab e registra a diferença. */
function targetScript(tab) {
  return `/*PERF:target*/
(() => {
  const el = document.querySelector('[data-destination=${JSON.stringify(tab)}]');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  const x = r.x + r.width / 2;
  const y = r.y + r.height / 2;
  if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return null;
  const top = document.elementFromPoint(x, y);
  if (!top || !(el === top || el.contains(top))) return null;
  return { x, y };
})()`;
}

function fallbackScript(tab) {
  return `/*PERF:switch*/
(() => {
  try { window.switchTab(${JSON.stringify(tab)}); return { ok: true }; }
  catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
})()`;
}

const HEAP_SCRIPT = '/*PERF:heap*/ performance.memory ? performance.memory.usedJSHeapSize : null';

/* Resolve os alvos pedidos no escopo: seletor CSS ou id de painel. Cada alvo
 * precisa existir e mapear para um controle [data-destination] (a aba que será
 * interagida); alvo não resolvido é recusado, nunca trocado por medição
 * silenciosamente global. */
function targetsScript(targets) {
  return `/*PERF:targets*/
(() => {
  const targets = ${JSON.stringify(targets)};
  return targets.map((target, index) => {
    let el = null;
    if (target && typeof target.selector === 'string') {
      try { el = document.querySelector(target.selector); }
      catch (e) { return { index, found: false, error: 'selector_invalid' }; }
    } else if (target && typeof target.panelId === 'string') {
      el = document.getElementById(target.panelId);
    }
    if (!el) return { index, found: false, error: null };
    const control = el.matches && el.matches('[data-destination]')
      ? el
      : (el.querySelector ? el.querySelector('[data-destination]') : null);
    return { index, found: true, tab: control ? control.getAttribute('data-destination') : null };
  });
})()`;
}

/* Contadores da janela de interação: lidos antes e depois de cada troca de aba
 * para derivar métricas por soft navigation (render, long tasks, layout shift). */
const COUNTERS_SCRIPT = `/*PERF:counters*/
(() => {
  const s = window.__codePerf;
  if (!s) return null;
  return {
    at: performance.now(),
    renders: s.render.length,
    longTasks: s.longTasks.length,
    longTaskMs: s.longTasks.reduce((total, e) => total + e.duration, 0),
    layoutShift: s.layoutShifts.reduce((total, e) => e.hadRecentInput ? total : total + e.value, 0),
  };
})()`;

function waitScript(ms) {
  return `/*PERF:wait*/ new Promise((resolve) => setTimeout(resolve, ${ms}))`;
}

function resolveDimensions(request) {
  const requested = request.performanceScope && request.performanceScope.dimensions;
  if (Array.isArray(requested) && requested.length > 0) {
    return PERFORMANCE_DIMENSIONS.filter((dimension) => requested.includes(dimension));
  }
  return [...DEFAULT_DIMENSIONS];
}

function mapCdpMetrics(response) {
  const metrics = Array.isArray(response && response.metrics) ? response.metrics : [];
  const byName = new Map(metrics.map((metric) => [metric.name, metric.value]));
  const times = {};
  for (const name of CDP_TIME_METRICS) {
    const value = byName.get(name);
    if (typeof value === 'number' && Number.isFinite(value)) times[name] = value * 1000;
  }
  const heapUsedBytes = byName.get('JSHeapUsedSize');
  return {
    times,
    heapUsedBytes: typeof heapUsedBytes === 'number' && Number.isFinite(heapUsedBytes) ? heapUsedBytes : null,
  };
}

function bootMeasures(navigation, appReadyAt) {
  const measures = [];
  if (navigation) {
    const response = navigation.responseStart;
    const dcl = navigation.domContentLoadedEventEnd;
    const load = navigation.loadEventEnd;
    if (Number.isFinite(response)) {
      measures.push({ name: 'boot.response', startTime: 0, duration: roundMs(response), detail: { phase: 'mount', mark: 'responseStart' } });
    }
    if (Number.isFinite(dcl) && Number.isFinite(response)) {
      measures.push({ name: 'boot.domContentLoaded', startTime: roundMs(response), duration: roundMs(dcl - response), detail: { phase: 'mount', mark: 'domContentLoadedEventEnd' } });
    }
    if (Number.isFinite(load) && Number.isFinite(dcl)) {
      measures.push({ name: 'boot.load', startTime: roundMs(dcl), duration: roundMs(load - dcl), detail: { phase: 'mount', mark: 'loadEventEnd' } });
    }
    if (Number.isFinite(appReadyAt) && Number.isFinite(load)) {
      measures.push({ name: 'boot.appReady', startTime: roundMs(load), duration: roundMs(appReadyAt - load), detail: { phase: 'mount', mark: 'waitForApp' } });
      return measures;
    }
  }
  if (Number.isFinite(appReadyAt)) {
    measures.push({ name: 'boot.appReady', startTime: 0, duration: roundMs(appReadyAt), detail: { phase: 'mount', mark: 'waitForApp' } });
  }
  return measures;
}

function aggregateRenders(calls) {
  const groups = new Map();
  for (const call of calls) {
    if (!call || typeof call.name !== 'string' || !Number.isFinite(call.duration)) continue;
    const group = groups.get(call.name) || { name: call.name, startTime: call.startTime, durations: [] };
    if (Number.isFinite(call.startTime)) group.startTime = Math.min(group.startTime, call.startTime);
    group.durations.push(call.duration);
    groups.set(call.name, group);
  }
  const measures = [];
  for (const group of groups.values()) {
    const summary = summarizeDurations(group.durations);
    measures.push({
      name: `render.${group.name}`,
      startTime: roundMs(group.startTime),
      duration: summary.totalMs,
      detail: { phase: 'update', calls: summary.count, maxMs: summary.maxMs, p95Ms: summary.p95Ms, medianMs: summary.medianMs },
    });
  }
  return rankMeasures(measures);
}

function cdpTimeMeasures(cdpMetrics) {
  if (!cdpMetrics) return [];
  return Object.entries(cdpMetrics.times).map(([name, valueMs]) => ({
    name: `cdp.${name}`,
    startTime: 0,
    duration: roundMs(valueMs),
    detail: { phase: 'unknown', source: 'Performance.getMetrics' },
  }));
}

function animationRecords(animations, reducedMotionActive) {
  return animations
    .filter((record) => record && typeof record === 'object')
    .map((record) => ({
      name: record.name ?? null,
      target: record.target ?? null,
      type: record.type ?? 'unknown',
      declaredDurationMs: Number.isFinite(record.declaredDurationMs) ? roundMs(record.declaredDurationMs) : null,
      measuredDurationMs: Number.isFinite(record.measuredDurationMs) ? roundMs(record.measuredDurationMs) : null,
      delayMs: Number.isFinite(record.delayMs) ? roundMs(record.delayMs) : null,
      startTime: Number.isFinite(record.startTime) ? roundMs(record.startTime) : null,
      endTime: Number.isFinite(record.endTime) ? roundMs(record.endTime) : null,
      playState: record.playState ?? null,
      iterations: record.iterations ?? null,
      fill: record.fill ?? null,
      easing: record.easing ?? null,
      reducedMotionActive,
      /* Supressão observável: reduced motion ativo E animação declarada sem
         duração. Uma animação com duração sob reduced motion NÃO é marcada
         como suprimida: é um achado para o humano, nunca um PASS. */
      suppressed: reducedMotionActive === true && record.declaredDurationMs === 0,
    }));
}

/* Delta da janela de interação: cada aba vira uma soft navigation observada. */
function deltaCounters(before, after) {
  if (!before || !after) return null;
  return {
    settleMs: roundMs(after.at - before.at),
    renders: after.renders - before.renders,
    longTasks: after.longTasks - before.longTasks,
    longTaskMs: roundMs(after.longTaskMs - before.longTaskMs),
    layoutShift: Math.round((after.layoutShift - before.layoutShift) * 10000) / 10000,
  };
}

function sanitizeLoaf(entry) {
  return {
    startTime: roundMs(entry.startTime),
    duration: roundMs(entry.duration),
    blockingDuration: roundMs(entry.blockingDuration),
    renderStart: roundMs(entry.renderStart),
    styleAndLayoutStart: roundMs(entry.styleAndLayoutStart),
    scripts: Array.isArray(entry.scripts)
      ? entry.scripts.map((script) => ({
        invoker: script.invoker ?? null,
        sourceURL: script.sourceURL ?? null,
        sourceFunctionName: script.sourceFunctionName ?? null,
        sourceCharPosition: script.sourceCharPosition ?? null,
        duration: roundMs(script.duration),
        forcedStyleAndLayoutDuration: roundMs(script.forcedStyleAndLayoutDuration),
      }))
      : [],
  };
}

function sanitizeLongTask(entry) {  return {
    startTime: roundMs(entry.startTime),
    duration: roundMs(entry.duration),
    attribution: Array.isArray(entry.attribution)
      ? entry.attribution.map((item) => ({
        name: item.name ?? null,
        containerType: item.containerType ?? null,
        containerSrc: item.containerSrc ?? null,
        containerId: item.containerId ?? null,
      }))
      : undefined,
  };
}

function createCdpPerfAdapter(options = {}) {
  const {
    session,
    tabs = DEFAULT_TABS,
    tabSettleMs = TAB_SETTLE_MS,
    waitForAppOptions = {},
    now = () => new Date(),
  } = options;
  validateSession(session, 'cdp-perf-adapter');

  async function pageNow() {
    const result = await evaluate(session, PAGE_SCRIPTS.now);
    if (result.error) return null;
    return typeof result.value === 'number' ? result.value : null;
  }

  async function heapNow() {
    const result = await evaluate(session, HEAP_SCRIPT);
    if (result.error) return null;
    return typeof result.value === 'number' ? result.value : null;
  }

  async function countersNow() {
    const result = await evaluate(session, COUNTERS_SCRIPT);
    if (result.error) return null;
    return result.value && typeof result.value === 'object' ? result.value : null;
  }

  /* Alvos do escopo restringem QUAIS abas são interagidas. Métricas de página
     (frames, long tasks, paint) continuam globais ao documento: os observers
     do navegador não são escopáveis por elemento sem mudar o significado da
     medição, e isso é declarado na nota do resultado. */
  async function resolveTabList(request, notes) {
    const requested = request.performanceScope && request.performanceScope.targets;
    if (!Array.isArray(requested) || requested.length === 0) return { tabs: [...tabs], targetsResolved: null };
    const resolved = await evaluate(session, targetsScript(requested));
    if (resolved.error) throw new Error(`cdp-perf-adapter: falha ao resolver performanceScope.targets: ${resolved.error}`);
    const items = Array.isArray(resolved.value) ? resolved.value : [];
    for (let index = 0; index < requested.length; index += 1) {
      const item = items.find((entry) => entry && entry.index === index);
      if (!item || item.found !== true) {
        const detail = item && item.error ? ` (${item.error})` : '';
        throw new Error(`cdp-perf-adapter: performanceScope.targets[${index}] não encontrado na página${detail}`);
      }
      if (typeof item.tab !== 'string' || item.tab === '') {
        throw new Error(`cdp-perf-adapter: performanceScope.targets[${index}] não mapeia para uma aba monitorável`);
      }
    }
    const scoped = [...new Set(items.map((item) => item.tab))];
    notes.push(`targets: ${requested.length} alvo(s) restringem as interações às abas ${scoped.join(', ')}; métricas de página continuam globais`);
    return { tabs: scoped, targetsResolved: scoped };
  }

  async function collect(request) {
    const dimensions = resolveDimensions(request);
    const notes = [];
    const viewport = request.viewport;

    await setViewport(session, {
      width: viewport.width,
      height: viewport.height,
      deviceScaleFactor: viewport.deviceScaleFactor ?? 1,
      mobile: viewport.isMobile === true,
    });

    const cpuThrottlingRate = request.configuration && request.configuration.values
      ? request.configuration.values.cpuThrottlingRate
      : undefined;
    if (cpuThrottlingRate !== undefined) {
      await session.send('Emulation.setCPUThrottlingRate', { rate: cpuThrottlingRate });
      notes.push(`CPU throttling: ${cpuThrottlingRate}x`);
    }

    const reducedMotionConfig = request.configuration && request.configuration.values
      ? request.configuration.values.reducedMotion
      : undefined;
    let reducedMotionForced;
    if (reducedMotionConfig !== undefined) {
      reducedMotionForced = reducedMotionConfig === true || reducedMotionConfig === 'reduce' ? 'reduce' : 'no-preference';
      await session.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: reducedMotionForced }],
      });
      notes.push(`prefers-reduced-motion emulado: ${reducedMotionForced}`);
    }

    if (!request.target || typeof request.target.url !== 'string') {
      throw new Error('cdp-perf-adapter: target.url é obrigatório para navegar (target.kind route não é suportado nesta etapa)');
    }

    await session.send('Page.enable');
    await session.send('Performance.enable');
    await navigateAndWait(session, request.target.url, { timeoutMs: NAVIGATION_TIMEOUT_MS });
    await waitForApp(session, waitForAppOptions);
    const appReadyAt = await pageNow();
    const tabPlan = await resolveTabList(request, notes);

    let instrumentationError = null;
    const install = await evaluate(session, PAGE_SCRIPTS.install);
    if (install.error) instrumentationError = install.error;
    else if (install.value && Array.isArray(install.value.renderNames) && install.value.renderNames.length === 0) {
      notes.push('component: nenhuma função render* global encontrada para instrumentar');
    }

    const interactions = [];
    let traceSummary = null;
    const filmFrames = [];
    let screencast = null;
    if (dimensions.includes('animation') && !instrumentationError) {
      try {
        screencast = await startScreencast(session, {
          format: 'jpeg',
          quality: 20,
          maxWidth: 200,
          maxHeight: 400,
          onFrame: ({ metadata }) => {
            if (metadata && Number.isFinite(metadata.timestamp)) filmFrames.push(metadata.timestamp);
          },
        });
      } catch (e) {
        notes.push(`filmstrip: screencast indisponível (${e.message})`);
      }
    }
    const needsInteractions = dimensions.some((dimension) => ['component', 'animation', 'memory', 'longtask', 'trace'].includes(dimension));
    if (needsInteractions && !instrumentationError) {
      for (const tab of tabPlan.tabs) {
        const before = await heapNow();
        const countersBefore = await countersNow();
        let how = 'switchTab';
        const step = async () => {
          how = 'switchTab';
          const target = await evaluate(session, targetScript(tab));
          if (target.error) {
            notes.push(`interaction ${tab}: ${target.error}`);
          } else if (target.value && Number.isFinite(target.value.x) && Number.isFinite(target.value.y)) {
            try {
              await session.send('Input.dispatchMouseEvent', {
                type: 'mousePressed', x: target.value.x, y: target.value.y, button: 'left', clickCount: 1, buttons: 1,
              });
              await session.send('Input.dispatchMouseEvent', {
                type: 'mouseReleased', x: target.value.x, y: target.value.y, button: 'left', clickCount: 1, buttons: 0,
              });
              how = 'input-click';
            } catch (e) {
              notes.push(`interaction ${tab}: Input falhou (${e.message}); usando switchTab`);
            }
          }
          if (how !== 'input-click') {
            const fallback = await evaluate(session, fallbackScript(tab));
            if (fallback.error) notes.push(`interaction ${tab}: ${fallback.error}`);
            else if (fallback.value && fallback.value.ok === false) notes.push(`interaction ${tab}: ${fallback.value.error}`);
          }
          await evaluate(session, waitScript(tabSettleMs));
        };
        /* Trace incremental em uma única interação: agrega e descarta eventos. */
        if (dimensions.includes('trace') && traceSummary === null) traceSummary = await collectTrace(session, step);
        else await step();
        const countersAfter = await countersNow();
        const after = await heapNow();
        interactions.push({ tab, how, before, after, counters: deltaCounters(countersBefore, countersAfter) });
      }
      const clicked = interactions.filter((item) => item.how === 'input-click').length;
      if (clicked < interactions.length) {
        notes.push(`interaction: ${clicked} clique(s) real(is) via Input; ${interactions.length - clicked} troca(s) programática(s)`);
      }
    }
    if (screencast) {
      try { await screencast.stop(); } catch (e) { notes.push(`filmstrip: falha ao parar screencast (${e.message})`); }
    }

    let collected = null;
    try {
      const result = await evaluate(session, PAGE_SCRIPTS.collect);
      if (result.error) notes.push(`collect: ${result.error}`);
      else collected = result.value;
    } finally {
      const uninstall = await evaluate(session, PAGE_SCRIPTS.uninstall);
      if (uninstall.error) notes.push(`uninstall: ${uninstall.error}`);
    }

    let cdpMetrics = null;
    try {
      cdpMetrics = mapCdpMetrics(await session.send('Performance.getMetrics'));
    } catch (e) {
      notes.push(`Performance.getMetrics: ${e.message}`);
    }

    const renderCalls = collected && Array.isArray(collected.render) ? collected.render : [];
    const frames = collected && Array.isArray(collected.frames) ? collected.frames : [];
    const longTasks = collected && Array.isArray(collected.longTasks) ? collected.longTasks : [];
    const animations = collected && Array.isArray(collected.animations) ? collected.animations : [];
    const loafFrames = collected && Array.isArray(collected.loafFrames) ? collected.loafFrames : [];
    const reducedMotionActive = collected ? collected.reducedMotion === true : false;
    const navigation = collected ? collected.navigation : null;
    const performance = {};

    if (dimensions.includes('component') || dimensions.includes('longtask')) {
      const component = {};
      if (dimensions.includes('component')) {
        component.measures = [
          ...bootMeasures(navigation, appReadyAt),
          ...aggregateRenders(renderCalls),
          ...cdpTimeMeasures(cdpMetrics),
        ];
        const summary = summarizeDurations(renderCalls.map((call) => call.duration));
        if (summary) component.summary = summary;
        /* Soft navigation observada por janela de interação (sem API experimental):
           render, long tasks e layout shift entre antes e depois de cada aba. */
        component.interactions = interactions.map((item) => ({
          tab: item.tab,
          how: item.how,
          ...(item.counters || {}),
        }));
        if (!Number.isFinite(appReadyAt)) notes.push('boot: performance.now() indisponível após waitForApp');
      }
      if (dimensions.includes('longtask')) {
        component.longTasks = longTasks.map(sanitizeLongTask);
        const fcpEntry = collected && Array.isArray(collected.paint)
          ? collected.paint.find((entry) => entry.name === 'first-contentful-paint')
          : null;
        component.blocking = computeTbt(longTasks, fcpEntry ? fcpEntry.startTime : null);
        component.loaf = loafFrames.map(sanitizeLoaf);
        if (component.longTasks.length === 0) notes.push('longtask: nenhuma long task observada');
      }
      performance.component = component;
    }

    if (dimensions.includes('animation')) {
      const records = animationRecords(animations, reducedMotionActive);
      const frameSummary = summarizeFrames(frames);
      performance.animation = {
        records,
        summary: {
          count: records.length,
          withJank: frameSummary.droppedFrames,
          suppressedCount: records.filter((record) => record.suppressed).length,
          maxDroppedFrames: frameSummary.maxDroppedFrames,
          frames: frameSummary,
          filmstrip: filmFrames.length > 0 ? summarizeFilmstrip(filmFrames) : null,
        },
      };
      if (records.length === 0) notes.push('animation: nenhuma animação observada durante as interações');
      if (filmFrames.length === 0) notes.push('filmstrip: nenhum frame de screencast capturado');
    }

    if (dimensions.includes('memory')) {
      const samples = interactions
        .filter((item) => Number.isFinite(item.before) && Number.isFinite(item.after))
        .map((item) => ({ tab: item.tab, beforeBytes: item.before, afterBytes: item.after, deltaBytes: item.after - item.before }));
      const memory = { samples };
      const summary = summarizeHeapSamples(samples);
      if (summary) memory.summary = summary;
      if (cdpMetrics && Number.isFinite(cdpMetrics.heapUsedBytes)) memory.heap = { usedBytes: cdpMetrics.heapUsedBytes };
      if (collected && collected.heap) {
        memory.heap = {
          ...(memory.heap || {}),
          usedBytes: collected.heap.usedJSHeapSize,
          totalBytes: collected.heap.totalJSHeapSize,
          limitBytes: collected.heap.jsHeapSizeLimit,
        };
      }
      if (samples.length === 0) notes.push('memory: nenhuma amostra de heap coletada');
      performance.memory = memory;
    }

    if (dimensions.includes('paint')) {
      const entries = collected && Array.isArray(collected.paint) ? collected.paint : [];
      const paint = {
        entries: entries.map((entry) => ({
          name: entry.name,
          entryType: entry.entryType,
          startTime: roundMs(entry.startTime),
          duration: roundMs(entry.duration || 0),
        })),
      };
      const firstPaint = entries.find((entry) => entry.name === 'first-paint');
      const firstContentfulPaint = entries.find((entry) => entry.name === 'first-contentful-paint');
      if (firstPaint) paint.firstPaint = roundMs(firstPaint.startTime);
      if (firstContentfulPaint) paint.firstContentfulPaint = roundMs(firstContentfulPaint.startTime);
      const lcp = collected ? collected.lcpCandidates : null;
      const vitals = summarizeVitals({
        navigation,
        paint: entries,
        lcpCandidates: Array.isArray(lcp) ? lcp : [],
        layoutShifts: collected && Array.isArray(collected.layoutShifts) ? collected.layoutShifts : [],
        events: collected && Array.isArray(collected.events) ? collected.events : [],
        firstInput: collected ? collected.firstInput : null,
      });
      if (vitals.lcp) paint.largestContentfulPaint = vitals.lcp;
      /* Extensão aditiva documentada: vitals no estilo Speed Insights
         (TTFB, FCP, LCP, CLS, FID, INP) calculados localmente. */
      paint.vitals = vitals;

      const layoutShiftEntries = collected && Array.isArray(collected.layoutShifts) ? collected.layoutShifts : [];
      if (layoutShiftEntries.length > 0) {
        paint.layoutShifts = {
          count: layoutShiftEntries.length,
          totalValue: Math.round(
            layoutShiftEntries.filter((entry) => !entry.hadRecentInput).reduce((total, entry) => total + entry.value, 0) * 10000
          ) / 10000,
          top: [...layoutShiftEntries]
            .sort((a, b) => b.value - a.value)
            .slice(0, 5)
            .map((entry) => ({
              startTime: roundMs(entry.startTime),
              value: entry.value,
              hadRecentInput: entry.hadRecentInput === true,
              sources: Array.isArray(entry.sources) ? entry.sources : [],
            })),
        };
      }
      performance.paint = paint;
    }

    if (dimensions.includes('resource')) {
      const entries = collected && Array.isArray(collected.resources) ? collected.resources : [];
      const byInitiator = {};
      for (const entry of entries) {
        const key = entry.initiatorType || 'other';
        const bucket = byInitiator[key] || (byInitiator[key] = { count: 0, transferSizeBytes: 0, durationMs: 0 });
        bucket.count += 1;
        bucket.transferSizeBytes += Number.isFinite(entry.transferSize) ? entry.transferSize : 0;
        bucket.durationMs += Number.isFinite(entry.duration) ? entry.duration : 0;
      }
      for (const bucket of Object.values(byInitiator)) bucket.durationMs = roundMs(bucket.durationMs);
      performance.resource = {
        summary: {
          count: entries.length,
          transferSizeBytes: Object.values(byInitiator).reduce((total, bucket) => total + bucket.transferSizeBytes, 0),
          byInitiator,
        },
        entries: [...entries]
          .sort((a, b) => (b.duration || 0) - (a.duration || 0))
          .slice(0, 10)
          .map((entry) => ({
            name: entry.name,
            initiatorType: entry.initiatorType || 'other',
            startTime: roundMs(entry.startTime),
            duration: roundMs(entry.duration),
            transferSize: Number.isFinite(entry.transferSize) ? entry.transferSize : null,
            encodedBodySize: Number.isFinite(entry.encodedBodySize) ? entry.encodedBodySize : null,
            decodedBodySize: Number.isFinite(entry.decodedBodySize) ? entry.decodedBodySize : null,
          })),
      };
      if (entries.length === 0) notes.push('resource: nenhum recurso observado');
    }

    const scopeCollected = dimensions.filter((dimension) => {
      if (dimension === 'longtask') return !!(performance.component && Array.isArray(performance.component.longTasks));
      return performance[dimension] !== undefined;
    });

    /* Trace agregado (nunca o trace cru): fases e eventos mais longos. */
    if (dimensions.includes('trace')) {
      if (traceSummary && !traceSummary.error) performance.trace = traceSummary;
      else notes.push(`trace: ${traceSummary ? traceSummary.error : 'nenhuma interação disponível'}`);
    }

    performance.meta = {
      collectedAt: now().toISOString(),
      timeOrigin: collected ? collected.timeOrigin : null,
      capabilityId: 'cdp',
      scopeRequested: dimensions,
      scopeCollected,
      reducedMotionActive,
      interactions: interactions.map((item) => item.tab),
      notes,
    };
    if (request.configuration && request.configuration.values && request.configuration.values.sampleIntervalMs !== undefined) {
      performance.meta.sampleIntervalMs = request.configuration.values.sampleIntervalMs;
    }
    if (reducedMotionForced !== undefined) performance.meta.reducedMotionForced = reducedMotionForced;
    if (tabPlan.targetsResolved) performance.meta.targetsResolved = tabPlan.targetsResolved;

    /* Truncamento de buffers: o resultado nunca parece completo quando houve
       descarte; o que foi perdido fica registrado por buffer. */
    const dropped = collected && collected.dropped && typeof collected.dropped === 'object' ? collected.dropped : {};
    if (Object.keys(dropped).length > 0) {
      performance.meta.truncated = dropped;
      notes.push(`buffer truncado: ${Object.entries(dropped).map(([key, count]) => `${key}+${count}`).join(', ')}`);
    }

    /* Thresholds: avaliação descritiva registrada em meta. NÃO altera a
       coleta nem o executionStatus; métrica ausente fica marcada como
       indisponível em vez de ser inventada. */
    const thresholds = request.performanceScope && request.performanceScope.thresholds;
    if (thresholds && typeof thresholds === 'object' && Object.keys(thresholds).length > 0) {
      const frames = performance.animation && performance.animation.summary ? performance.animation.summary.frames : null;
      const longTasks = performance.component && Array.isArray(performance.component.longTasks) ? performance.component.longTasks : null;
      const observations = {
        maxComponentMs: performance.component && performance.component.summary ? performance.component.summary.maxMs : null,
        maxLongTaskMs: longTasks && longTasks.length > 0
          ? Math.max(...longTasks.map((task) => (Number.isFinite(task.duration) ? task.duration : 0)))
          : null,
        maxDroppedFrames: frames ? frames.maxDroppedFrames : null,
        minFps: frames ? frames.fps : null,
        maxFrameMs: frames ? frames.maxFrameMs : null,
      };
      const evaluation = evaluateThresholds(thresholds, observations);
      performance.meta.thresholds = evaluation;
      for (const [key, item] of Object.entries(evaluation)) {
        if (item.exceeded === true) notes.push(`threshold ${key}: observado ${item.observed} fora do limite ${item.limit}`);
        else if (item.available === false) notes.push(`threshold ${key}: métrica indisponível`);
      }
    }

    const operationError = instrumentationError
      ? { name: 'instrumentationFailed', message: instrumentationError }
      : (collected === null ? { name: 'collectionFailed', message: 'collect script returned no data' } : null);

    return {
      performance,
      provenance: {
        capabilityId: 'cdp',
        adapter: 'cdp-perf-adapter',
        protocol: 'Chrome DevTools Protocol',
        userAgent: collected ? collected.userAgent : null,
      },
      operationError,
    };
  }

  return { id: 'cdp', collect };
}

module.exports = {
  createCdpPerfAdapter,
  DEFAULT_TABS,
  DEFAULT_DIMENSIONS,
  BUFFER_LIMITS,
  PAGE_SCRIPTS,
  animationRecords,
  targetsScript,
};
