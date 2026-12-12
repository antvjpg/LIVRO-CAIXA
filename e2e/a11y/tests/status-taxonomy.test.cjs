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
