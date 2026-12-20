'use strict';

/* C.O.D.E. CDP — testes da regra de sobreposição de abas (sem navegador). */

const test = require('node:test');
const assert = require('node:assert/strict');
const { overlapArea, analyzeTabState, summarizeTabStates } = require('../core/tab-overlap.cjs');

const rect = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height, width, height });
const view = (id, extra = {}) => ({ id, active: false, display: 'block', visibility: 'visible', opacity: 1, rect: rect(14, 100, 362, 500), ...extra });

test('sobreposição: uma única aba ativa e visível passa', () => {
  const r = analyzeTabState({ tab: 'inicio', views: [view('viewInicio', { active: true }), view('viewCaixa', { display: 'none' })] });
  assert.equal(r.status, 'PASS');
  assert.deepEqual(r.visible, ['viewInicio']);
});

test('sobreposição: duas páginas visíveis ao mesmo tempo falha', () => {
  const r = analyzeTabState({ tab: 'inicio', views: [view('viewInicio', { active: true }), view('viewInvest')] });
  assert.equal(r.status, 'FAIL');
  assert.equal(r.visible.length, 2);
  assert.equal(r.overlaps.length, 1);
});

test('sobreposição: aba ativa invisível falha', () => {
  const r = analyzeTabState({ tab: 'inicio', views: [view('viewInicio', { active: true, display: 'none' }), view('viewCaixa')] });
  assert.equal(r.status, 'FAIL');
  assert.ok(r.problems.some((p) => p.includes('não está visível')));
});

test('sobreposição: nenhuma aba ativa falha', () => {
  const r = analyzeTabState({ tab: 'inicio', views: [view('viewCaixa')] });
  assert.equal(r.status, 'FAIL');
});

test('overlapArea: retângulos separados não se sobrepõem', () => {
  assert.equal(overlapArea(rect(0, 0, 100, 100), rect(200, 0, 100, 100)), 0);
  assert.equal(overlapArea(rect(0, 0, 100, 100), rect(50, 50, 100, 100)), 2500);
});

test('summarizeTabStates: agrega e lista abas reprovadas', () => {
  const s = summarizeTabStates([{ tab: 'inicio', status: 'PASS' }, { tab: 'caixa', status: 'FAIL' }]);
  assert.equal(s.status, 'FAIL');
  assert.equal(s.failed, 1);
  assert.deepEqual(s.failedTabs, ['caixa']);
});
