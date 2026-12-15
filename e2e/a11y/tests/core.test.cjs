'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runCore } = require('../core/core.cjs');
const { createFakeAdapter } = require('../adapters/fake-adapter.cjs');
const { validRequest } = require('./support/valid-request.cjs');

test('valid invocation calls collect and preserves accessibility and provenance', async () => {
  const request = validRequest({ requestId: 'alpha-01-test' });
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

  const result = await runCore(validRequest({ requestId: 'fake-success' }), capability);

  assert.equal(result.executionStatus, 'completed');
  assert.deepEqual(result.accessibility, accessibility);
  assert.deepEqual(result.provenance, { source: 'fake-adapter' });
  assert.notEqual(result.executionStatus, 'PASS');
});

test('operational failure before evidence is separated from execution state', async () => {
  const error = new Error('collect failed');
  error.name = 'FakeOperationError';
  const result = await runCore(validRequest({ requestId: 'fake-error' }), createFakeAdapter(error));

  assert.equal(result.executionStatus, 'failed');
  assert.equal(result.accessibility, null);
  assert.equal(result.operationError.name, 'FakeOperationError');
  assert.equal(result.operationError.message, 'collect failed');
  assert.equal(result.operationError.requestId, result.requestId);
  assert.match(result.requestId, /^req_[0-9a-f]{20}$/);
  assert.equal(JSON.stringify(result).includes('fake-error'), false);
  assert.notEqual(result.executionStatus, 'PASS');
  assert.notEqual(result.executionStatus, 'completed');
});

test('partial evidence followed by failure is not discarded', async () => {
  const error = new Error('failed after partial collection');
  error.name = 'PartialCollectionError';
  error.accessibility = { state: 'partial', violations: [{ id: 'example' }], incomplete: [] };
  error.provenance = { source: 'fake', stage: 'before-failure' };
  error.originalCause = { raw: 'root' };
  error.secondary = [new Error('secondary failure')];
  error.context = { operation: 'collect' };

  const result = await runCore(validRequest({ requestId: 'partial-then-error' }), createFakeAdapter(error));

  assert.equal(result.executionStatus, 'incomplete');
  assert.deepEqual(result.accessibility, error.accessibility);
  assert.deepEqual(result.provenance, error.provenance);
  assert.equal(result.operationError.name, 'PartialCollectionError');
  assert.deepEqual(result.operationError.originalCause, error.originalCause);
  assert.deepEqual(result.operationError.secondary, [{ name: 'Error', message: 'secondary failure' }]);
  assert.deepEqual(result.operationError.context, error.context);
  assert.notEqual(result.executionStatus, 'PASS');
});

test('valid accessibility with operational error remains separate', async () => {
  const collected = {
    accessibility: { state: 'unknown', violations: [], incomplete: [{ id: 'x' }] },
    provenance: { source: 'fake', stage: 'complete' },
    operationError: {
      name: 'capabilityWarning',
      message: 'operation did not fully complete',
      originalCause: { raw: 'root' },
      secondary: ['secondary'],
      context: { requestId: 'capability-error' },
    },
  };

  const result = await runCore(validRequest({ requestId: 'capability-error' }), createFakeAdapter(collected));

  assert.equal(result.executionStatus, 'incomplete');
  assert.deepEqual(result.accessibility, collected.accessibility);
  assert.deepEqual(result.provenance, collected.provenance);
  assert.equal(result.operationError.name, 'capabilityWarning');
  assert.deepEqual(result.operationError.originalCause, collected.operationError.originalCause);
  assert.deepEqual(result.operationError.secondary, collected.operationError.secondary);
  assert.notEqual(result.executionStatus, 'PASS');
});

test('operationError-only result is preserved without invented accessibility', async () => {
  const collected = {
    provenance: { source: 'fake', stage: 'error-only' },
    operationError: {
      name: 'capabilityFailure',
      message: 'no accessibility result',
      originalCause: { raw: 'root' },
      secondary: ['secondary'],
      context: { requestId: 'operation-error-only' },
    },
  };

  const result = await runCore(validRequest({ requestId: 'operation-error-only' }), createFakeAdapter(collected));

  assert.equal(result.executionStatus, 'failed');
  assert.equal(result.accessibility, null);
  assert.deepEqual(result.provenance, collected.provenance);
  assert.equal(result.operationError.name, 'capabilityFailure');
  assert.equal(result.operationError.message, 'no accessibility result');
  assert.deepEqual(result.operationError.originalCause, collected.operationError.originalCause);
  assert.deepEqual(result.operationError.secondary, collected.operationError.secondary);
  assert.deepEqual(result.operationError.context, { requestId: result.requestId });
  assert.equal(JSON.stringify(result).includes('operation-error-only'), false);
  assert.notEqual(result.operationError.name, 'invalidAccessibilityResult');
  assert.notEqual(result.executionStatus, 'PASS');
});

test('original cause and secondary errors are preserved', async () => {
  const originalCause = { raw: 'root cause' };
  const secondary = { raw: 'secondary' };
  const error = new Error('operation failed');
  error.name = 'OperationError';
  error.cause = originalCause;
  error.secondary = secondary;
  error.context = { requestId: 'cause-test' };

  const result = await runCore(validRequest({ requestId: 'cause-test' }), createFakeAdapter(error));

  assert.equal(result.executionStatus, 'failed');
  assert.deepEqual(result.operationError.originalCause, originalCause);
  assert.deepEqual(result.operationError.secondary, [secondary]);
  assert.deepEqual(result.operationError.context, { requestId: result.requestId });
  assert.notEqual(result.executionStatus, 'PASS');
});

test('thrown plain object preserves available operation error and evidence fields', async () => {
  const thrown = {
    name: 'PlainOperationError',
    message: 'plain object failure',
    accessibility: { state: 'partial', incomplete: [] },
    provenance: { source: 'fake', stage: 'thrown' },
    originalCause: { raw: 'root' },
    secondary: ['secondary'],
    context: { requestId: 'thrown-object' },
  };

  const result = await runCore(validRequest({ requestId: 'thrown-object' }), {
    async collect() { throw thrown; },
  });

  assert.equal(result.executionStatus, 'incomplete');
  assert.deepEqual(result.accessibility, thrown.accessibility);
  assert.deepEqual(result.provenance, thrown.provenance);
  assert.equal(result.operationError.name, 'PlainOperationError');
  assert.equal(result.operationError.message, 'plain object failure');
  assert.deepEqual(result.operationError.originalCause, thrown.originalCause);
  assert.deepEqual(result.operationError.secondary, thrown.secondary);
  assert.deepEqual(result.operationError.context, { requestId: result.requestId });
  assert.notEqual(result.executionStatus, 'PASS');
});

test('invalid request is rejected without calling capability', async () => {
  let called = false;
  const capability = { async collect() { called = true; return { accessibility: null }; } };

  const result = await runCore({}, capability);

  assert.equal(result.executionStatus, 'rejected');
  assert.equal(called, false);
  assert.equal(result.operationError.name, 'invalidRequest');
  assert.equal(result.operationError.originalCause, null);
  assert.ok(Array.isArray(result.operationError.context.validationErrors));
  assert.notEqual(result.executionStatus, 'PASS');
});

test('unknown contract version is rejected without calling capability', async () => {
  let called = false;
  const capability = { async collect() { called = true; return { accessibility: null }; } };

  const result = await runCore(validRequest({ contractVersion: '9.9.9' }), capability);

  assert.equal(result.executionStatus, 'rejected');
  assert.equal(called, false);
  assert.deepEqual(
    result.operationError.context.validationErrors.map((e) => e.code),
    ['contract_version_unknown']
  );
  assert.notEqual(result.executionStatus, 'PASS');
});

test('invalid capability is rejected', async () => {
  const result = await runCore(validRequest({ requestId: 'invalid-capability' }), {});

  assert.equal(result.executionStatus, 'rejected');
  assert.equal(result.operationError.name, 'invalidCapability');
  assert.notEqual(result.executionStatus, 'PASS');
});

test('invalid capability return is failed and preserves available evidence', async () => {
  const result = await runCore(validRequest({ requestId: 'invalid-result' }), createFakeAdapter({ nope: true }));

  assert.equal(result.executionStatus, 'failed');
  assert.equal(result.operationError.name, 'invalidAccessibilityResult');
  assert.notEqual(result.executionStatus, 'PASS');
});

test('partial evidence is preserved, not converted', async () => {
  const partial = { state: 'partial', violations: [], incomplete: [{ id: 'unknown' }], notApplicable: [] };
  const result = await runCore(validRequest({ requestId: 'partial' }), createFakeAdapter({ accessibility: partial }));

  assert.equal(result.executionStatus, 'completed');
  assert.deepEqual(result.accessibility, partial);
  assert.notEqual(result.executionStatus, 'PASS');
});

test('unknown and not-applicable are preserved, not converted', async () => {
  const accessibility = { state: 'unknown', child: { state: 'not-applicable', reason: 'not evaluated' } };
  const result = await runCore(validRequest({ requestId: 'no-conversion' }), createFakeAdapter({ accessibility }));

  assert.deepEqual(result.accessibility, accessibility);
  assert.notEqual(result.executionStatus, 'PASS');
});

test('executionStatus uses provisional lifecycle states and never PASS', async () => {
  const valid = await runCore(validRequest({ requestId: 'valid' }), createFakeAdapter({ accessibility: null }));
  const failed = await runCore(validRequest({ requestId: 'failed' }), createFakeAdapter(new Error('x')));
  const rejected = await runCore({ requestId: '' }, createFakeAdapter({ accessibility: null }));

  assert.equal(valid.executionStatus, 'completed');
  assert.equal(failed.executionStatus, 'failed');
  assert.equal(rejected.executionStatus, 'rejected');
  assert.notEqual(valid.executionStatus, 'PASS');
  assert.notEqual(failed.executionStatus, 'PASS');
  assert.notEqual(rejected.executionStatus, 'PASS');
});

test('operationError.requestId is the run requestId in both paths', async () => {
  const fromReturn = await runCore(validRequest({ requestId: 'run-id' }), createFakeAdapter({
    accessibility: {},
    operationError: { name: 'x', message: 'y', requestId: 'capability-id' },
  }));
  assert.equal(fromReturn.operationError.requestId, fromReturn.requestId);
  assert.match(fromReturn.requestId, /^req_[0-9a-f]{20}$/);

  const thrown = new Error('z');
  thrown.requestId = 'capability-id';
  const fromThrow = await runCore(validRequest({ requestId: 'run-id' }), createFakeAdapter(thrown));
  assert.equal(fromThrow.operationError.requestId, fromThrow.requestId);
});

test('capability requestId is preserved in context.capabilityRequestId', async () => {
  const fromReturn = await runCore(validRequest({ requestId: 'run-id' }), createFakeAdapter({
    accessibility: {},
    operationError: { name: 'x', message: 'y', requestId: 'capability-id', context: { foo: 1 } },
  }));
  assert.equal(fromReturn.operationError.requestId, fromReturn.requestId);
  assert.deepEqual(Object.keys(fromReturn.operationError.context), ['foo', 'capabilityRequestId']);
  assert.match(fromReturn.operationError.context.capabilityRequestId, /^req_[0-9a-f]{20}$/);
  assert.notEqual(fromReturn.operationError.context.capabilityRequestId, 'capability-id');
  assert.notEqual(fromReturn.operationError.context.capabilityRequestId, fromReturn.requestId);

  const thrown = new Error('z');
  thrown.requestId = 'capability-id';
  const fromThrow = await runCore(validRequest({ requestId: 'run-id' }), createFakeAdapter(thrown));
  assert.equal(fromThrow.operationError.requestId, fromThrow.requestId);
  assert.match(fromThrow.operationError.context.capabilityRequestId, /^req_[0-9a-f]{20}$/);
  assert.notEqual(fromThrow.operationError.context.capabilityRequestId, 'capability-id');
});

test('capability requestId does not overwrite an existing context key', async () => {
  const result = await runCore(validRequest({ requestId: 'run-id' }), createFakeAdapter({
    accessibility: {},
    operationError: {
      name: 'x',
      message: 'y',
      requestId: 'top-level-id',
      context: { capabilityRequestId: 'context-id' },
    },
  }));
  assert.equal(result.operationError.requestId, result.requestId);
  assert.match(result.operationError.context.capabilityRequestId, /^req_[0-9a-f]{20}$/);
  assert.notEqual(result.operationError.context.capabilityRequestId, 'context-id');
  assert.notEqual(result.operationError.context.capabilityRequestId, result.requestId);
});

test('absent capability requestId leaves context unchanged', async () => {
  const result = await runCore(validRequest({ requestId: 'run-id' }), createFakeAdapter({
    accessibility: {},
    operationError: { name: 'x', message: 'y', context: { foo: 1 } },
  }));
  assert.deepEqual(result.operationError.context, { foo: 1 });
  assert.equal(Object.prototype.hasOwnProperty.call(result.operationError.context, 'capabilityRequestId'), false);
});

test('accessibility undefined is normalized to null and kept in JSON', async () => {
  const returned = await runCore(validRequest({ requestId: 'undefined-accessibility' }), createFakeAdapter({ accessibility: undefined }));

  assert.equal(returned.accessibility, null);
  assert.equal(JSON.parse(JSON.stringify(returned)).accessibility, null);

  const error = new Error('u');
  error.accessibility = undefined;
  const thrown = await runCore(validRequest({ requestId: 'undefined-thrown' }), createFakeAdapter(error));

  assert.equal(thrown.accessibility, null);
  assert.equal(thrown.executionStatus, 'failed');
  assert.notEqual(thrown.executionStatus, 'PASS');
});

test('accessibility null remains explicit and is not dropped', async () => {
  const result = await runCore(validRequest({ requestId: 'null-accessibility' }), createFakeAdapter({ accessibility: null }));

  assert.equal(result.accessibility, null);
  assert.ok(Object.prototype.hasOwnProperty.call(result, 'accessibility'));
  assert.notEqual(result.executionStatus, 'PASS');
});

test('capability top-level requestId does not replace the run requestId', async () => {
  const result = await runCore(
    validRequest({ requestId: 'run-id' }),
    createFakeAdapter({ requestId: 'capability-forged', accessibility: {}, provenance: { source: 'fake' } })
  );

  assert.match(result.requestId, /^req_[0-9a-f]{20}$/);
  assert.notEqual(result.requestId, 'run-id');
  assert.equal(result.operationError, null);
  assert.notEqual(result.requestId, 'capability-forged');
});

test('operationError.requestId always equals the result requestId', async () => {
  const fromReturn = await runCore(validRequest({ requestId: 'run-id' }), createFakeAdapter({
    accessibility: {},
    operationError: { name: 'x', message: 'y', requestId: 'capability-id' },
  }));
  assert.equal(fromReturn.operationError.requestId, fromReturn.requestId);

  const thrown = new Error('z');
  thrown.requestId = 'capability-id';
  const fromThrow = await runCore(validRequest({ requestId: 'run-id' }), createFakeAdapter(thrown));
  assert.equal(fromThrow.operationError.requestId, fromThrow.requestId);
});

test('Core does not invent execution or evidence identifiers in the result', async () => {
  const result = await runCore(validRequest({ requestId: 'no-invented-ids' }), createFakeAdapter({ accessibility: null }));

  for (const key of ['runId', 'runAttempt', 'workflowId', 'executionId', 'evidenceId']) {
    assert.equal(Object.prototype.hasOwnProperty.call(result, key), false, key);
  }
  assert.match(result.requestId, /^req_[0-9a-f]{20}$/);
  assert.notEqual(result.requestId, 'no-invented-ids');
});

test('Q3 matrix: accessibility outcome dimensions are never collapsed', async () => {
  const cases = [
    { label: 'violations', accessibility: { state: 'violations', violations: [{ id: 'color-contrast' }], passes: [], incomplete: [] }, expectedStatus: 'completed' },
    { label: 'passes only', accessibility: { state: 'passes', violations: [], passes: [{ id: 'ok' }], incomplete: [] }, expectedStatus: 'completed' },
    { label: 'not-applicable', accessibility: { state: 'not-applicable', reason: 'no target' }, expectedStatus: 'completed' },
    { label: 'unknown', accessibility: { state: 'unknown' }, expectedStatus: 'completed' },
    { label: 'inapplicable', accessibility: { state: 'inapplicable' }, expectedStatus: 'completed' },
  ];

  for (const item of cases) {
    const result = await runCore(validRequest({ requestId: `q3-${item.label}` }), createFakeAdapter({ accessibility: item.accessibility }));
    assert.equal(result.executionStatus, item.expectedStatus, item.label);
    assert.deepEqual(result.accessibility, item.accessibility, item.label);
    assert.notEqual(result.executionStatus, 'PASS', item.label);
  }
});

test('Q3 matrix: incomplete keeps partial evidence and operation error side by side', async () => {
  const accessibility = { state: 'partial', violations: [{ id: 'known' }], incomplete: [{ id: 'unresolved' }] };
  const result = await runCore(validRequest({ requestId: 'q3-incomplete' }), createFakeAdapter({
    accessibility,
    provenance: { source: 'fake' },
    operationError: { name: 'Partial', message: 'x', originalCause: { raw: true }, secondary: ['y'] },
  }));

  assert.equal(result.executionStatus, 'incomplete');
  assert.deepEqual(result.accessibility, accessibility);
  assert.deepEqual(result.provenance, { source: 'fake' });
  assert.equal(result.operationError.name, 'Partial');
  assert.notEqual(result.executionStatus, 'PASS');
});

test('Q3 matrix: failure without usable evidence does not infer accessibility', async () => {
  const result = await runCore(validRequest({ requestId: 'q3-failed' }), createFakeAdapter(new Error('collect failed')));

  assert.equal(result.executionStatus, 'failed');
  assert.equal(result.accessibility, null);
  assert.notEqual(result.operationError, null);
  assert.notEqual(result.executionStatus, 'PASS');
});

test('Q3 matrix: operationError-only is failed regardless of provenance metadata', async () => {
  const errorOnly = await runCore(validRequest({ requestId: 'q3-error-only' }), createFakeAdapter({
    operationError: { name: 'Op', message: 'm' },
  }));
  const withProvenance = await runCore(validRequest({ requestId: 'q3-error-prov' }), createFakeAdapter({
    provenance: { source: 'fake' },
    operationError: { name: 'Op', message: 'm' },
  }));

  assert.equal(errorOnly.executionStatus, 'failed');
  assert.equal(withProvenance.executionStatus, 'failed');
  assert.equal(errorOnly.accessibility, null);
  assert.equal(withProvenance.accessibility, null);
});

test('Q3 matrix: result shape has only the documented dimensions', async () => {
  const result = await runCore(validRequest({ requestId: 'q3-shape' }), createFakeAdapter({ accessibility: null }));

  assert.deepEqual(
    Object.keys(result).sort(),
    ['accessibility', 'executionStatus', 'experimental', 'operationError', 'provenance', 'requestId'].sort()
  );
});

test('declared capability id must match the provided capability when it declares one', async () => {
  const request = validRequest({ requestId: 'cap-match', capability: { id: 'collectAccessibility' } });
  let called = false;
  const matching = { id: 'collectAccessibility', async collect() { called = true; return { accessibility: null }; } };
  const mismatching = { id: 'otherCapability', async collect() { called = true; return { accessibility: null }; } };

  const ok = await runCore(request, matching);
  assert.equal(ok.executionStatus, 'completed');
  assert.equal(called, true);

  called = false;
  const bad = await runCore(request, mismatching);
  assert.equal(bad.executionStatus, 'rejected');
  assert.equal(bad.operationError.name, 'capabilityIdentityMismatch');
  assert.equal(called, false);
  assert.notEqual(bad.executionStatus, 'PASS');
});

test('Q3 exception path: provenance alone is failed, accessibility evidence is incomplete', async () => {
  const provenanceOnly = new Error('prov only');
  provenanceOnly.provenance = { source: 'fake' };
  const fromProv = await runCore(validRequest({ requestId: 'exc-prov' }), createFakeAdapter(provenanceOnly));
  assert.equal(fromProv.executionStatus, 'failed');
  assert.deepEqual(fromProv.provenance, { source: 'fake' });

  const nullAccessibility = new Error('null accessibility');
  nullAccessibility.accessibility = null;
  nullAccessibility.provenance = { source: 'fake' };
  const fromNull = await runCore(validRequest({ requestId: 'exc-null' }), createFakeAdapter(nullAccessibility));
  assert.equal(fromNull.executionStatus, 'failed');

  const withEvidence = new Error('evidence');
  withEvidence.accessibility = { state: 'partial' };
  const fromEvidence = await runCore(validRequest({ requestId: 'exc-evidence' }), createFakeAdapter(withEvidence));
  assert.equal(fromEvidence.executionStatus, 'incomplete');
  assert.deepEqual(fromEvidence.accessibility, { state: 'partial' });

  for (const result of [fromProv, fromNull, fromEvidence]) assert.notEqual(result.executionStatus, 'PASS');
});

test('core has no direct dependency on Playwright, axe-core, or CDP', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../core/core.cjs'), 'utf8');

  for (const forbidden of ['@playwright/test', 'playwright', 'axe-core', 'chrome-remote-interface', 'CDP']) {
    assert.ok(!source.includes(forbidden), `core must not reference ${forbidden}`);
  }
});

test('raw request and collected payload never reach operationError', async () => {
  const canary = 'CANARY-f3b1c0ffee';
  const rejected = await runCore(
    { requestId: 'canary-1', password: canary },
    { collect: async () => ({ accessibility: null }) }
  );
  assert.equal(rejected.executionStatus, 'rejected');
  assert.ok(!JSON.stringify(rejected).includes(canary));

  const failed = await runCore(validRequest({ requestId: 'canary-2' }), {
    async collect() {
      return { password: canary };
    },
  });
  assert.equal(failed.executionStatus, 'failed');
  assert.ok(!JSON.stringify(failed).includes(canary));
  assert.notEqual(failed.executionStatus, 'PASS');
});

test('nested canaries in request and collected payloads are absent from serialized errors', async () => {
  const canary = 'CANARY-nested-11';
  const rejected = await runCore(
    { requestId: 'canary-3', configuration: { values: { nested: { label: canary } } }, extensions: { 'example.ns': { z: canary } } },
    { collect: async () => ({ accessibility: null }) }
  );
  assert.equal(rejected.executionStatus, 'rejected');
  assert.ok(!JSON.stringify(rejected).includes(canary));
  assert.equal(rejected.operationError.context.stage, 'validation');
  assert.match(rejected.operationError.context.executionRef, /^ref:[0-9a-f]{16}$/);

  const failed = await runCore(validRequest({ requestId: 'canary-4' }), {
    async collect() {
      return { provenance: { nested: { token: canary } } };
    },
  });
  assert.equal(failed.executionStatus, 'failed');
  assert.ok(!JSON.stringify(failed.operationError).includes(canary));
  assert.equal(failed.operationError.context.stage, 'collect');
  assert.equal(failed.operationError.context.capabilityId, 'collectAccessibility');
});

test('Q3: null accessibility plus operational error is failed, not incomplete', async () => {
  const result = await runCore(
    validRequest({ requestId: 'null-with-error' }),
    createFakeAdapter({ accessibility: null, operationError: { name: 'collectFailed', message: 'falha' } })
  );
  assert.equal(result.executionStatus, 'failed');
  assert.equal(result.accessibility, null);
  assert.equal(result.operationError.name, 'collectFailed');
});


test('A11Y-12: accessibility result must be an object or null', async () => {
  for (const accessibility of ['invalid', 42, true, [], undefined]) {
    const result = await runCore(validRequest({ requestId: `invalid-a11y-${String(accessibility)}` }), {
      async collect() { return { accessibility }; },
    });
    assert.equal(result.executionStatus, 'failed');
    assert.equal(result.accessibility, null);
    assert.equal(result.operationError.name, 'invalidAccessibilityResult');
  }
  const explicitNull = await runCore(validRequest({ requestId: 'explicit-null-a11y' }), {
    async collect() { return { accessibility: null }; },
  });
  assert.equal(explicitNull.executionStatus, 'completed');
  assert.equal(explicitNull.accessibility, null);
});
