'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runCore } = require('../core/create-core.cjs');
const { createFakeAdapter } = require('../adapters/fake-adapter.cjs');

test('valid invocation calls collect and preserves accessibility and provenance', async () => {
  const request = { requestId: 'alpha-01-test', scenario: 'fake' };
  let received = null;
  const capability = {
    async collect(value) {
      received = value;
      return {
        accessibility: { state: 'unknown', evidence: [], raw: { untouched: true } },
        provenance: { source: 'fake', scenario: 'fake' },
      };
    },
  };

  const result = await runCore(request, capability);

  assert.equal(received, request);
  assert.equal(result.executionStatus, 'completed');
  assert.equal(result.operationError, null);
  assert.deepEqual(result.accessibility, { state: 'unknown', evidence: [], raw: { untouched: true } });
  assert.deepEqual(result.provenance, { source: 'fake', scenario: 'fake' });
  assert.notEqual(result.executionStatus, 'PASS');
});

test('fake adapter returns collected value without browser or network', async () => {
  const accessibility = { state: 'partial', violations: [{ id: 'example' }], incomplete: [] };
  const capability = createFakeAdapter({ accessibility, provenance: { source: 'fake-adapter' } });

  const result = await runCore({ requestId: 'fake-success' }, capability);

  assert.equal(result.executionStatus, 'completed');
  assert.deepEqual(result.accessibility, accessibility);
  assert.deepEqual(result.provenance, { source: 'fake-adapter' });
  assert.notEqual(result.executionStatus, 'PASS');
});

test('operational failure is propagated and not converted to success', async () => {
  const error = new Error('collect failed');
  error.name = 'FakeOperationError';
  const result = await runCore({ requestId: 'fake-error' }, createFakeAdapter(error));

  assert.equal(result.executionStatus, 'operationError');
  assert.equal(result.accessibility, null);
  assert.equal(result.operationError.name, 'FakeOperationError');
  assert.equal(result.operationError.message, 'collect failed');
  assert.notEqual(result.executionStatus, 'PASS');
  assert.notEqual(result.executionStatus, 'completed');
});

test('invalid request is rejected without calling capability', async () => {
  let called = false;
  const capability = { async collect() { called = true; return { accessibility: null }; } };

  const result = await runCore({}, capability);

  assert.equal(result.executionStatus, 'invalidRequest');
  assert.equal(called, false);
  assert.equal(result.operationError.name, 'invalidRequest');
  assert.notEqual(result.executionStatus, 'PASS');
});

test('invalid capability is rejected', async () => {
  const result = await runCore({ requestId: 'invalid-capability' }, {});

  assert.equal(result.executionStatus, 'invalidCapability');
  assert.equal(result.operationError.name, 'invalidCapability');
  assert.notEqual(result.executionStatus, 'PASS');
});

test('invalid capability return is an operation error', async () => {
  const result = await runCore({ requestId: 'invalid-result' }, createFakeAdapter({ nope: true }));

  assert.equal(result.executionStatus, 'operationError');
  assert.equal(result.operationError.name, 'invalidAccessibilityResult');
  assert.notEqual(result.executionStatus, 'PASS');
});

test('partial evidence is preserved, not converted', async () => {
  const partial = { state: 'partial', violations: [], incomplete: [{ id: 'unknown' }], notApplicable: [] };
  const result = await runCore({ requestId: 'partial' }, createFakeAdapter({ accessibility: partial }));

  assert.equal(result.executionStatus, 'completed');
  assert.deepEqual(result.accessibility, partial);
  assert.notEqual(result.executionStatus, 'PASS');
});

test('unknown and not-applicable are preserved, not converted', async () => {
  const accessibility = { state: 'unknown', child: { state: 'not-applicable', reason: 'not evaluated' } };
  const result = await runCore({ requestId: 'no-conversion' }, createFakeAdapter({ accessibility }));

  assert.deepEqual(result.accessibility, accessibility);
  assert.notEqual(result.executionStatus, 'PASS');
});

test('core has no direct dependency on Playwright, axe-core, or CDP', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../core/create-core.cjs'), 'utf8');

  for (const forbidden of ['@playwright/test', 'playwright', 'axe-core', 'chrome-remote-interface', 'CDP']) {
    assert.ok(!source.includes(forbidden), `core must not reference ${forbidden}`);
  }
});
