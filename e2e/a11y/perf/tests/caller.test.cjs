'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runPerfAlpha01 } = require('../caller.cjs');
const { createFakeAdapter } = require('../adapters/fake-adapter.cjs');
const { validRequest } = require('./support/valid-request.cjs');

test('caller returns Core result without conversion', async () => {
  const result = await runPerfAlpha01(validRequest({ requestId: 'alpha-01' }), createFakeAdapter({ performance: { meta: { capabilityId: 'fake' } }, provenance: { source: 'fake' } }));

  assert.equal(result.executionStatus, 'completed');
  assert.deepEqual(result.performance, { meta: { capabilityId: 'fake' } });
  assert.deepEqual(result.provenance, { source: 'fake' });
  assert.equal(result.operationError, null);
  assert.notEqual(result.executionStatus, 'PASS');
});

test('caller forwards exact request and capability to Core', async () => {
  const request = validRequest({ requestId: 'alpha-01' });
  let received = null;
  const capability = { async collect(value) { received = value; return { performance: { meta: { capabilityId: 'fake' } } }; } };

  await runPerfAlpha01(request, capability);

  assert.equal(received, request);
});

test('caller preserves partial evidence followed by operationError', async () => {
  const performance = { component: { measures: [{ name: 'renderLedger', startTime: 10, duration: 42 }] } };
  const operationError = { name: 'Partial', message: 'x', originalCause: { raw: true }, secondary: ['x'] };
  const result = await runPerfAlpha01(validRequest({ requestId: 'alpha-01' }), createFakeAdapter({ performance, provenance: { source: 'fake' }, operationError }));

  assert.equal(result.executionStatus, 'incomplete');
  assert.deepEqual(result.performance, performance);
  assert.equal(result.operationError.name, 'Partial');
  assert.notEqual(result.executionStatus, 'PASS');
});

test('caller preserves no-pass states', async () => {
  for (const state of ['unknown', 'not-applicable', 'notApplicable', 'inapplicable']) {
    const result = await runPerfAlpha01(validRequest({ requestId: 'alpha-01' }), createFakeAdapter({ performance: { state } }));
    assert.equal(result.performance.state, state);
    assert.notEqual(result.executionStatus, 'PASS');
  }
});
