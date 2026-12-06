'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { CLOSURE_QUESTIONS, ClosureError, evaluateClosure } = require('../core/closure.cjs');

function statuses(overrides = {}) {
  return Object.fromEntries(CLOSURE_QUESTIONS.map((q) => [q, overrides[q] || 'DECIDIDA']));
}

test('closure is ready only when every question is decided or forwarded', () => {
  assert.equal(evaluateClosure(statuses()).ready, true);

  const forwarded = evaluateClosure(statuses({ Q6: 'ENCAMINHADA' }));
  assert.equal(forwarded.ready, true);
  assert.deepEqual(forwarded.forwarded, [{ question: 'Q6', status: 'ENCAMINHADA' }]);
});

test('partial or pending questions block closure', () => {
  const partial = evaluateClosure(statuses({ Q3: 'PARCIAL', Q10: 'PENDENTE' }));
  assert.equal(partial.ready, false);
  assert.deepEqual(partial.blockers, [
    { question: 'Q3', status: 'PARCIAL' },
    { question: 'Q10', status: 'PENDENTE' },
  ]);
});

test('missing or invalid status is refused', () => {
  const missing = statuses();
  delete missing.Q12;
  assert.throws(() => evaluateClosure(missing), (e) => e instanceof ClosureError && e.code === 'missing_status');
  assert.throws(() => evaluateClosure(statuses({ Q1: 'PASS' })), (e) => e.code === 'invalid_status');
});
