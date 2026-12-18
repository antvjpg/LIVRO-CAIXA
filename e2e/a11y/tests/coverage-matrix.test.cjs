'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildCoverageMatrix } = require('../core/coverage-matrix.cjs');

test('matriz distingue cobertura responsiva esperada e observada sem preencher ausência como PASS', () => {
  const matrix = buildCoverageMatrix({
    tabs: ['inicio', 'caixa'],
    viewports: [320, 1280],
    coverage: {
      'inicio@320': { status: 'OBSERVED', controls: [{}, {}], states: { error: 0 } },
      'inicio@1280': { status: 'OBSERVED', controls: [{}], states: { error: 1 } },
      'caixa@1280': { status: 'OBSERVED', controls: [] },
    },
    axeSummaries: {
      'inicio@320': { executionStatus: 'completed', state: 'violations', counts: { violations: 2, incomplete: 1 } },
    },
    screenReaderScope: { viewports: [1280], states: ['abas principais'], excluded: ['drawer aberto'] },
    screenReaderTabs: { inicio: { status: 'OBSERVED', ax: { status: 'UNAVAILABLE' }, dom: { status: 'OBSERVED' }, totals: { violations: 0, incomplete: 1 } } },
    keyboard: { 'inicio@320': { status: 'OBSERVED' } },
    reducedMotion: { status: 'OBSERVED' },
    manualChecks: [{ id: 'nvda', status: 'LIMITATION_ACCEPTED' }],
  });

  assert.equal(matrix.schema, 'a11y-coverage-matrix/1.0');
  assert.equal(matrix.responsiveUi.expected, 4);
  assert.equal(matrix.responsiveUi.observed, 3);
  assert.equal(matrix.responsiveUi.rows.find((row) => row.tab === 'caixa' && row.viewportWidth === 320).status, 'NOT_COLLECTED');
  assert.equal(matrix.responsiveUi.rows.find((row) => row.tab === 'inicio' && row.viewportWidth === 320).controlCount, 2);
  assert.deepEqual(matrix.declared.semanticDomAx.viewportWidths, [1280]);
  assert.equal(matrix.semanticDomAx.observedTabs, 1);
  assert.equal(matrix.semanticDomAx.tabs[0].axStatus, 'UNAVAILABLE');
  assert.equal(matrix.axe.scans[0].violations, 2);
  assert.equal(matrix.declared.physicalScreenReaders, 'NOT_REQUIRED_BY_OWNER_DECISION');
});

test('matriz rejeita contratos de entrada inválidos', () => {
  assert.throws(() => buildCoverageMatrix({ tabs: [], viewports: [1280], coverage: {}, axeSummaries: {} }), /tabs/);
  assert.throws(() => buildCoverageMatrix({ tabs: ['inicio'], viewports: [0], coverage: {}, axeSummaries: {} }), /viewports/);
  assert.throws(() => buildCoverageMatrix({ tabs: ['inicio'], viewports: [1280], coverage: null, axeSummaries: {} }), /coverage/);
});
