'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPointer } = require('./pointer.cjs');

function fakePage({ failMove = false } = {}) {
  const calls = [];
  return {
    calls,
    evaluate: async () => ({ x: 10, y: 20 }),
    mouse: {
      move: async (...args) => { calls.push(['move', ...args]); if (failMove && calls.filter((x) => x[0] === 'move').length === 2) throw new Error('move failed'); },
      down: async () => calls.push(['down']),
      up: async () => calls.push(['up']),
      wheel: async (...args) => calls.push(['wheel', ...args]),
    },
    click: async () => {},
    dblclick: async () => {},
    hover: async () => {},
  };
}

test('drag sempre libera o ponteiro após falha durante movimento', async () => {
  const page = fakePage({ failMove: true });
  await assert.rejects(createPointer(page).drag('#a', '#b'), /move failed/);
  assert.deepEqual(page.calls.map((call) => call[0]), ['move', 'down', 'move', 'up']);
});

test('drag rejeita steps inválido antes de iniciar gesto', async () => {
  const page = fakePage();
  await assert.rejects(createPointer(page).drag('#a', '#b', { steps: 0 }), /steps deve ser inteiro positivo/);
  assert.equal(page.calls.length, 0);
});

test('longPress libera o ponteiro no caminho normal', async () => {
  const page = fakePage();
  await createPointer(page).longPress('#a', 0);
  assert.deepEqual(page.calls.map((call) => call[0]), ['move', 'down', 'up']);
});
