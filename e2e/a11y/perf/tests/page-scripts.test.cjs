'use strict';

/* Executa os page scripts do adapter CDP em um sandbox vm, sem navegador:
 * document/performance/requestAnimationFrame/PerformanceObserver falsos.
 * Cobre identidade de animações (P08), identidade de interações (P07) e
 * truncamento de buffers (P09). */

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { PAGE_SCRIPTS, BUFFER_LIMITS } = require('../adapters/cdp-perf-adapter.cjs');

function createPageSandbox({ animations = [], reducedMotion = false, entries = {} } = {}) {
  const rafQueue = [];
  const observers = new Map();
  let now = 0;

  class FakePerformanceObserver {
    constructor(callback) {
      this.callback = callback;
    }

    observe(config) {
      observers.set(config.type, this.callback);
    }

    disconnect() {}
  }

  const sandbox = {
    window: { matchMedia: () => ({ matches: reducedMotion }) },
    document: { getAnimations: () => animations },
    performance: { now: () => now, getEntriesByType: (type) => entries[type] || [] },
    navigator: { userAgent: 'test-agent' },
    requestAnimationFrame: (callback) => rafQueue.push(callback),
    PerformanceObserver: FakePerformanceObserver,
  };
  vm.createContext(sandbox);
  vm.runInContext(PAGE_SCRIPTS.install, sandbox);

  return {
    sandbox,
    observers,
    tick(t) {
      now = t;
      const queue = rafQueue.splice(0);
      for (const callback of queue) callback(t);
    },
  };
}

function fakeAnimation({ target, duration = 800, startTime = 0, name = 'pulse', ctor = 'CSSAnimation' }) {
  return {
    effect: { target, getTiming: () => ({ duration, delay: 0, iterations: 1, fill: 'none', easing: 'ease' }) },
    startTime,
    animationName: name,
    playState: 'running',
    constructor: { name: ctor },
  };
}

test('P08 two elements of the same type with simultaneous animations are recorded separately', () => {
  const elementA = { tagName: 'DIV', id: '' };
  const elementB = { tagName: 'DIV', id: '' };
  const animations = [
    fakeAnimation({ target: elementA }),
    fakeAnimation({ target: elementB }),
  ];
  const page = createPageSandbox({ animations });
  page.tick(16);

  const records = [...page.sandbox.window.__codePerf.animations.values()];
  assert.equal(records.length, 2);
  assert.notEqual(records[0].elementRef, records[1].elementRef);
  assert.equal(records[0].target, 'div');
  assert.equal(records[1].target, 'div');
});

test('P08 distinct animations on the same element and repeated animations stay distinct', () => {
  const element = { tagName: 'BUTTON', id: 'save' };
  const animations = [
    fakeAnimation({ target: element, name: 'fade' }),
    fakeAnimation({ target: element, name: 'slide' }),
  ];
  const page = createPageSandbox({ animations });
  page.tick(16);
  assert.equal(page.sandbox.window.__codePerf.animations.size, 2);

  /* Animação repetida: novo objeto Animation para o mesmo efeito não colide
     com o registro anterior. */
  animations.push(fakeAnimation({ target: element, name: 'fade' }));
  page.tick(32);
  assert.equal(page.sandbox.window.__codePerf.animations.size, 3);
});

test('P07 events without interactionId are not turned into an artificial identity', () => {
  const page = createPageSandbox();
  const callback = page.observers.get('event');
  callback({
    getEntries: () => [
      { name: 'click', startTime: 10, duration: 20, interactionId: 0 },
      { name: 'keydown', startTime: 20, duration: 30, interactionId: 7 },
    ],
  });
  const events = page.sandbox.window.__codePerf.events;
  assert.equal(events[0].interactionId, null);
  assert.equal(events[1].interactionId, 7);
});

test('P09 buffers truncate with a recorded count instead of growing silently', () => {
  const page = createPageSandbox();
  for (let index = 1; index <= BUFFER_LIMITS.frames + 100; index += 1) page.tick(index * 16);

  const state = page.sandbox.window.__codePerf;
  assert.equal(state.frames.length, BUFFER_LIMITS.frames);
  assert.equal(state.dropped.frames, 100);

  const callback = page.observers.get('longtask');
  for (let index = 0; index < BUFFER_LIMITS.longTasks + 5; index += 1) {
    callback({ getEntries: () => [{ startTime: index, duration: 60 }] });
  }
  assert.equal(state.longTasks.length, BUFFER_LIMITS.longTasks);
  assert.equal(state.dropped.longTasks, 5);

  const collected = vm.runInContext(PAGE_SCRIPTS.collect, page.sandbox);
  /* Objetos criados no contexto vm têm outro protótipo: compara o conteúdo. */
  assert.deepEqual(JSON.parse(JSON.stringify(collected.dropped)), { frames: 100, longTasks: 5 });
  assert.equal(collected.frames.length, BUFFER_LIMITS.frames);
});
