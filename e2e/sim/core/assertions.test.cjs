'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createAssertions } = require('./assertions.cjs');

test('visibilidade falsa gera falha de asserção', async () => {
  const api = createAssertions({ locator: () => ({ first: () => ({ isVisible: async () => false }) }) });
  await assert.rejects(api.visible('#alvo'), /esperado visível/);
});

test('erro operacional do locator é propagado', async () => {
  const failure = new Error('target closed');
  const api = createAssertions({ locator: () => ({ first: () => ({ isVisible: async () => { throw failure; } }) }) });
  await assert.rejects(api.visible('#alvo'), (error) => error === failure);
});

test('hasClass diferencia elemento ausente de classe ausente', async () => {
  const api = createAssertions({ evaluate: async () => { throw new Error('elemento não encontrado: #ausente'); } });
  await assert.rejects(api.hasClass('#ausente', 'open'), /elemento não encontrado/);
});

test('noConsoleErrors valida entrada e lista erros', async () => {
  const api = createAssertions({ locator() {} });
  await assert.rejects(api.noConsoleErrors(null), /deve ser um array/);
  await assert.rejects(api.noConsoleErrors(['boom']), /erros de console/);
});

test('núcleo não expõe asserção vinculada à navegação do aplicativo', () => {
  const api = createAssertions({ locator() {} });
  assert.equal(Object.hasOwn(api, 'activeTab'), false);
});
