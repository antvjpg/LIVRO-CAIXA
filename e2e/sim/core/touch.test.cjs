'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTouch, createPointerTouch } = require('./touch.cjs');
const { createPointer } = require('./pointer.cjs');

function fakeTouch({ failMove = false } = {}) {
  const calls = [];
  let moves = 0;
  const session = {
    send: async (_method, params) => {
      calls.push(params.type);
      if (params.type === 'touchMove' && failMove && ++moves === 1) throw new Error('move failed');
    },
  };
  const page = {
    evaluate: async (fn, arg) => typeof arg === 'string' ? { x: 10, y: 20 } : true,
  };
  return { api: createTouch(session, page), calls };
}

test('swipe envia touchEnd mesmo quando touchMove falha', async () => {
  const { api, calls } = fakeTouch({ failMove: true });
  await assert.rejects(api.swipe('#alvo'), /move failed/);
  assert.deepEqual(calls, ['touchStart', 'touchMove', 'touchEnd']);
});

test('swipe rejeita steps inválido sem iniciar toque', async () => {
  const { api, calls } = fakeTouch();
  await assert.rejects(api.swipe('#alvo', { steps: 0 }), /steps deve ser inteiro positivo/);
  assert.deepEqual(calls, []);
});

test('tap encerra o toque', async () => {
  const { api, calls } = fakeTouch();
  await api.tap('#alvo');
  assert.deepEqual(calls, ['touchStart', 'touchEnd']);
});

function fakePointerPage() {
  const calls = [];
  return {
    calls,
    evaluate: async (_fn, arg) => typeof arg === 'string' ? { x: 10, y: 20 } : true,
    mouse: {
      move: async (...args) => calls.push(['move', ...args]),
      down: async () => calls.push(['down']),
      up: async () => calls.push(['up']),
      wheel: async (...args) => calls.push(['wheel', ...args]),
    },
    click: async (sel) => calls.push(['click', sel]),
    dblclick: async (sel) => calls.push(['dblclick', sel]),
    hover: async (sel) => calls.push(['hover', sel]),
  };
}

test('createPointerTouch expõe a mesma superfície de gestos e delega ao ponteiro', async () => {
  const page = fakePointerPage();
  const api = createPointerTouch(createPointer(page), page);
  for (const name of ['tap', 'doubleTap', 'longPress', 'swipe', 'drag', 'scroll', 'center']) {
    assert.equal(typeof api[name], 'function', name);
  }
  assert.deepEqual(await api.tap('#alvo'), { x: 10, y: 20 });
  await api.doubleTap('#alvo');
  await api.swipe('#alvo', { dy: -240, steps: 2, durationMs: 0 });
  await api.scroll('#alvo', { dy: 300 });
  // tap/doubleTap usam click/dblclick; swipe (fallback) usa wheel para rolagem confiável;
  // scroll delega ao pointer.scroll (wheel).
  assert.deepEqual(page.calls.map((call) => call[0]),
    ['click', 'dblclick', 'move', 'wheel', 'move', 'wheel']);
  // swipe dy=-240 (dedo sobe) => wheel deltaY positivo (conteúdo desce)
  assert.deepEqual(page.calls[3].slice(1), [0, 240]);
  assert.deepEqual(page.calls.at(-1).slice(1), [0, 300]);
});

test('createPointerTouch valida o ponteiro', () => {
  assert.throws(() => createPointerTouch(null), /pointer obrigatório/);
  assert.throws(() => createPointerTouch({}), /pointer deve oferecer center/);
});
