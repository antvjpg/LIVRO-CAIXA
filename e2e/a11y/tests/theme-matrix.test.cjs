'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { THEMES, CONTRAST_RULE_TAGS, THEME_SCAN_VIEWPORT, classifyContrast, isValidTheme, themeStateExpression, applyTheme, summarizeThemeScans } = require('../runtime/theme-matrix.cjs');

test('matriz cobre 10 temas únicos: 5 claros e 5 escuros', () => {
  assert.equal(THEMES.length, 10);
  assert.equal(new Set(THEMES.map((theme) => theme.key)).size, 10);
  assert.equal(THEMES.filter((theme) => theme.dark).length, 5);
  assert.equal(THEMES.filter((theme) => !theme.dark).length, 5);
  for (const theme of THEMES) assert.equal(isValidTheme(theme), true, theme.key);
});

test('isValidTheme rejeita entradas inválidas', () => {
  for (const value of [null, undefined, {}, { key: 'x', id: '9', dark: false }, { key: '', id: '1', dark: false }, { key: 'x', id: '1', dark: 'sim' }]) {
    assert.equal(isValidTheme(value), false, JSON.stringify(value));
  }
});

test('themeStateExpression aplica dataset e dark-mode', () => {
  const expression = themeStateExpression({ key: 'escuro-3', id: '3', dark: true });
  assert.match(expression, /classList\.toggle\('dark-mode', true\)/);
  assert.match(expression, /dataset\.lightTheme='3'/);
  assert.match(expression, /dataset\.darkTheme='3'/);
  assert.throws(() => themeStateExpression({ key: 'x', id: '9', dark: false }), /tema inválido/);
});

test('applyTheme envia o tema à página e aguarda animações', async () => {
  const sent = [];
  let waited = false;
  const page = {
    evaluate: async (_fn, arg) => { sent.push(arg); },
    waitForFunction: async () => { waited = true; },
  };
  await applyTheme(page, { key: 'escuro-3', id: '3', dark: true });
  assert.deepEqual(sent, [{ id: '3', dark: true }]);
  assert.equal(waited, true);
  await assert.rejects(() => applyTheme(null, THEMES[0]), /page obrigatória/);
  await assert.rejects(() => applyTheme(page, { key: 'x', id: '9', dark: false }), /tema inválido/);
});

test('summarizeThemeScans agrega contagens por tema e aba', () => {
  const out = summarizeThemeScans([
    { theme: 'claro-1', tab: 'inicio', counts: { violations: 0 } },
    { theme: 'claro-1', tab: 'caixa', counts: { violations: 2 } },
    { theme: 'escuro-1', tab: 'inicio', counts: { violations: 1 } },
  ]);
  assert.equal(out.totalScans, 3);
  assert.equal(out.statesWithViolations, 2);
  assert.deepEqual(out.states['claro-1'].caixa, { violations: 2 });
  assert.deepEqual(out.themes.length, 10);
});

test('classificação de contraste nunca converte ausência de violação em PASS', () => {
  assert.equal(CONTRAST_RULE_TAGS.includes('wcag143'), true);
  assert.equal(THEME_SCAN_VIEWPORT, 1280);
  assert.equal(classifyContrast({ violations: 0 }), 'SEM_VIOLACAO_OBSERVADA');
  assert.equal(classifyContrast({ violations: 3 }), 'ACHADO');
  assert.notEqual(classifyContrast({ violations: 0 }), 'PASS');
  assert.equal(classifyContrast(null), 'SEM_VIOLACAO_OBSERVADA');
});
