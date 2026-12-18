'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createLivroCaixaAdapter } = require('./livro-caixa-sim.cjs');

function fakePage() {
  const calls = [];
  return {
    calls,
    click: async (selector) => calls.push(['click', selector]),
    locator: () => ({ count: async () => 0 }),
    evaluate: async () => { calls.push(['evaluate']); return 'viewCaixa'; },
    waitForFunction: async () => { calls.push(['waitForFunction']); return true; },
  };
}

test('adaptador expõe nome e ações do app', () => {
  const adapter = createLivroCaixaAdapter(fakePage());
  assert.equal(adapter.name, 'livro-caixa');
  for (const name of ['openTab', 'openDrawer', 'closeDrawer', 'openPanel', 'closePanels', 'tapFab', 'activeTab']) {
    assert.equal(typeof adapter.actions[name], 'function', name);
  }
});

test('closePanels usa o fechamento global e aguarda', async () => {
  const page = fakePage();
  await createLivroCaixaAdapter(page).actions.closePanels();
  assert.deepEqual(page.calls, [['evaluate'], ['waitForFunction']]);
});

test('openPanel clica e espera o painel', async () => {
  const page = fakePage();
  await createLivroCaixaAdapter(page).actions.openPanel('#abrir', '#painel');
  assert.deepEqual(page.calls, [['click', '#abrir'], ['waitForFunction']]);
});

test('activeTab lê a aba ativa', async () => {
  const page = fakePage();
  assert.equal(await createLivroCaixaAdapter(page).actions.activeTab(), 'viewCaixa');
});
