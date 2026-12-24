'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseLinearGradient,
  worstCaseContrast,
  collectGradientTextCandidates,
  evaluateGradientEntries,
  summarizeGradient,
} = require('../runtime/gradient-text-contrast.cjs');
const {
  normalizeText,
  collectNameCandidates,
  evaluateNameEntries,
  summarizeNames,
} = require('../runtime/name-visible-match.cjs');
const { parseColor } = require('../runtime/color-contrast.cjs');

test('parseLinearGradient entende stops hex/rgb com e sem direção', () => {
  const hex = parseLinearGradient('linear-gradient(to right, #31572C, #38805F)');
  assert.equal(hex.length, 2);
  assert.deepEqual(hex.map((s) => s.pos), [0, 1]);
  assert.deepEqual(hex[0].color, [49, 87, 44, 1]);

  const rgb = parseLinearGradient('linear-gradient(90deg, rgb(1, 2, 3) 0%, rgb(4, 5, 6) 100%)');
  assert.deepEqual(rgb.map((s) => s.color), [[1, 2, 3, 1], [4, 5, 6, 1]]);
  assert.deepEqual(rgb.map((s) => s.pos), [0, 1]);
});

test('parseLinearGradient distribui posições ausentes e recusa o não linear', () => {
  const three = parseLinearGradient('linear-gradient(#000000, #808080, #ffffff)');
  assert.deepEqual(three.map((s) => s.pos), [0, 0.5, 1]);
  assert.equal(parseLinearGradient('radial-gradient(circle, #000000, #ffffff)'), null);
  assert.equal(parseLinearGradient('linear-gradient(#000000)'), null);
  assert.equal(parseLinearGradient('linear-gradient(color-mix(in srgb, #000000 50%, #ffffff), #ffffff)'), null);
  assert.equal(parseLinearGradient('none'), null);
  assert.equal(parseLinearGradient(null), null);
});

test('worstCaseContrast usa o pior ponto do gradiente (tokens do cliente)', () => {
  // claro3: header #31572C -> #38805F com texto #FAF9F6 — medido 4.51 no fim.
  const stops = parseLinearGradient('linear-gradient(#31572C, #38805F)');
  const worst = worstCaseContrast(parseColor('#FAF9F6'), stops);
  assert.ok(worst.ratio >= 4.5 && worst.ratio < 4.6, String(worst.ratio));
  assert.equal(worst.at, 1);
});

test('evaluateGradientEntries resolve o incompleto do axe sobre o cabeçalho', () => {
  const [claro3] = evaluateGradientEntries([{
    selector: '#headerGreeting',
    fg: '#FAF9F6',
    backgroundImage: 'linear-gradient(to right, #31572C, #38805F)',
    fontSizePx: 11,
    fontWeight: 700,
  }]);
  assert.equal(claro3.status, 'CONFORME');
  assert.ok(claro3.ratio >= 4.5);

  const [falha] = evaluateGradientEntries([{
    selector: '.muted',
    fg: '#66746B',
    backgroundImage: 'linear-gradient(#E1E1D9, #FFFFFF)',
    fontSizePx: 11,
    fontWeight: 400,
  }]);
  assert.equal(falha.status, 'ACHADO');
  assert.ok(falha.ratio < 4.5);

  const [grande] = evaluateGradientEntries([{
    selector: 'h1',
    fg: '#66746B',
    backgroundImage: 'linear-gradient(#E1E1D9, #FFFFFF)',
    fontSizePx: 27,
    fontWeight: 700,
  }]);
  assert.equal(grande.status, 'CONFORME');
  assert.equal(grande.largeText, true);
  assert.equal(grande.minRatio, 3);
});

test('evaluateGradientEntries marca INCONCLUSIVO quando não dá para determinar', () => {
  const [radial] = evaluateGradientEntries([{
    selector: '#x', fg: '#FFFFFF', backgroundImage: 'radial-gradient(circle, #000000, #111111)', fontSizePx: 11,
  }]);
  assert.equal(radial.status, 'INCONCLUSIVO');

  const [translucido] = evaluateGradientEntries([{
    selector: '#x', fg: '#FFFFFF', backgroundImage: 'linear-gradient(rgba(0, 0, 0, 0.5), #111111)', fontSizePx: 11,
  }]);
  assert.equal(translucido.status, 'INCONCLUSIVO');
  assert.match(translucido.reason, /translúcido/);

  const [semCor] = evaluateGradientEntries([{
    selector: '#x', fg: 'nope', backgroundImage: 'linear-gradient(#000000, #111111)', fontSizePx: 11,
  }]);
  assert.equal(semCor.status, 'INCONCLUSIVO');
});

test('summarizeGradient conta status e lista achados ordenados', () => {
  const results = evaluateGradientEntries([
    { selector: '#a', fg: '#FAF9F6', backgroundImage: 'linear-gradient(#31572C, #38805F)', fontSizePx: 11 },
    { selector: '#b', fg: '#66746B', backgroundImage: 'linear-gradient(#E1E1D9, #FFFFFF)', fontSizePx: 11 },
    { selector: '#c', fg: '#FFFFFF', backgroundImage: 'radial-gradient(circle, #000000, #111111)', fontSizePx: 11 },
  ]);
  const summary = summarizeGradient(results);
  assert.equal(summary.total, 3);
  assert.equal(summary.conforme, 1);
  assert.equal(summary.achado, 1);
  assert.equal(summary.inconclusivo, 1);
  assert.equal(summary.findings[0].selector, '#b');
});

test('normalizeText ignora caixa e espaços repetidos', () => {
  assert.equal(normalizeText('  Investir   —  Investimentos '), 'investir — investimentos');
  assert.equal(normalizeText(null), '');
});

test('evaluateNameEntries exige o texto visível dentro do nome acessível', () => {
  const [invest] = evaluateNameEntries([
    { selector: '[data-destination="invest"]', accessibleName: 'Investir — Investimentos', visibleText: 'Investir' },
  ]);
  assert.equal(invest.status, 'CONFORME');

  // #btnPeriodPicker: updatePeriodUI grava `Escolher mês: ${label}` e o visível é o mesmo label.
  const [periodo] = evaluateNameEntries([
    { selector: '#btnPeriodPicker', accessibleName: 'Escolher mês: dezembro de 2026', visibleText: 'dezembro de 2026' },
  ]);
  assert.equal(periodo.status, 'CONFORME');

  // Com o aria-label estático do HTML (antes do JS), o nome não contém o visível.
  const [estatico] = evaluateNameEntries([
    { selector: '#btnPeriodPicker', accessibleName: 'Escolher mês', visibleText: 'dezembro de 2026' },
  ]);
  assert.equal(estatico.status, 'ACHADO');

  const [todoHistorico] = evaluateNameEntries([
    { selector: '#btnPeriodPicker', accessibleName: 'Escolher mês (todo o histórico selecionado)', visibleText: 'Todo o histórico' },
  ]);
  assert.equal(todoHistorico.status, 'CONFORME');
});

test('evaluateNameEntries marca INCONCLUSIVO sem texto visível ou sem nome', () => {
  const [semTexto] = evaluateNameEntries([{ selector: '#a', accessibleName: 'Nome', visibleText: '  ' }]);
  assert.equal(semTexto.status, 'INCONCLUSIVO');
  const [semNome] = evaluateNameEntries([{ selector: '#a', accessibleName: '', visibleText: 'Texto' }]);
  assert.equal(semNome.status, 'INCONCLUSIVO');
});

test('summarizeNames conta status e lista achados', () => {
  const summary = summarizeNames(evaluateNameEntries([
    { selector: '#a', accessibleName: 'Investir — Investimentos', visibleText: 'Investir' },
    { selector: '#b', accessibleName: 'Escolher mês', visibleText: 'dezembro de 2026' },
    { selector: '#c', accessibleName: 'Nome', visibleText: '' },
  ]));
  assert.equal(summary.total, 3);
  assert.equal(summary.conforme, 1);
  assert.equal(summary.achado, 1);
  assert.equal(summary.inconclusivo, 1);
  assert.equal(summary.findings[0].selector, '#b');
});

test('coletores são funções autocontidas para page.evaluate', () => {
  assert.equal(typeof collectGradientTextCandidates, 'function');
  assert.equal(typeof collectNameCandidates, 'function');
});

test('api pública expõe as medidas estendidas para os consumidores', () => {
  const api = require('../api.cjs');
  assert.equal(typeof api.runtime.gradientTextContrast.collectGradientTextCandidates, 'function');
  assert.equal(typeof api.runtime.gradientTextContrast.evaluateGradientEntries, 'function');
  assert.equal(typeof api.runtime.gradientTextContrast.summarizeGradient, 'function');
  assert.equal(typeof api.runtime.nameVisibleMatch.collectNameCandidates, 'function');
  assert.equal(typeof api.runtime.nameVisibleMatch.evaluateNameEntries, 'function');
  assert.equal(typeof api.runtime.nameVisibleMatch.summarizeNames, 'function');
  assert.equal(typeof api.runtime.nonTextContrast.collectRawCandidates, 'function');
  assert.equal(typeof api.runtime.nonTextContrast.evaluateRaw, 'function');
  assert.equal(typeof api.runtime.nonTextContrast.summarizeNonText, 'function');
});
