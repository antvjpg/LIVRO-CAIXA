'use strict';

/* C.O.D.E. CDP — testes dos helpers do harness visual (sem navegador). */

const test = require('node:test');
const assert = require('node:assert/strict');
const { PANELS, OPENERS } = require('../core/panel-catalog.cjs');
const { waitForApp, waitForAppPage } = require('../core/app-readiness.cjs');

function fakeSession(respostas) {
  let i = 0;
  return {
    send: async () => {
      const valor = respostas[Math.min(i++, respostas.length - 1)];
      if (valor instanceof Error) throw valor;
      return { result: { value: valor } };
    },
    on: () => {},
    off: () => {},
  };
}

test('catálogo: painéis únicos e abridores apontam para painéis existentes', () => {
  assert.ok(PANELS.length >= 20);
  assert.equal(new Set(PANELS).size, PANELS.length);
  for (const [painel, fn] of Object.entries(OPENERS)) {
    assert.ok(PANELS.includes(painel), `abridor de painel inexistente: ${painel}`);
    assert.match(fn, /^open[A-Z]/);
  }
});

test('waitForApp espera a condição ficar pronta', async () => {
  const s = fakeSession([
    { readyState: 'loading', paineis: 5, pronto: false },
    { readyState: 'complete', paineis: 27, pronto: true },
  ]);
  const r = await waitForApp(s, { timeoutMs: 500, intervalMs: 10 });
  assert.equal(r.paineis, 27);
  assert.equal(r.pronto, true);
});

test('waitForApp falha no timeout com o último estado', async () => {
  const s = fakeSession([{ readyState: 'loading', paineis: 3, pronto: false }]);
  await assert.rejects(() => waitForApp(s, { timeoutMs: 50, intervalMs: 10 }), /timeout.*paineis/);
});

test('waitForApp exige mínimo de painéis', async () => {
  const s = fakeSession([{ readyState: 'complete', paineis: 5, pronto: true }]);
  await assert.rejects(
    () => waitForApp(s, { timeoutMs: 30, intervalMs: 10, minPanels: 20 }),
    /timeout/
  );
});

test('waitForApp propaga erro de avaliação', async () => {
  const s = fakeSession([new Error('sem sessão')]);
  await assert.rejects(() => waitForApp(s, { timeoutMs: 50 }), /sem sessão/);
});

test('waitForAppPage usa a mesma condição e o timeout informado', async () => {
  const chamadas = [];
  const page = {
    waitForFunction: async (expr, arg, opts) => {
      chamadas.push({ expr, arg, opts });
      return true;
    },
  };
  await waitForAppPage(page, { timeoutMs: 1234, minPanels: 25 });
  assert.match(chamadas[0].expr, /paineis >= 25/);
  assert.match(chamadas[0].expr, /switchTab/);
  assert.equal(chamadas[0].opts.timeout, 1234);
});
