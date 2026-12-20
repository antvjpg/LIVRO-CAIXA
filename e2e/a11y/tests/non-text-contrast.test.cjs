'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseColor, composite, contrastRatio } = require('../runtime/color-contrast.cjs');
const { MIN_RATIO, collectRawCandidates, evaluateRaw, summarizeNonText } = require('../runtime/non-text-contrast.cjs');

test('parseColor entende os formatos devolvidos pelo Chromium', () => {
  assert.deepEqual(parseColor('#fff'), [255, 255, 255, 1]);
  assert.deepEqual(parseColor('rgb(0, 0, 0)'), [0, 0, 0, 1]);
  assert.deepEqual(parseColor('rgba(255, 0, 0, 0.5)'), [255, 0, 0, 0.5]);
  assert.deepEqual(parseColor('color(srgb 1 0 0)'), [255, 0, 0, 1]);
  assert.deepEqual(parseColor('transparent'), [0, 0, 0, 0]);
  for (const input of ['', 'nope', null, 42, 'rgb(1 2)']) assert.equal(parseColor(input), null, String(input));
});

test('parseColor converte oklab/oklch para sRGB', () => {
  const white = parseColor('oklab(1 0 0)');
  assert.deepEqual(white, [255, 255, 255, 1]);
  const red = parseColor('oklch(0.6279 0.2577 29.23)');
  assert.ok(red[0] > 240 && red[1] < 30 && red[2] < 30, JSON.stringify(red));
});

test('contraste máximo e composição de alfa', () => {
  const black = parseColor('#000');
  const white = parseColor('#fff');
  assert.equal(Math.round(contrastRatio(black, white)), 21);
  assert.equal(Math.round(contrastRatio(white, black)), 21);
  const halfBlack = [0, 0, 0, 0.5];
  const ratio = contrastRatio(halfBlack, white);
  assert.ok(ratio > 3.9 && ratio < 4.1, String(ratio));
  assert.deepEqual(composite(halfBlack, white), [128, 128, 128]);
});

test('evaluateRaw classifica em CONFORME, ACHADO e INCONCLUSIVO', () => {
  const results = evaluateRaw([
    { kind: 'icon-font', selector: '#ok', fg: '#000000', bg: '#ffffff' },
    { kind: 'icon-font', selector: '#fraco', fg: '#aaaaaa', bg: '#ffffff' },
    { kind: 'mask-icon', selector: '#sem-bg', fg: '#000000', bg: null, backgroundImage: 'linear-gradient(black, white)' },
    { kind: 'icon-font', selector: '#cor-invalida', fg: 'nope', bg: '#ffffff' },
  ]);
  assert.equal(results[0].status, 'CONFORME');
  assert.equal(results[1].status, 'ACHADO');
  assert.ok(results[1].ratio < MIN_RATIO);
  assert.equal(results[2].status, 'INCONCLUSIVO');
  assert.match(results[2].reason, /gradiente/);
  assert.equal(results[3].status, 'INCONCLUSIVO');
});

test('summarizeNonText conta estados e ordena os piores achados', () => {
  const summary = summarizeNonText(evaluateRaw([
    { kind: 'icon-font', selector: '#a', fg: '#bbbbbb', bg: '#ffffff' },
    { kind: 'icon-font', selector: '#b', fg: '#dddddd', bg: '#ffffff' },
    { kind: 'icon-font', selector: '#c', fg: '#000000', bg: '#ffffff' },
    { kind: 'svg', selector: '#d', fg: '#000000', bg: null, backgroundImage: 'url(x)' },
  ]));
  assert.equal(summary.total, 4);
  assert.equal(summary.achado, 2);
  assert.equal(summary.conforme, 1);
  assert.equal(summary.inconclusivo, 1);
  assert.equal(summary.findings[0].selector, '#b');
  assert.ok(summary.findings[0].ratio <= summary.findings[1].ratio);
});

test('collectRawCandidates é uma função autocontida exportada', () => {
  assert.equal(typeof collectRawCandidates, 'function');
  assert.equal(collectRawCandidates.name, 'collectRawCandidates');
});

test('evaluateRaw e summarizeNonText rejeitam entradas inválidas', () => {
  assert.throws(() => evaluateRaw(null), /array/);
  assert.throws(() => summarizeNonText('x'), /array/);
});
