'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateThemeRow } = require('../tools/rm-matrix-utils.cjs');

test('aceita paleta clara aplicada', () => {
  const r = validateThemeRow({ mode: 'light', palette: 3, snapshot: { bodyClass: '', lightTheme: '3', darkTheme: '1', themeColor: '#FAF9F6' } });
  assert.equal(r.ok, true);
});

test('aceita paleta escura aplicada', () => {
  const r = validateThemeRow({ mode: 'dark', palette: 2, snapshot: { bodyClass: 'dark-mode', lightTheme: '1', darkTheme: '2', themeColor: '#121212' } });
  assert.equal(r.ok, true);
});

test('rejeita paleta clara divergente', () => {
  const r = validateThemeRow({ mode: 'light', palette: 4, snapshot: { bodyClass: '', lightTheme: '1', themeColor: '#FBF6EF' } });
  assert.equal(r.ok, false);
  assert.match(r.reason, /lightTheme/);
});

test('rejeita dark-mode no cenário claro e ausência no escuro', () => {
  assert.equal(validateThemeRow({ mode: 'light', palette: 1, snapshot: { bodyClass: 'dark-mode', lightTheme: '1', themeColor: '#F7F5EF' } }).ok, false);
  assert.equal(validateThemeRow({ mode: 'dark', palette: 1, snapshot: { bodyClass: '', darkTheme: '1', themeColor: '#1A1917' } }).ok, false);
});

test('rejeita paleta escura divergente', () => {
  const r = validateThemeRow({ mode: 'dark', palette: 5, snapshot: { bodyClass: 'dark-mode', darkTheme: '4', themeColor: '#000000' } });
  assert.equal(r.ok, false);
  assert.match(r.reason, /darkTheme/);
});

test('rejeita theme-color divergente', () => {
  const r = validateThemeRow({ mode: 'light', palette: 2, snapshot: { bodyClass: '', lightTheme: '2', themeColor: '#F7F5EF' } });
  assert.equal(r.ok, false);
  assert.match(r.reason, /themeColor/);
});
