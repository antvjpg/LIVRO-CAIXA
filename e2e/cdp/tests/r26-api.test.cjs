'use strict';

/* C.O.D.E. CDP — contrato da API central do harness C.4/R2.6 (sem navegador). */

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const api = require('../../c4/r26/api.cjs');

test('API central declara as três áreas', () => {
  assert.deepEqual(Object.keys(api.AREAS).sort(), ['cores', 'evidencias', 'execucoes']);
  assert.ok(api.ROOT.endsWith('LIVRO-CAIXA'));
  assert.equal(api.DIR, path.join(api.ROOT, 'e2e/c4/r26'));
});

test('acessores resolvem dentro de cada área', () => {
  assert.equal(api.cores('n.cjs'), path.join(api.DIR, 'cores', 'n.cjs'));
  assert.equal(api.execucoes('rev', 'v.cjs'), path.join(api.DIR, 'execucoes', 'rev', 'v.cjs'));
  assert.equal(api.evidencias('rev', 'r.json'), path.join(api.DIR, 'evidencias', 'rev', 'r.json'));
  assert.equal(api.area('cores', 'x'), path.join(api.DIR, 'cores', 'x'));
});

test('área desconhecida lança', () => {
  assert.throws(() => api.area('outra'), /área desconhecida/);
});

test('acessores não escapam da área por travessia de diretório', () => {
  assert.throws(() => api.cores('..', 'execucoes', 'x'), /fora da área/);
});

test('acessores rejeitam diretório irmão com prefixo textual semelhante', () => {
  assert.throws(() => api.cores('..', 'cores-escape', 'x.cjs'), /fora da área/);
});

test('acessores rejeitam caminho absoluto fora da área', () => {
  assert.throws(() => api.cores(path.join(api.DIR, 'cores-escape', 'x.cjs')), /fora da área/);
});

test('file() rejeita travessia para fora da raiz do harness', () => {
  assert.throws(() => api.file('../../fora-do-harness.cjs'), /fora da raiz do harness/);
});

test('file() mantém compatibilidade com a raiz do harness', () => {
  assert.equal(api.file('cores/x.cjs'), path.join(api.DIR, 'cores/x.cjs'));
  assert.equal(api.file('api.cjs'), path.join(api.DIR, 'api.cjs'));
});
