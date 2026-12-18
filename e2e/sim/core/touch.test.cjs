'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTouch } = require('./touch.cjs');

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
