'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createKeyboard } = require('./keyboard.cjs');

function fakePage() {
  const calls = [];
  return {
    calls,
    focus: async (selector) => calls.push(['focus', selector]),
    keyboard: {
      press: async (key) => calls.push(['press', key]),
      type: async (text, options) => calls.push(['type', text, options]),
      down: async (key) => calls.push(['down', key]),
      up: async (key) => calls.push(['up', key]),
    },
    evaluate: async (fn, arg) => {
      calls.push(['evaluate', arg]);
      if (arg === '#alvo') return true;
      if (fn.toString().includes('getComputedStyle')) return { tag: 'button', id: 'alvo', role: null, visible: true, indicator: true, outlineStyle: 'solid', outlineWidth: '2px', boxShadow: false };
      return { tag: 'button', id: 'alvo', cls: '', text: 'Alvo' };
    },
  };
}

test('press foca o seletor antes da tecla', async () => {
  const page = fakePage();
  await createKeyboard(page).press('Enter', { selector: '#alvo' });
  assert.deepEqual(page.calls, [['focus', '#alvo'], ['press', 'Enter']]);
});

test('type e tab delegam ao teclado', async () => {
  const page = fakePage();
  const kb = createKeyboard(page);
  await kb.type('abc', { selector: '#campo', delay: 10 });
  await kb.tab({ count: 2, shift: true });
  assert.deepEqual(page.calls, [
    ['focus', '#campo'],
    ['type', 'abc', { delay: 10 }],
    ['press', 'Shift+Tab'],
    ['press', 'Shift+Tab'],
  ]);
});

test('down/up preservam a tecla', async () => {
  const page = fakePage();
  const kb = createKeyboard(page);
  await kb.down('Control');
  await kb.up('Control');
  assert.deepEqual(page.calls, [['down', 'Control'], ['up', 'Control']]);
});

test('activate foca e pressiona Enter/Space', async () => {
  const page = fakePage();
  const kb = createKeyboard(page);
  await kb.activate('#alvo');
  await kb.activate('#alvo', 'Space');
  assert.deepEqual(page.calls, [['focus', '#alvo'], ['press', 'Enter'], ['focus', '#alvo'], ['press', 'Space']]);
});

test('tabTo navega até o seletor', async () => {
  const page = fakePage();
  const kb = createKeyboard(page);
  assert.deepEqual(await kb.tabTo('#alvo', { max: 3 }), { found: true, steps: 1 });
  assert.deepEqual(page.calls, [['press', 'Tab'], ['evaluate', '#alvo']]);
});

test('activeElement devolve o foco atual', async () => {
  const page = fakePage();
  const info = await createKeyboard(page).activeElement();
  assert.equal(info.id, 'alvo');
});

test('inspectFocus retorna estado visual do foco', async () => {
  const page = fakePage();
  const kb = createKeyboard(page);
  const result = await kb.inspectFocus();
  assert.equal(result.id, 'alvo');
  assert.equal(result.visible, true);
  assert.equal(result.indicator, true);
});
