'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../api.cjs');

test('defineModule valida contrato mínimo', () => {
  const mod = api.defineModule({ name: 'demo', scenarios: [{ name: 'um', run: async () => {} }] });
  assert.equal(mod.schema, api.SCHEMA);
  assert.equal(mod.title, 'demo');
});

test('defineModule rejeita cenário sem run', () => {
  assert.throws(() => api.defineModule({ name: 'x', scenarios: [{ name: 'y' }] }), /run deve ser função/);
});

test('registerModule recusa duplicata', () => {
  api.registerModule({ name: 'unico', scenarios: [{ name: 'a', run: async () => {} }] });
  assert.throws(() => api.registerModule({ name: 'unico', scenarios: [{ name: 'b', run: async () => {} }] }), /duplicado/);
  assert.ok(api.listModules().some((m) => m.name === 'unico'));
});

test('módulos aderem ao schema da API', () => {
  for (const file of ['inicio.sim.cjs', 'caixa.sim.cjs', 'pockets.sim.cjs', 'invest.sim.cjs', 'profile.sim.cjs']) {
    const mod = require('../modules/' + file);
    assert.equal(mod.schema, api.SCHEMA);
    assert.ok(Array.isArray(mod.scenarios) && mod.scenarios.length > 0);
  }
});
