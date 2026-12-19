'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createActions } = require('./actions.cjs');

function fakePage() {
  const calls = [];
  return {
    calls,
    fill: async (...args) => calls.push(['fill', ...args]),
    selectOption: async (...args) => calls.push(['selectOption', ...args]),
    click: async (...args) => calls.push(['click', ...args]),
    waitForSelector: async (...args) => calls.push(['waitForSelector', ...args]),
    locator: (selector) => ({ inputValue: async () => `value:${selector}` }),
  };
}

test('fillFields preenche campos em ordem e converte valores em texto', async () => {
  const page = fakePage();
  const actions = createActions(page);
  assert.deepEqual(await actions.fillFields({ '#nome': 'Ana', '#idade': 30 }), ['#nome', '#idade']);
  assert.deepEqual(page.calls, [['fill', '#nome', 'Ana'], ['fill', '#idade', '30']]);
});

test('selectFields seleciona opções em ordem', async () => {
  const page = fakePage();
  const actions = createActions(page);
  assert.deepEqual(await actions.selectFields({ '#tipo': 'in', '#banco': { label: 'Banco A' } }), ['#tipo', '#banco']);
  assert.deepEqual(page.calls, [
    ['selectOption', '#tipo', 'in'],
    ['selectOption', '#banco', { label: 'Banco A' }],
  ]);
});

test('readFields retorna valores por seletor', async () => {
  const actions = createActions(fakePage());
  assert.deepEqual(await actions.readFields(['#nome', '#valor']), {
    '#nome': 'value:#nome',
    '#valor': 'value:#valor',
  });
});

test('clickAndWait executa clique e espera o estado solicitado', async () => {
  const page = fakePage();
  const actions = createActions(page);
  assert.deepEqual(await actions.clickAndWait('#abrir', '#painel', { state: 'hidden', timeout: 5000 }), {
    triggerSelector: '#abrir', targetSelector: '#painel', state: 'hidden',
  });
  assert.deepEqual(page.calls, [
    ['click', '#abrir'],
    ['waitForSelector', '#painel', { state: 'hidden', timeout: 5000 }],
  ]);
});

test('waitForStable não considera estável um elemento com animação em execução', async () => {
  const animations = [{ playState: 'running' }];
  const root = { textContent: 'x', querySelectorAll: () => [], getAnimations: () => animations };
  const previousDocument = global.document;
  const previousRaf = global.requestAnimationFrame;
  global.document = { querySelector: () => root };
  global.requestAnimationFrame = (callback) => callback();
  let settledAtCall = null;
  const page = {
    waitForFunction: async (fn, arg) => {
      for (let call = 1; call <= 6; call += 1) {
        if (call === 3) animations.length = 0;
        const value = await fn(arg);
        if (value) { settledAtCall = call; return value; }
      }
      return false;
    },
  };
  try {
    await createActions(page).waitForStable('#painel', { stableFrames: 1, maxFrames: 5 });
    assert.equal(settledAtCall, 3);
  } finally {
    global.document = previousDocument;
    global.requestAnimationFrame = previousRaf;
  }
});

test('ações em lote e clickAndWait rejeitam argumentos inválidos', async () => {
  const actions = createActions(fakePage());
  await assert.rejects(actions.fillFields([]), /objeto seletor\/valor/);
  await assert.rejects(actions.selectFields({}), /ao menos um campo/);
  await assert.rejects(actions.readFields([]), /array não vazio/);
  await assert.rejects(actions.clickAndWait('#abrir', '#painel', { state: 'open' }), /state deve ser/);
});
