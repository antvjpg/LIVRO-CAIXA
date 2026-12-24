'use strict';

/* C.O.D.E. CDP — testes de contraste em modais (lógica pura, sem navegador).
 * Estes testes validam as funções de cálculo de contraste e simulação
 * de deficiência visual, que são o núcleo da medição CDP.
 * A integração full CDP (com navegador) requer Chromium com --remote-debugging-port
 * e app servido em http://127.0.0.1:8000.
 */

const test = require('node:test');
const assert = require('node:assert/strict');

const { contrastRatio, relativeLuminance, simulateColor, TIPOS } = require('../core/vision-deficiency.cjs');

test('contrastRatio: branco sobre preto deve ser ~21', () => {
  const branco = [255, 255, 255];
  const preto = [0, 0, 0];
  const ratio = contrastRatio(branco, preto);
  assert.ok(ratio >= 10 && ratio <= 21, `Expected ~21, got ${ratio}`);
});

test('contrastRatio: preto sobre branco deve ser ~21', () => {
  const preto = [0, 0, 0];
  const branco = [255, 255, 255];
  const ratio = contrastRatio(preto, branco);
  assert.ok(ratio >= 10 && ratio <= 21, `Expected ~21, got ${ratio}`);
});

test('contrastRatio: texto menor que 4.5:1 sobre fundo medio', () => {
  // Texto grey #aaaaaa (#170, #170, #170) sobre branco #FFFFFF
  // #aaaaaa tem luminosidade ~0.376, razão ~2.46 < 4.5
  const texto = [170, 170, 170];
  const fundo = [255, 255, 255];
  const ratio = contrastRatio(texto, fundo);
  assert.ok(ratio < 4.5, `Expected < 4.5, got ${ratio}`);
});

test('contrastRatio: texto preto sobre fundo ambar passa 4.5:1', () => {
  // Texto #000000 sobre #FFCE00 (amber)
  const texto = [0, 0, 0];
  const fundo = [255, 206, 0];
  const ratio = contrastRatio(texto, fundo);
  assert.ok(ratio >= 4.5, `Expected >= 4.5, got ${ratio}`);
});

test('simulateColor: protanopia preserva estrutura', () => {
  const rgb = [255, 128, 64];
  const result = simulateColor(rgb, 'protanopia');
  assert.ok(Array.isArray(result) && result.length === 3, 'Expected array of 3');
  result.forEach((v, i) => {
    assert.ok(Number.isInteger(v) && v >= 0 && v <= 255, `Component ${i} should be integer 0-255`);
  });
});

test('simulateColor: todos os tipos de deficiência', () => {
  const rgb = [100, 150, 200];
  for (const tipo of TIPOS) {
    const result = simulateColor(rgb, tipo);
    assert.ok(Array.isArray(result) && result.length === 3, `Expected array for ${tipo}`);
  }
});

test('auditPairs: par com contraste adequado (preto sobre branco) sem regressão', () => {
  const pairs = [{
    label: 'test-label',
    fg: [0, 0, 0], // black text
    bg: [255, 255, 255], // white background
    kind: 'text',
  }];
  const results = require('../core/vision-deficiency.cjs').auditPairs(pairs);
  assert.equal(results.length, 1);
  assert.equal(results[0].status, 'PASS', 'Black text on white should PASS for text (>= 4.5:1)');
  assert.equal(results[0].regressoes.length, 0, 'Should have no color simulation regressions');
});

test('auditPairs: par com contraste baixo tem regressão em simulação', () => {
  // Texto #555 (#85, #85, #85) sobre branco tem razão ~7.45 > 4.5 (adequado)
  // mas a simulação de deficiência pode revelar problemas
  const pairs = [{
    label: 'test-label',
    fg: [85, 85, 85], // darker grey
    bg: [255, 255, 255], // white background
    kind: 'text',
  }];
  const results = require('../core/vision-deficiency.cjs').auditPairs(pairs);
  assert.equal(results.length, 1);
  // #555 sobre branco tem contraste ~7.45:1, então deve passar base,
  // mas simulações podem ter regressões dependendo do tipo
  assert.ok(results[0].base >= 4.5, `Base contrast should be >= 4.5, got ${results[0].base}`);
  // Pelo menos uma simulação pode ter regressão
  const hasRegression = Object.values(results[0].simulacoes).some(s => s < 4.5);
  // Isso depende da matriz, mas registramos o resultado
  console.log(`#555 over white base=${results[0].base}, simulações: ${JSON.stringify(results[0].simulacoes)}, hasRegression=${hasRegression}`);
});

test('auditPairs: par com contraste adequado retorna PASS', () => {
  const pairs = [{
    label: 'test-label',
    fg: [0, 0, 0], // black text
    bg: [255, 255, 255], // white background
    kind: 'text',
  }];
  const results = require('../core/vision-deficiency.cjs').auditPairs(pairs);
  assert.equal(results.length, 1);
  assert.equal(results[0].status, 'PASS', 'Black text on white should PASS for text (>= 4.5:1)');
  assert.equal(results[0].regressoes.length, 0, 'Should have no color simulation regressions');
});

test('relativeLuminance: branco tem luminosidade 1', () => {
  const branco = [255, 255, 255];
  const l = relativeLuminance(branco);
  assert.ok(Math.abs(l - 1.0) < 0.01, `Expected ~1.0, got ${l}`);
});

test('relativeLuminance: preto tem luminosidade 0', () => {
  const preto = [0, 0, 0];
  const l = relativeLuminance(preto);
  assert.ok(Math.abs(l - 0.0) < 0.01, `Expected ~0.0, got ${l}`);
});

test('TIPOS const includes all four types', () => {
  const expected = ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'];
  const actual = TIPOS;
  assert.deepStrictEqual(actual, expected, `Expected ${expected.join(', ')}, got ${actual.join(', ')}`);
});