'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runCore } = require('../core/core.cjs');
const { createFakeAdapter } = require('../adapters/fake-adapter.cjs');
const { validRequest } = require('./support/valid-request.cjs');
const { toA11yRecord, serializeA11yRecord, exportA11yRecord, getMinimizationManifest } = require('../core/record.cjs');
const { evaluatePublication, isPublicationApproved } = require('../core/publication-gate.cjs');
const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');

async function buildRecord(requestOverrides, outcome) {
  const request = validRequest(requestOverrides);
  const result = await runCore(request, createFakeAdapter(outcome));
  return { request, result, record: toA11yRecord(request, result) };
}

test('C03 minimization manifest is in-memory, non-enumerable and value-free', async () => {
  const { record } = await buildRecord({ requestId: 'rec-c03' }, { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } });
  const manifest = getMinimizationManifest(record);
  assert.ok(Array.isArray(manifest) && manifest.length > 0);
  assert.equal(Object.keys(record).includes('minimization'), false);
  assert.equal(JSON.stringify(record).includes('origin-and-path-only'), false);
  assert.equal(serializeA11yRecord(record).includes('origin-and-path-only'), false);
  assert.ok(manifest.some((entry) => entry.field === 'scenario.description' && entry.action === 'omitted'));
  for (const entry of manifest) assert.deepEqual(Object.keys(entry).sort(), ['action', 'field', 'reason']);
  assert.equal(getMinimizationManifest({}), null);
});

test('record carries both versions and the correlation fields', async () => {
  const { result, record } = await buildRecord({ requestId: 'rec-1' }, { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } });

  assert.equal(record.contractVersion, '1.0.0');
  assert.equal(record.schemaVersion, 'a11y-result/1.0');
  assert.equal(record.requestId, result.requestId);
  assert.match(record.requestId, /^req_[0-9a-f]{20}$/);
  assert.notEqual(record.requestId, 'rec-1');
  assert.deepEqual(record.execution, { runId: 'local-00000000-0000-4000-8000-000000000000', runAttempt: 1, workflowId: 'local' });
  assert.equal(record.target.kind, 'page');
  assert.equal(record.scenario.id, 'fake');
  assert.deepEqual(record.profile, { mode: 'public' });
  assert.equal(record.executionStatus, 'completed');
  assert.deepEqual(record.accessibility, { state: 'unknown' });
});

test('record preserves non-PASS accessibility states verbatim', async () => {
  for (const accessibility of [
    { state: 'not-applicable', reason: 'no target' },
    { state: 'notApplicable' },
    { state: 'inapplicable' },
    { state: 'violations', violations: [{ id: 'x' }] },
  ]) {
    const { record } = await buildRecord({ requestId: 'rec-states' }, { accessibility });
    assert.deepEqual(record.accessibility, accessibility);
    assert.notEqual(record.executionStatus, 'PASS');
  }
});

test('record keeps error dimensions separate and cleanup not owned', async () => {
  const { record } = await buildRecord({ requestId: 'rec-error' }, {
    provenance: { source: 'fake' },
    operationError: { name: 'Op', message: 'm', originalCause: { raw: true } },
  });

  assert.equal(record.operationError.name, 'Op');
  assert.deepEqual(record.operationError.originalCause, { raw: true });
  assert.equal(record.cleanupError, null);
  assert.equal(record.cleanup, null);
  assert.deepEqual(record.artifacts, []);
  assert.deepEqual(record.warnings, []);
  assert.notEqual(record.executionStatus, 'PASS');
});

test('record preserves cleanup warning as warning, never as PASS', () => {
  const request = validRequest({ requestId: 'rec-cleanup' });
  const record = toA11yRecord(request, {
    requestId: 'rec-cleanup',
    executionStatus: 'incomplete',
    accessibility: null,
    provenance: null,
    operationError: null,
    cleanupError: null,
    cleanupWarning: 'CLEANUP_WARNING',
  });
  assert.deepEqual(record.warnings, ['CLEANUP_WARNING']);
  assert.notEqual(record.executionStatus, 'PASS');
});

test('record for a rejected request keeps the rejection without calling the capability', async () => {
  const request = validRequest({ contractVersion: '9.9.9' });
  let called = false;
  const result = await runCore(request, { async collect() { called = true; return { accessibility: null }; } });
  const record = toA11yRecord(request, result);

  assert.equal(called, false);
  assert.equal(record.executionStatus, 'rejected');
  assert.equal(record.operationError.name, 'invalidRequest');
  assert.equal(record.accessibility, null);
});

test('record does not leak configuration, extensions, theme or session reference', async () => {
  const { record } = await buildRecord(
    {
      requestId: 'rec-privacy',
      configuration: { values: { secret: 'config-secret' }, source: 'runner' },
      theme: { mode: 'dark' },
      extensions: {},
      profile: { mode: 'authenticated', optIn: true, sessionRef: 'session-secret', sessionOwner: 'qa', source: 'provider', invalidSession: 'fail' },
    },
    { accessibility: null }
  );
  const serialized = serializeA11yRecord(record);

  assert.equal(serialized.includes('config-secret'), false);
  assert.equal(serialized.includes('session-secret'), false);
  assert.equal(serialized.includes('theme'), false);
  assert.equal(serialized.includes('extensions'), false);
});

test('record is deterministic and does not mutate its inputs', async () => {
  const request = validRequest({ requestId: 'rec-det' });
  const result = await runCore(request, createFakeAdapter({ accessibility: { state: 'unknown' } }));
  const requestBefore = JSON.parse(JSON.stringify(request));
  const resultBefore = JSON.parse(JSON.stringify(result));

  const first = serializeA11yRecord(toA11yRecord(request, result));
  const second = serializeA11yRecord(toA11yRecord(request, result));

  assert.equal(first, second);
  assert.deepEqual(JSON.parse(JSON.stringify(request)), requestBefore);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), resultBefore);
});

test('record never contains a PASS execution status', async () => {
  const { record } = await buildRecord({ requestId: 'rec-no-pass' }, { accessibility: null });
  assert.notEqual(record.executionStatus, 'PASS');
  assert.equal(serializeA11yRecord(record).includes('"PASS"'), false);
});

test('record sanitizes sensitive values at the boundary', () => {
  const canary = 'CANARY-record-9f2a';
  const request = validRequest({ requestId: 'rec-canary' });
  const record = toA11yRecord(request, {
    requestId: 'rec-canary',
    executionStatus: 'incomplete',
    accessibility: { state: 'unknown', meta: { sessionToken: canary, note: 'ok' } },
    provenance: { source: 'fake', authorization: canary },
    operationError: {
      name: 'X',
      message: 'm',
      context: { password: canary },
      originalCause: { apiKey: canary },
      secondary: [{ cookie: canary }],
    },
  });
  const text = serializeA11yRecord(record);
  assert.ok(!text.includes(canary));
  assert.equal(record.accessibility.meta.sessionToken, '[REDACTED]');
  assert.equal(record.provenance.authorization, '[REDACTED]');
  assert.equal(record.operationError.context.password, '[REDACTED]');
  assert.equal(record.operationError.originalCause.apiKey, '[REDACTED]');
  assert.equal(record.operationError.secondary[0].cookie, '[REDACTED]');
});

test('target projection drops the full URL and hides the reference', () => {
  const request = validRequest({
    requestId: 'rec-target',
    target: {
      kind: 'page',
      origin: 'https://example.test',
      url: 'https://example.test/dashboard?token=CANARY-target&x=1#frag',
      reference: 'private-reference-value',
    },
  });
  const record = toA11yRecord(request, {
    requestId: 'rec-target',
    executionStatus: 'completed',
    accessibility: null,
    provenance: null,
    operationError: null,
  });
  const text = JSON.stringify(record);
  assert.equal(record.target.url, undefined);
  assert.equal(record.target.route, '/dashboard');
  assert.ok(!text.includes('CANARY-target'));
  assert.ok(!text.includes('private-reference-value'));
  assert.match(record.target.reference, /^ref:[0-9a-f]{16}$/);
});

test('publication blocks a C3 record even with valid authorization', async () => {
  const { record } = await buildRecord({ requestId: 'rec-export' }, { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } });
  const policyVersion = 'b6/1';
  const destination = 'local-private';
  const sanitized = sanitizeForDestination(record, { capability: 'collectAccessibility', purpose: 'record', destination, classification: 'C3', policyVersion });
  assert.equal(sanitized.blocked, true);
  assert.equal(sanitized.reason, 'capability_classification_exceeded');
  const authorization = {
    policyVersion,
    destination,
    reviewer: { id: 'reviewer-1', role: 'reviewer', opinion: 'approved', reviewedAt: '2026-12-08T12:00:00Z' },
    owner: { id: 'owner-1', role: 'owner', decision: 'approved', decidedAt: '2026-12-08T12:10:00Z' },
  };
  const gate = {
    sanitized,
    classification: 'C3',
    destination,
    authorization,
    policyVersion,
    purpose: 'record',
    capability: 'collectAccessibility',
    contractVersion: record.contractVersion,
    schemaVersion: record.schemaVersion,
  };
  const decision = evaluatePublication({ ...gate, artifact: record });
  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'not_sanitized');
  assert.equal(isPublicationApproved(decision), false);
  assert.throws(() => exportA11yRecord(record, gate), /publication denied: capability_classification_exceeded/);
});
