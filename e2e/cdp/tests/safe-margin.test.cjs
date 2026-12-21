'use strict';

/* C.O.D.E. CDP — testes da regra de margem horizontal de segurança (sem navegador). */

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseSafeInline, marginViolations, summarizeTargets } = require('../core/safe-margin.cjs');

test('margem segura: conteúdo a 14px dos dois lados passa', () => {
  const r = marginViolations([{ name: 'card', left: 14, right: 376 }], 14, 390);
  assert.equal(r.status, 'PASS');
  assert.equal(r.minLeft, 14);
  assert.equal(r.minRight, 14);
  assert.deepEqual(r.violations, []);
});

test('margem segura: detecta violação à esquerda e à direita', () => {
  const r = marginViolations([
    { name: 'full-bleed', left: 0, right: 390 },
    { name: 'ok', left: 14, right: 376 },
  ], '14px', 390);
  assert.equal(r.status, 'FAIL');
  assert.equal(r.violations.length, 1);
  assert.equal(r.violations[0].name, 'full-bleed');
  assert.equal(r.violations[0].distLeft, 0);
  assert.equal(r.violations[0].distRight, 0);
});

test('margem segura: tolerância cobre arredondamento sub-pixel', () => {
  const r = marginViolations([{ name: 'quase', left: 13.6, right: 376.4 }], 14, 390);
  assert.equal(r.status, 'PASS');
});

test('parseSafeInline: usa fallback para valor inválido e aceita px', () => {
  assert.equal(parseSafeInline('14px'), 14);
  assert.equal(parseSafeInline(''), 14);
  assert.equal(parseSafeInline('abc', 20), 20);
});

test('summarizeTargets: agrega alvos e lista os reprovados', () => {
  const s = summarizeTargets([
    { target: 'viewInicio', status: 'PASS' },
    { target: 'invest:wallet', status: 'FAIL' },
  ]);
  assert.equal(s.status, 'FAIL');
  assert.equal(s.total, 2);
  assert.equal(s.failed, 1);
  assert.deepEqual(s.failedTargets, ['invest:wallet']);
});

test('margem segura: viewport inválido lança', () => {
  assert.throws(() => marginViolations([], 14, 0), TypeError);
  assert.throws(() => marginViolations([], 14, 'x'), TypeError);
});

test('margem segura: lista vazia passa sem extremos', () => {
  const r = marginViolations([], 14, 390);
  assert.equal(r.status, 'PASS');
  assert.equal(r.minLeft, null);
  assert.equal(r.minRight, null);
});

test('margem segura: entradas nulas ou não numéricas são ignoradas', () => {
  const r = marginViolations([null, { name: 'x', left: 'a', right: 2 }, { name: 'ok', left: 14, right: 376 }], 14, 390);
  assert.equal(r.status, 'PASS');
  assert.equal(r.violations.length, 0);
});

test('margem segura: limite exato da tolerância', () => {
  assert.equal(marginViolations([{ left: 13.5, right: 376.5 }], 14, 390).status, 'PASS');
  assert.equal(marginViolations([{ left: 13.4, right: 376 }], 14, 390).status, 'FAIL');
});

test('parseSafeInline: negativo ou ilegível usa fallback', () => {
  assert.equal(parseSafeInline('-2px'), 14);
  assert.equal(parseSafeInline('não é número', 20), 20);
});
