'use strict';

/* Sessão CDP falsa para testes do adapter sem navegador.
 * Implementa apenas a forma de baixo nível usada por cdp-protocol.cjs:
 * send(method, params), on(event, listener) e off(event, listener).
 * Handlers podem ser sobrescritos por teste; o fallback original é passado
 * como segundo argumento para permitir substituições parciais. */

function evalResult(value) {
  return { result: { value } };
}

function evalError(description) {
  return { exceptionDetails: { exception: { description } } };
}

function fakePage(expression) {
  /* APP_READY_EXPRESSION de e2e/cdp/core/app-readiness.cjs */
  if (expression.includes('paineis') && expression.includes('pronto')) {
    return evalResult({ readyState: 'complete', paineis: 27, pronto: true });
  }
  if (expression.includes('PERF:install')) {
    return evalResult({ renderNames: ['renderLedger', 'renderDashboardTab'], installedAt: 5 });
  }
  if (expression.includes('PERF:uninstall')) {
    return evalResult({ restored: 2 });
  }
  if (expression.includes('PERF:target')) {
    return evalResult({ x: 10, y: 20 });
  }
  if (expression.includes('PERF:switch')) {
    return evalResult({ ok: true });
  }
  if (expression.includes('PERF:counters')) {
    return evalResult({ at: 100, renders: 0, longTasks: 0, longTaskMs: 0, layoutShift: 0 });
  }
  if (expression.includes('PERF:wait')) {
    return evalResult(true);
  }
  if (expression.includes('PERF:heap')) {
    return evalResult(1000000);
  }
  if (expression.includes('PERF:collect')) {
    return evalResult({
      render: [
        { name: 'renderLedger', startTime: 110, duration: 4 },
        { name: 'renderLedger', startTime: 220, duration: 8 },
        { name: 'renderDashboardTab', startTime: 230, duration: 2 },
      ],
      frames: [0, 16, 32, 48, 100, 116],
      animations: [
        { name: 'pulse', target: 'div#card', type: 'css-animation', declaredDurationMs: 800, measuredDurationMs: 96, playState: 'running' },
      ],
      longTasks: [{ startTime: 100, duration: 70, attribution: [] }],
      loafFrames: [
        {
          startTime: 60,
          duration: 120,
          blockingDuration: 70,
          renderStart: 70,
          styleAndLayoutStart: 90,
          scripts: [
            {
              invoker: 'BUTTON.onclick',
              sourceURL: 'http://127.0.0.1/js/app.js',
              sourceFunctionName: 'switchTab',
              sourceCharPosition: 10,
              duration: 30,
              forcedStyleAndLayoutDuration: 5,
            },
          ],
        },
      ],
      firstInput: { name: 'mousedown', startTime: 120, processingStart: 140, duration: 80 },
      lcpCandidates: [{ startTime: 150, size: 1000, id: 'hero', url: null }],
      layoutShifts: [{
        startTime: 100,
        value: 0.05,
        hadRecentInput: false,
        sources: [{ node: 'div#hero', previousRect: { x: 0, y: 0, width: 100, height: 50 }, currentRect: { x: 0, y: 10, width: 100, height: 50 } }],
      }],
      events: [{ name: 'click', startTime: 120, duration: 60, interactionId: 1 }],
      resources: [
        { name: '/js/app.js', initiatorType: 'script', startTime: 10, duration: 30, transferSize: 1000, encodedBodySize: 800, decodedBodySize: 2000 },
        { name: '/style/app.css', initiatorType: 'link', startTime: 5, duration: 10, transferSize: 500, encodedBodySize: 400, decodedBodySize: 900 },
      ],
      paint: [
        { name: 'first-paint', entryType: 'paint', startTime: 50, duration: 0 },
        { name: 'first-contentful-paint', entryType: 'paint', startTime: 80, duration: 0 },
      ],
      navigation: { startTime: 0, responseStart: 20, domContentLoadedEventEnd: 90, loadEventEnd: 120, type: 'navigate' },
      timeOrigin: 1000,
      now: 130,
      reducedMotion: false,
      heap: { usedJSHeapSize: 1000000, totalJSHeapSize: 2000000, jsHeapSizeLimit: 4000000000 },
      userAgent: 'FakeChrome/1.0',
    });
  }
  if (expression.trim() === 'performance.now()') {
    return evalResult(130);
  }
  return evalResult(null);
}

function createFakeCdpSession(overrides = {}) {
  const listeners = new Map();
  const calls = [];
  const emit = (event, payload) => {
    for (const listener of listeners.get(event) || []) listener(payload);
  };
  const defaults = {
    'Page.enable': () => ({}),
    'Performance.enable': () => ({}),
    'Emulation.setDeviceMetricsOverride': () => ({}),
    'Emulation.setEmulatedMedia': () => ({}),
    'Input.dispatchMouseEvent': () => ({}),
    'Emulation.setCPUThrottlingRate': () => ({}),
    'Page.startScreencast': () => {
      emit('Page.screencastFrame', { data: 'AAAA', sessionId: 1, metadata: { timestamp: 10 } });
      emit('Page.screencastFrame', { data: 'AAAA', sessionId: 1, metadata: { timestamp: 10.05 } });
      return {};
    },
    'Page.stopScreencast': () => ({}),
    'Page.screencastFrameAck': () => ({}),
    'Tracing.start': () => {
      emit('Tracing.dataCollected', {
        value: [
          { name: 'FunctionCall', dur: 5000, args: { data: { url: 'http://127.0.0.1/js/app.js', functionName: 'switchTab' } } },
          { name: 'Layout', dur: 2000 },
          { name: 'UpdateLayoutTree', dur: 1000 },
          { name: 'Paint', dur: 500 },
          { name: 'Outro', dur: 100 },
        ],
      });
      return {};
    },
    'Tracing.end': () => {
      emit('Tracing.tracingComplete', {});
      return {};
    },
    'Page.navigate': () => {
      setImmediate(() => emit('Page.loadEventFired', {}));
      return {};
    },
    'Performance.getMetrics': () => ({
      metrics: [
        { name: 'ScriptDuration', value: 0.25 },
        { name: 'LayoutDuration', value: 0.05 },
        { name: 'RecalcStyleDuration', value: 0.02 },
        { name: 'TaskDuration', value: 0.4 },
        { name: 'JSHeapUsedSize', value: 123456 },
      ],
    }),
    'Runtime.evaluate': (params) => fakePage(params.expression),
  };

  return {
    calls,
    async send(method, params = {}) {
      calls.push({ method, params });
      const fallback = defaults[method];
      const handler = overrides[method];
      if (handler) return handler(params, fallback);
      if (!fallback) throw new Error(`fake CDP: método não esperado: ${method}`);
      return fallback(params);
    },
    on(event, listener) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(listener);
    },
    off(event, listener) {
      const set = listeners.get(event);
      if (set) set.delete(listener);
    },
  };
}

module.exports = { createFakeCdpSession, evalResult, evalError };
