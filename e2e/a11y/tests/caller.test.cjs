'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runAlpha02 } = require('../caller.cjs');
const { createFakeAdapter } = require('../adapters/fake-adapter.cjs');
const { validRequest } = require('./support/valid-request.cjs');

test('caller returns Core result without conversion', async () => {
  const result = await runAlpha02(validRequest({ requestId: 'alpha-02' }), createFakeAdapter({ accessibility: null, provenance: { source: 'fake' } }));

  assert.equal(result.executionStatus, 'completed');
  assert.equal(result.accessibility, null);
  assert.deepEqual(result.provenance, { source: 'fake' });
  assert.equal(result.operationError, null);
  assert.notEqual(result.executionStatus, 'PASS');
});

test('caller forwards exact request and capability to Core', async () => {
  const request = validRequest({ requestId: 'alpha-02' });
  let received = null;
  const capability = { async collect(value) { received = value; return { accessibility: { state: 'unknown' } }; } };

  await runAlpha02(request, capability);

  assert.equal(received, request);
});

test('caller preserves partial evidence followed by operationError', async () => {
  const accessibility = { state: 'partial', incomplete: [{ id: 'x' }] };
  const operationError = { name: 'Partial', message: 'x', originalCause: { raw: true }, secondary: ['x'] };
  const result = await runAlpha02(validRequest({ requestId: 'alpha-02' }), createFakeAdapter({ accessibility, provenance: { source: 'fake' }, operationError }));

  assert.equal(result.executionStatus, 'incomplete');
  assert.deepEqual(result.accessibility, accessibility);
  assert.equal(result.operationError.name, 'Partial');
  assert.notEqual(result.executionStatus, 'PASS');
});

test('caller preserves no-pass states', async () => {
  for (const state of ['unknown', 'not-applicable', 'notApplicable', 'inapplicable']) {
    const result = await runAlpha02(validRequest({ requestId: 'alpha-02' }), createFakeAdapter({ accessibility: { state } }));
    assert.equal(result.accessibility.state, state);
    assert.notEqual(result.executionStatus, 'PASS');
  }
});
