'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  AUXILIARY_STATES, CONTRACTUAL_STATES, isAuxiliaryState, isContractualState, describeAuxiliary,
} = require('../core/status-taxonomy.cjs');

test('B6 auxiliary states never replace contractual states', () => {
  assert.deepEqual([...AUXILIARY_STATES], [
    'IMPLEMENTATION_COMPLETE', 'VALIDATION_PENDING', 'EXTERNAL_DEPENDENCY', 'PRODUCT_FLOW_PENDING',
  ]);
  for (const estado of AUXILIARY_STATES) {
    assert.equal(isAuxiliaryState(estado), true, estado);
    assert.equal(isContractualState(estado), false, `${estado} não pode ser contratual`);
    assert.equal(CONTRACTUAL_STATES.includes(estado), false, estado);
    assert.equal(typeof describeAuxiliary(estado), 'string');
  }
  for (const estado of ['PASS', 'FAIL', 'BLOCKED', 'NOT RUN', 'PARCIAL', 'EM CONFLITO']) {
    assert.equal(isContractualState(estado), true, estado);
    assert.equal(isAuxiliaryState(estado), false, estado);
  }
  assert.ok(!AUXILIARY_STATES.includes('PASS'));
  assert.equal(describeAuxiliary('PASS'), null);
});

test('F12: a matriz de rastreabilidade usa apenas o vocabulário da taxonomia', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const file = path.join(__dirname, '..', 'docs', 'b6', 'RASTREABILIDADE.md');
  const lines = fs.readFileSync(file, 'utf8').split('\n').filter((line) => /^\| (C\d\d|B7|Revisão|Aceite)/.test(line));
  assert.ok(lines.length >= 17, `linhas da matriz encontradas: ${lines.length}`);
  for (const line of lines) {
    const cells = line.split('|');
    const criterio = cells[1].trim();
    const auxiliar = cells[6] || '';
    const contratual = cells[7] || '';
    for (const estado of auxiliar.match(/`([A-Z_ ]+)`/g) || []) {
      assert.equal(isAuxiliaryState(estado.replaceAll('`', '')), true, `${criterio}: auxiliar ${estado}`);
    }
    for (const estado of contratual.match(/`([A-Z_ ]+)`/g) || []) {
      assert.equal(isContractualState(estado.replaceAll('`', '')), true, `${criterio}: contratual ${estado}`);
    }
  }
});
