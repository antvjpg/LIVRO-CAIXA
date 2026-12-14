'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runCore } = require('../core/core.cjs');
const { createFakeAdapter } = require('../adapters/fake-adapter.cjs');
const { validRequest } = require('./support/valid-request.cjs');
const { toA11yRecord, serializeA11yRecord, exportA11yRecord, getMinimizationManifest, assertRecordShape } = require('../core/record.cjs');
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
  assert.equal(record.operationError.originalCause, undefined);
  assert.equal(getMinimizationManifest(record).some((entry) => entry.field === 'operationError.originalCause' && entry.action === 'omitted'), true);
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
  assert.equal(record.operationError.originalCause, undefined);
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

/* ------------------------------------------------------------------ */
/* C05/C10: contrato semântico dos objetos aninhados                    */
/* ------------------------------------------------------------------ */

test('C05 nested record structures are validated semantically', async () => {
  const { request, result } = await buildRecord({ requestId: 'rec-nested-ok' }, { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } });
  const record = toA11yRecord(request, result);

  assert.doesNotThrow(() => assertRecordShape(record));
  assert.doesNotThrow(() => assertRecordShape(toA11yRecord(request, { requestId: 'r', executionStatus: 'rejected', accessibility: null, provenance: null, operationError: null })));

  const cases = [
    ['execution unknown field', (r) => { r.execution.extra = 1; }, 'record_shape_invalid'],
    ['execution.runAttempt not integer', (r) => { r.execution.runAttempt = '1'; }, 'record_shape_invalid'],
    ['execution.runAttempt zero', (r) => { r.execution.runAttempt = 0; }, 'record_shape_invalid'],
    ['target unknown field', (r) => { r.target.extra = 1; }, 'record_shape_invalid'],
    ['target.reference not opaque', (r) => { r.target.reference = 'raw-reference'; }, 'record_shape_invalid'],
    ['viewport negative width', (r) => { r.viewport = { width: -1, height: 0 }; }, 'record_shape_invalid'],
    ['viewport unknown field', (r) => { r.viewport.extra = 1; }, 'record_shape_invalid'],
    ['viewport unknown orientation', (r) => { r.viewport.orientation = 'diagonal'; }, 'record_shape_invalid'],
    ['accessibility primitive', (r) => { r.accessibility = 'texto qualquer'; }, 'record_shape_invalid'],
    ['provenance primitive', (r) => { r.provenance = 42; }, 'record_shape_invalid'],
    ['operationError arbitrary field', (r) => { r.operationError = { name: 'X', arbitrary: { nested: true } }; }, 'record_shape_invalid'],
    ['operationError raw originalCause', (r) => { r.operationError = { name: 'X', originalCause: { raw: true } }; }, 'record_shape_invalid'],
    ['cleanupError arbitrary object', (r) => { r.cleanupError = { anything: [1] }; }, 'record_shape_invalid'],
    ['warnings with objects', (r) => { r.warnings = [{ a: 1 }]; }, 'record_shape_invalid'],
    ['scenario unknown field', (r) => { r.scenario.extra = 1; }, 'record_shape_invalid'],
    ['profile carries sessionRef', (r) => { r.profile.sessionRef = 'x'; }, 'record_shape_invalid'],
    ['target missing', (r) => { r.target = undefined; }, 'record_shape_invalid'],
  ];
  for (const [label, mutate, code] of cases) {
    const altered = JSON.parse(JSON.stringify(record));
    mutate(altered);
    assert.throws(() => assertRecordShape(altered), (error) => error.code === code, label);
  }
});

test('C05 structural fields may be null only for a rejected request', async () => {
  const request = validRequest({ requestId: 'rec-rejected-null' });
  const result = await runCore(request, { async collect() { return { accessibility: null }; } });
  const record = toA11yRecord(request, { ...result, executionStatus: 'rejected' });

  for (const field of ['execution', 'target', 'scenario', 'viewport', 'profile']) {
    const rejectedRecord = { ...record, [field]: null };
    assert.doesNotThrow(() => assertRecordShape(rejectedRecord), field);
    const completedRecord = { ...record, executionStatus: 'completed', [field]: null };
    assert.throws(() => assertRecordShape(completedRecord), (error) => error.code === 'record_shape_invalid', field);
  }
});

test('C05 payload envelopes reject non-finite numbers and oversized content', async () => {
  const { request, result } = await buildRecord({ requestId: 'rec-envelope' }, { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } });
  const record = toA11yRecord(request, result);

  const nonFinite = { ...record, accessibility: { state: 'unknown', score: Infinity } };
  assert.throws(() => assertRecordShape(nonFinite), (error) => error.code === 'record_shape_invalid');

  const tooLong = { ...record, provenance: { source: 'x'.repeat(513) } };
  assert.throws(() => assertRecordShape(tooLong), (error) => error.code === 'record_shape_invalid');

  const tooDeep = { ...record, accessibility: { a: { b: { c: { d: { e: { f: { g: 1 } } } } } } } };
  assert.throws(() => assertRecordShape(tooDeep), (error) => error.code === 'record_shape_invalid');

  const arrayInsteadOfObject = { ...record, provenance: ['x'] };
  assert.throws(() => assertRecordShape(arrayInsteadOfObject), (error) => error.code === 'record_shape_invalid');

  const cleanupOwned = { ...record, cleanup: { files: [] } };
  assert.throws(() => assertRecordShape(cleanupOwned), (error) => error.code === 'record_shape_invalid');
});

test('C05 operationError keeps the diagnostic contract without raw cause', async () => {
  const { request, result } = await buildRecord({ requestId: 'rec-op-contract' }, {
    accessibility: null,
    operationError: {
      name: 'collectFailed', code: 'collect_failed', message: 'msg', originalCause: { raw: 'root' },
      context: { stage: 'collect' }, secondary: ['secondary'], stack: 'Error: x\n at y',
    },
  });
  const record = toA11yRecord(request, result);

  assert.deepEqual(Object.keys(record.operationError).sort(), ['code', 'context', 'kind', 'message', 'name', 'omitted', 'operation', 'requestId', 'secondary', 'stack']);
  assert.equal(record.operationError.originalCause, undefined);
  assert.doesNotThrow(() => assertRecordShape(record));

  const withUnknown = { ...record, operationError: { ...record.operationError, extra: true } };
  assert.throws(() => assertRecordShape(withUnknown), (error) => error.code === 'record_shape_invalid');
});

/* ------------------------------------------------------------------ */
/* C05/C10: correções residuais da revisão independente                 */
/* ------------------------------------------------------------------ */

test('C05 residual review: numbers must be safe integers', async () => {
  const { request, result } = await buildRecord({ requestId: 'rec-safe-int' }, { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } });
  const record = toA11yRecord(request, result);

  const unsafeAttempt = { ...record, execution: { ...record.execution, runAttempt: Number.MAX_SAFE_INTEGER + 2 } };
  assert.throws(() => assertRecordShape(unsafeAttempt), (error) => error.code === 'record_shape_invalid');
  const unsafeWidth = { ...record, viewport: { ...record.viewport, width: Number.MAX_SAFE_INTEGER + 2 } };
  assert.throws(() => assertRecordShape(unsafeWidth), (error) => error.code === 'record_shape_invalid');
  assert.doesNotThrow(() => assertRecordShape({ ...record, execution: { ...record.execution, runAttempt: Number.MAX_SAFE_INTEGER } }));
});

test('C05 residual review: omitted entries are bounded non-empty strings', async () => {
  const { request, result } = await buildRecord({ requestId: 'rec-omitted' }, { accessibility: null, operationError: { name: 'X', omitted: ['extra'] } });
  const record = toA11yRecord(request, result);
  assert.doesNotThrow(() => assertRecordShape(record));

  const emptyEntry = { ...record, operationError: { ...record.operationError, omitted: [''] } };
  assert.throws(() => assertRecordShape(emptyEntry), (error) => error.code === 'record_shape_invalid');
  const longEntry = { ...record, operationError: { ...record.operationError, omitted: ['x'.repeat(65)] } };
  assert.throws(() => assertRecordShape(longEntry), (error) => error.code === 'record_shape_invalid');
});

test('C05 residual review: target.scope must be a plain object', async () => {
  const { request, result } = await buildRecord({ requestId: 'rec-scope' }, { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } });
  const record = toA11yRecord(request, result);

  assert.doesNotThrow(() => assertRecordShape({ ...record, target: { ...record.target, scope: { scopeSelector: '#main' } } }));
  assert.throws(() => assertRecordShape({ ...record, target: { ...record.target, scope: new Date(0) } }), (error) => error.code === 'record_shape_invalid');
  assert.throws(() => assertRecordShape({ ...record, target: { ...record.target, scope: 'selector' } }), (error) => error.code === 'record_shape_invalid');
});

test('C05 residual review: target origin and route are semantic', async () => {
  const { request, result } = await buildRecord({ requestId: 'rec-origin' }, { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } });
  const record = toA11yRecord(request, result);
  assert.equal(record.target.origin, 'https://example.test');

  const cases = [
    { origin: 'https://example.test/path' },
    { origin: 'https://user:pass@example.test' },
    { origin: 'https://example.test?q=1' },
    { origin: 'ftp://example.test' },
    { origin: 'not a url' },
    { route: 'dashboard' },
    { route: '/dashboard?token=x' },
    { route: '/dashboard#frag' },
  ];
  for (const override of cases) {
    const altered = { ...record, target: { ...record.target, ...override } };
    assert.throws(() => assertRecordShape(altered), (error) => error.code === 'record_shape_invalid', JSON.stringify(override));
  }
  assert.doesNotThrow(() => assertRecordShape({ ...record, target: { ...record.target, origin: null, route: null } }));
});

test('C05 residual record: no String coercion for references and requestIds', async () => {
  const { request, result } = await buildRecord({ requestId: 'rec-coercion' }, { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } });
  const record = toA11yRecord(request, result);
  const validRef = record.target.reference;

  assert.throws(() => assertRecordShape({ ...record, target: { ...record.target, reference: { toString: () => validRef } } }), (error) => error.code === 'record_shape_invalid');
  assert.throws(() => assertRecordShape({ ...record, requestId: { toString: () => record.requestId } }), (error) => error.code === 'record_request_id_invalid');
  assert.throws(() => assertRecordShape({ ...record, operationError: { name: 'X', requestId: { toString: () => record.requestId } } }), (error) => error.code === 'record_shape_invalid');
});

test('C05 residual record: payloads accept only plain objects', async () => {
  const { request, result } = await buildRecord({ requestId: 'rec-plain' }, { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } });
  const record = toA11yRecord(request, result);

  for (const payload of [new Date(0), new Map([['a', 1]]), new Set(['a'])]) {
    assert.throws(() => assertRecordShape({ ...record, accessibility: payload }), (error) => error.code === 'record_shape_invalid');
  }
  assert.doesNotThrow(() => assertRecordShape({ ...record, accessibility: Object.create(null) }));
});

test('C05/C10 producer-validator alignment: policy-sanitized origin and bucket limits are accepted', async () => {
  const { request, result } = await buildRecord({ requestId: 'rec-aligned-1' }, {
    accessibility: { state: 'unknown', note: 'word '.repeat(150), fields: Object.fromEntries(Array.from({ length: 35 }, (_, i) => [`f${i}`, i])) },
    provenance: { source: 'fake' },
  });
  const record = toA11yRecord(request, result);
  assert.doesNotThrow(() => assertRecordShape(record));
  const withSlashOrigin = { ...record, target: { ...record.target, origin: 'https://example.test/' } };
  assert.doesNotThrow(() => assertRecordShape(withSlashOrigin));
  assert.equal(record.accessibility.note.length, 512);
  assert.equal(Object.keys(record.accessibility.fields).length, 35);
});
