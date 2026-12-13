'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { toPerfRecord, serializePerfRecord, exportPerfRecord, getMinimizationManifest, assertRecordShape } = require('../core/record.cjs');
const { PublicationError, evaluatePublication, artifactDigestOf } = require('../core/publication-gate.cjs');
const { sanitizeForDestination } = require('../../../helpers/sanitize.cjs');
const { POLICY_VERSION } = require('../../../helpers/policy-vocabulary.cjs');
const { validRequest } = require('./support/valid-request.cjs');

function completedResult(overrides = {}) {
  return {
    requestId: 'record-request',
    experimental: true,
    executionStatus: 'completed',
    performance: { component: { measures: [{ name: 'renderLedger', startTime: 0, duration: 12.5 }] } },
    provenance: { capabilityId: 'fake' },
    operationError: null,
    ...overrides,
  };
}

test('record projects the request and pseudonymizes the requestId', () => {
  const record = toPerfRecord(validRequest({ requestId: 'record-request' }), completedResult());

  assert.equal(record.contractVersion, '1.0.0');
  assert.equal(record.schemaVersion, 'perf-result/1.0');
  assert.match(record.requestId, /^req_[0-9a-f]{20}$/);
  assert.deepEqual(record.execution, { runId: 'local-00000000-0000-4000-8000-000000000000', runAttempt: 1, workflowId: 'local' });
  assert.deepEqual(record.target, { kind: 'page', origin: 'https://example.test', route: '/dashboard' });
  assert.deepEqual(record.scenario, { id: 'fake' });
  assert.deepEqual(record.profile, { mode: 'public' });
  assert.equal(record.executionStatus, 'completed');
  assert.equal(record.cleanup, null);
  assert.deepEqual(record.artifacts, []);
  assert.deepEqual(record.warnings, []);
  assert.ok(!JSON.stringify(record).includes('record-request'));
});

test('record never carries thresholds or classification', () => {
  const record = toPerfRecord(validRequest(), completedResult());

  assert.equal(Object.prototype.hasOwnProperty.call(record, 'thresholds'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(record, 'classification'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(record, 'passed'), false);
});

test('minimization manifest is attached but non-enumerable', () => {
  const record = toPerfRecord(validRequest(), completedResult());
  const manifest = getMinimizationManifest(record);

  assert.ok(Array.isArray(manifest));
  assert.ok(manifest.some((entry) => entry.field === 'performance' && entry.action === 'sanitized'));
  assert.equal(Object.keys(record).includes('MINIMIZATION'), false);
});

test('assertRecordShape accepts a canonical record and rejects deviations', () => {
  const record = toPerfRecord(validRequest(), completedResult());
  assert.doesNotThrow(() => assertRecordShape(record));

  assert.throws(() => assertRecordShape({ ...record, extra: true }), (error) => error.code === 'record_shape_invalid');
  assert.throws(() => assertRecordShape({ ...record, executionStatus: 'PASS' }), (error) => error.code === 'record_status_invalid');
  assert.throws(() => assertRecordShape({ ...record, requestId: 'record-request' }), (error) => error.code === 'record_request_id_invalid');
  assert.throws(() => assertRecordShape({ ...record, schemaVersion: 'other/1.0' }), (error) => error.code === 'record_version_invalid');
});

test('serialization returns JSON of the canonical record', () => {
  const record = toPerfRecord(validRequest(), completedResult());
  const parsed = JSON.parse(serializePerfRecord(record));

  assert.equal(parsed.executionStatus, 'completed');
  assert.equal(parsed.schemaVersion, 'perf-result/1.0');
});

test('export is fail-closed without a valid sanitized artifact', () => {
  const record = toPerfRecord(validRequest(), completedResult());

  assert.throws(() => exportPerfRecord(record, {}), (error) => error instanceof PublicationError && error.code === 'publication_denied');
  assert.throws(() => exportPerfRecord(record, { sanitized: { value: record } }), (error) => error instanceof PublicationError && error.code === 'publication_denied');
});

test('export rejects a sanitized artifact that differs from the record', () => {
  const record = toPerfRecord(validRequest(), completedResult());

  assert.throws(
    () => exportPerfRecord(record, { sanitized: { blocked: false, value: { ...record, executionStatus: 'failed' } } }),
    (error) => error instanceof PublicationError && error.code === 'publication_denied'
  );
});

/* Record sintético cujo conteúdo sobrevive ao policyWalk do sanitizador
   compartilhado (origem http já termina em '/'), para exercitar o caminho
   positivo do gate: sanitização real + digest real + revisão independente. */
function canonicalRecord() {
  return {
    contractVersion: '1.0.0',
    schemaVersion: 'perf-result/1.0',
    requestId: 'req_0123456789abcdef0123',
    execution: { runId: '123', runAttempt: 1, workflowId: 'local' },
    target: { kind: 'page', origin: 'https://example.test/', route: '/dashboard' },
    scenario: { id: 'fake' },
    viewport: { width: 390, height: 844 },
    profile: { mode: 'public' },
    executionStatus: 'completed',
    performance: { component: { measures: [{ name: 'renderLedger', startTime: 0, duration: 12.5 }] } },
    provenance: { capabilityId: 'fake' },
    operationError: null,
    cleanup: null,
    artifacts: [],
    warnings: [],
  };
}

function authorizationFor(record, now) {
  return {
    artifactDigest: `sha256:${artifactDigestOf(record)}`,
    expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
    reviewer: { id: 'reviewer-1', role: 'reviewer', opinion: 'approved', reviewedAt: new Date(now - 60 * 60 * 1000).toISOString() },
    owner: { id: 'owner-1', role: 'owner', decision: 'approved', decidedAt: new Date(now - 30 * 60 * 1000).toISOString() },
  };
}

test('export approves a sanitized record with independent review and authorization', () => {
  const record = canonicalRecord();
  const now = Date.parse('2026-12-12T12:00:00Z');
  const sanitized = sanitizeForDestination(record, {
    capability: 'collectAccessibility',
    purpose: 'record',
    destination: 'local-private',
    classification: 'C1',
    policyVersion: POLICY_VERSION,
  });

  assert.equal(sanitized.blocked, false);
  assert.deepEqual(sanitized.value, record);

  const output = exportPerfRecord(record, {
    sanitized,
    authorization: authorizationFor(record, now),
    destination: 'local-private',
    now,
  });

  assert.equal(JSON.parse(output).executionStatus, 'completed');
});

test('gate denies a destination outside the perf allowlist', () => {
  const record = canonicalRecord();
  const now = Date.parse('2026-12-12T12:00:00Z');
  const sanitized = sanitizeForDestination(record, {
    capability: 'collectAccessibility',
    purpose: 'record',
    destination: 'local-private',
    classification: 'C1',
    policyVersion: POLICY_VERSION,
  });

  const decision = evaluatePublication({
    artifact: record,
    sanitized,
    authorization: authorizationFor(record, now),
    destination: 'public',
    now,
  });

  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'destination_not_allowed');
});
