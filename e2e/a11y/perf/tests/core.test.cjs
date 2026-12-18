'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runCore } = require('../core/core.cjs');
const { createFakeAdapter } = require('../adapters/fake-adapter.cjs');
const { validRequest } = require('./support/valid-request.cjs');

test('core passes the exact request to collect', async () => {
  const request = validRequest({ requestId: 'core-exact' });
  let received = null;
  const capability = { async collect(value) { received = value; return { performance: { meta: { capabilityId: 'fake' } } }; } };

  await runCore(request, capability);

  assert.equal(received, request);
});

test('core preserves performance and provenance', async () => {
  const performance = { animation: { records: [{ reducedMotionActive: false, suppressed: false }] } };
  const result = await runCore(validRequest({ requestId: 'core-preserve' }), createFakeAdapter({ performance, provenance: { capabilityId: 'fake', collectedAt: '2026-12-12T00:00:00Z' } }));

  assert.equal(result.executionStatus, 'completed');
  assert.deepEqual(result.performance, performance);
  assert.deepEqual(result.provenance, { capabilityId: 'fake', collectedAt: '2026-12-12T00:00:00Z' });
  assert.equal(result.operationError, null);
  assert.equal(result.experimental, true);
});

test('core rejects invalid request before collect', async () => {
  let called = false;
  const capability = { async collect() { called = true; return { performance: null }; } };
  const result = await runCore(validRequest({ requestId: 'secret-request-id', contractVersion: '9.9.9' }), capability);

  assert.equal(result.executionStatus, 'rejected');
  assert.equal(result.performance, null);
  assert.equal(result.operationError.name, 'invalidRequest');
  assert.match(result.requestId, /^req_[0-9a-f]{20}$/);
  assert.match(result.operationError.requestId, /^req_[0-9a-f]{20}$/);
  assert.ok(!JSON.stringify(result).includes('secret-request-id'));
  assert.equal(called, false);
});

test('core rejects capability without collect', async () => {
  const result = await runCore(validRequest({ requestId: 'core-cap' }), {});

  assert.equal(result.executionStatus, 'rejected');
  assert.equal(result.operationError.name, 'invalidCapability');
});

test('core rejects capability identity mismatch', async () => {
  const capability = { id: 'cdp', async collect() { return { performance: null }; } };
  const result = await runCore(validRequest({ requestId: 'core-cap' }), capability);

  assert.equal(result.executionStatus, 'rejected');
  assert.equal(result.operationError.name, 'capabilityIdentityMismatch');
});

test('core fails when collect returns neither performance nor operationError', async () => {
  const result = await runCore(validRequest({ requestId: 'core-invalid' }), createFakeAdapter({ something: true }));

  assert.equal(result.executionStatus, 'failed');
  assert.equal(result.performance, null);
  assert.equal(result.operationError.name, 'invalidPerformanceResult');
});

test('core marks performance plus operationError as incomplete', async () => {
  const performance = { paint: { firstPaint: 12 } };
  const result = await runCore(validRequest({ requestId: 'core-partial' }), createFakeAdapter({ performance, operationError: { name: 'Partial', message: 'x' } }));

  assert.equal(result.executionStatus, 'incomplete');
  assert.deepEqual(result.performance, performance);
  assert.equal(result.operationError.name, 'Partial');
});

test('core fails on operationError-only without inventing performance', async () => {
  const result = await runCore(validRequest({ requestId: 'core-error' }), createFakeAdapter({ operationError: { name: 'Boom', message: 'x' } }));

  assert.equal(result.executionStatus, 'failed');
  assert.equal(result.performance, null);
  assert.equal(result.operationError.name, 'Boom');
});

test('core fails when collect throws', async () => {
  const result = await runCore(validRequest({ requestId: 'core-throw' }), createFakeAdapter(new Error('boom')));

  assert.equal(result.executionStatus, 'failed');
  assert.equal(result.performance, null);
  assert.equal(result.operationError.operation, 'capability.collect');
});

test('core keeps partial evidence when collect throws with performance attached', async () => {
  const error = new Error('partial');
  error.performance = { component: { measures: [{ name: 'renderLedger', startTime: 0, duration: 7 }] } };
  const result = await runCore(validRequest({ requestId: 'core-throw-partial' }), createFakeAdapter(error));

  assert.equal(result.executionStatus, 'incomplete');
  assert.deepEqual(result.performance, { component: { measures: [{ name: 'renderLedger', startTime: 0, duration: 7 }] } });
  assert.equal(result.operationError.operation, 'capability.collect');
});

test('core fails on a null or undefined performance without inventing evidence', async () => {
  const undefinedResult = await runCore(validRequest({ requestId: 'core-undefined' }), createFakeAdapter({ performance: undefined }));
  const nullResult = await runCore(validRequest({ requestId: 'core-null' }), createFakeAdapter({ performance: null }));

  for (const result of [undefinedResult, nullResult]) {
    assert.equal(result.executionStatus, 'failed');
    assert.equal(result.performance, null);
    assert.equal(result.operationError.name, 'invalidPerformanceResult');
  }
});
