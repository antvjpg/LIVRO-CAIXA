'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { VIEWPORTS, normalizeViewport, normalizeEnvironment, mediaFeatures } = require('./environment.cjs');

test('normaliza viewport por nome e preserva touch/DPR', () => {
  const vp = normalizeViewport('mobile-390');
  assert.equal(vp.width, 390);
  assert.equal(vp.height, 844);
  assert.equal(vp.mobile, true);
  assert.equal(vp.hasTouch, true);
  assert.equal(vp.dpr, 3);
});

test('rejeita viewport inválido', () => {
  assert.throws(() => normalizeViewport({ width: 0, height: 10 }), /viewport inválido/);
});

test('normaliza ambiente com defaults', () => {
  const env = normalizeEnvironment();
  assert.equal(env.viewport.name, 'desktop-1280');
  assert.equal(env.reducedMotion, 'no-preference');
  assert.deepEqual(env.theme, { mode: 'light', palette: '1' });
});

test('aceita reduce e paleta escura', () => {
  const env = normalizeEnvironment({ viewport: VIEWPORTS['tablet-768'], reducedMotion: 'reduce', theme: { mode: 'dark', palette: 4 } });
  assert.equal(env.reducedMotion, 'reduce');
  assert.deepEqual(env.theme, { mode: 'dark', palette: '4' });
  assert.deepEqual(mediaFeatures(env), [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
});

test('rejeita paleta fora de 1..5', () => {
  assert.throws(() => normalizeEnvironment({ theme: { palette: 9 } }), /palette/);
});
