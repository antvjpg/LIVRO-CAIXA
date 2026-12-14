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
    execution: { runId: 'local-run-1', runAttempt: 1, workflowId: 'local' },
    target: { kind: 'page', origin: 'https://example.test/', route: '/dashboard' },
    scenario: { id: 'fake' },
    viewport: { width: 390, height: 844 },
    profile: { mode: 'public' },
    executionStatus: 'completed',
    performance: { component: { measures: [{ name: 'renderLedger', startTime: 0, duration: 12.5 }] } },
    provenance: { capabilityId: 'fake' },
    operationError: null,
    cleanupError: null,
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

/* ------------------------------------------------------------------ */
/* C05/C10: contrato semântico dos objetos aninhados do record PERF     */
/* ------------------------------------------------------------------ */

test('nested record structures are validated semantically', () => {
  const record = toPerfRecord(validRequest(), completedResult());
  assert.doesNotThrow(() => assertRecordShape(record));

  const rejected = {
    ...record,
    executionStatus: 'rejected',
    execution: null, target: null, scenario: null, viewport: null, profile: null,
  };
  assert.doesNotThrow(() => assertRecordShape(rejected));

  const cases = [
    ['execution unknown field', (r) => { r.execution.extra = 1; }],
    ['execution.runAttempt string', (r) => { r.execution.runAttempt = '1'; }],
    ['execution.runAttempt zero', (r) => { r.execution.runAttempt = 0; }],
    ['execution.runAttempt unsafe', (r) => { r.execution.runAttempt = Number.MAX_SAFE_INTEGER + 2; }],
    ['target unknown field', (r) => { r.target.extra = 1; }],
    ['target origin with path', (r) => { r.target.origin = 'https://example.test/path'; }],
    ['target route without slash', (r) => { r.target.route = 'dashboard'; }],
    ['target reference not opaque', (r) => { r.target.reference = 'raw'; }],
    ['viewport negative width', (r) => { r.viewport.width = -1; }],
    ['viewport unknown orientation', (r) => { r.viewport.orientation = 'diagonal'; }],
    ['scenario unknown field', (r) => { r.scenario.extra = 1; }],
    ['profile carries sessionRef', (r) => { r.profile.sessionRef = 'x'; }],
    ['performance primitive', (r) => { r.performance = 'texto'; }],
    ['performance Date', (r) => { r.performance = new Date(0); }],
    ['provenance primitive', (r) => { r.provenance = 42; }],
    ['operationError unknown key', (r) => { r.operationError = { name: 'X', extra: true }; }],
    ['operationError non-finite originalCause', (r) => { r.operationError = { name: 'X', originalCause: Infinity }; }],
    ['operationError omitted empty entry', (r) => { r.operationError = { name: 'X', omitted: [''] }; }],
    ['warnings with objects', (r) => { r.warnings = [{ a: 1 }]; }],
    ['cleanup owned', (r) => { r.cleanup = { files: [] }; }],
    ['artifacts not empty', (r) => { r.artifacts = [{ id: 'a' }]; }],
    ['target missing', (r) => { delete r.target; }],
  ];
  for (const [label, mutate] of cases) {
    const altered = JSON.parse(JSON.stringify(record));
    mutate(altered);
    assert.throws(() => assertRecordShape(altered), (error) => error.code === 'record_shape_invalid', label);
  }
});

test('structural fields may be null only for a rejected request', () => {
  const record = toPerfRecord(validRequest(), completedResult());
  for (const field of ['execution', 'target', 'scenario', 'viewport', 'profile']) {
    assert.throws(
      () => assertRecordShape({ ...record, [field]: null }),
      (error) => error.code === 'record_shape_invalid',
      field
    );
  }
});

test('operationError keeps its diagnostic allowlist and sanitized originalCause', () => {
  const operationError = {
    name: 'collectFailed',
    code: 'collect_failed',
    message: 'msg',
    requestId: 'req_0123456789abcdef0123',
    context: { stage: 'collect' },
    originalCause: { name: 'Error', message: 'root' },
    secondary: ['secondary'],
    stack: 'Error: x\n at y',
    omitted: ['extra'],
    arbitrary: { nested: true },
  };
  const record = toPerfRecord(validRequest(), completedResult({ operationError }));

  assert.deepEqual(
    Object.keys(record.operationError).sort(),
    ['code', 'context', 'message', 'name', 'omitted', 'originalCause', 'requestId', 'secondary', 'stack']
  );
  assert.equal(record.operationError.arbitrary, undefined);
  assert.deepEqual(record.operationError.originalCause, { name: 'Error', message: 'root' });
  assert.doesNotThrow(() => assertRecordShape(record));
});

test('P06 known producer fields are typed while the payload envelope stays open', () => {
  const record = toPerfRecord(validRequest(), completedResult({
    performance: { meta: { capabilityId: 'cdp', reducedMotionActive: true, thresholds: { maxComponentMs: { limit: 50, observed: 12, available: true, exceeded: false } } } },
    provenance: { capabilityId: 'cdp', adapter: 'cdp-perf-adapter', protocol: 'Chrome DevTools Protocol', userAgent: null },
  }));
  assert.doesNotThrow(() => assertRecordShape(record));

  /* Chaves próprias de adapters fake continuam aceitas (envelope aberto). */
  const fake = toPerfRecord(validRequest(), completedResult({ provenance: { source: 'fake', collectedAt: '2026-12-12T00:00:00Z' } }));
  assert.doesNotThrow(() => assertRecordShape(fake));

  const cases = [
    ['provenance capabilityId number', (r) => { r.provenance.capabilityId = 42; }],
    ['provenance userAgent object', (r) => { r.provenance.userAgent = { ua: 'x' }; }],
    ['performance meta not object', (r) => { r.performance.meta = 'meta'; }],
    ['performance reducedMotionActive string', (r) => { r.performance.meta.reducedMotionActive = 'yes'; }],
    ['threshold observed not finite', (r) => { r.performance.meta.thresholds.maxComponentMs.observed = Infinity; }],
    ['threshold available not boolean', (r) => { r.performance.meta.thresholds.maxComponentMs.available = 'true'; }],
  ];
  for (const [label, mutate] of cases) {
    const altered = JSON.parse(JSON.stringify(record));
    mutate(altered);
    assert.throws(() => assertRecordShape(altered), (error) => error.code === 'record_shape_invalid', label);
  }
});

test('P06 targetsResolved, truncated and thresholds follow the producer contract', () => {
  const record = toPerfRecord(validRequest(), completedResult({
    performance: {
      meta: {
        capabilityId: 'cdp',
        targetsResolved: ['dash', 'caixa'],
        truncated: { frames: 3, events: 0 },
        thresholds: {
          maxComponentMs: { limit: 50, observed: 12, available: true, exceeded: false },
          minFps: { limit: 50, observed: 41.94, available: true, exceeded: true },
        },
      },
    },
  }));
  assert.doesNotThrow(() => assertRecordShape(record));

  /* Sem alvos pedidos o produtor grava null; sem descarte não grava truncated. */
  const empty = toPerfRecord(validRequest(), completedResult({ performance: { meta: { targetsResolved: null } } }));
  assert.doesNotThrow(() => assertRecordShape(empty));

  /* Métrica indisponível: four keys with observed/exceeded null is the producer shape. */
  const unavailable = toPerfRecord(validRequest(), completedResult({
    performance: { meta: { thresholds: { maxFrameMs: { limit: 20, observed: null, available: false, exceeded: null } } } },
  }));
  assert.doesNotThrow(() => assertRecordShape(unavailable));

  const cases = [
    ['targetsResolved string', (r) => { r.performance.meta.targetsResolved = 'dash'; }],
    ['targetsResolved tab not string', (r) => { r.performance.meta.targetsResolved = [1]; }],
    ['truncated not counters', (r) => { r.performance.meta.truncated = 'frames'; }],
    ['truncated negative counter', (r) => { r.performance.meta.truncated = { frames: -1 }; }],
    ['truncated fractional counter', (r) => { r.performance.meta.truncated = { frames: 1.5 }; }],
    ['collectedAt not instant', (r) => { r.performance.meta.collectedAt = 'ontem'; }],
    ['threshold unknown key', (r) => { r.performance.meta.thresholds.maxPixel = { limit: 1, observed: 1, available: true, exceeded: false }; }],
    ['threshold unknown field', (r) => { r.performance.meta.thresholds.maxComponentMs.verdict = true; }],
    ['threshold missing available', (r) => { delete r.performance.meta.thresholds.maxComponentMs.available; }],
    ['threshold limit null', (r) => { r.performance.meta.thresholds.maxComponentMs.limit = null; }],
    ['threshold available with null observed', (r) => { r.performance.meta.thresholds.maxComponentMs.observed = null; }],
    ['threshold unavailable with observed', (r) => { r.performance.meta.thresholds.minFps.available = false; }],
    ['threshold verdict contradicts observed', (r) => { r.performance.meta.thresholds.maxComponentMs.exceeded = true; }],
    ['threshold minFps verdict inverts the floor', (r) => { r.performance.meta.thresholds.minFps.exceeded = false; }],
  ];
  for (const [label, mutate] of cases) {
    const altered = JSON.parse(JSON.stringify(record));
    mutate(altered);
    assert.throws(() => assertRecordShape(altered), (error) => error.code === 'record_shape_invalid', label);
  }
});

test('PERF cleanupError and cleanupWarning are preserved separately', () => {
  const record = toPerfRecord(validRequest({ requestId: 'perf-cleanup-1' }), completedResult({
    cleanupError: { name: 'CleanupError', code: 'close_failed', message: 'close failed for perf-cleanup-1' },
    cleanupWarning: 'CLEANUP_WARNING',
  }));
  assert.equal(record.cleanupError.name, 'CleanupError');
  assert.deepEqual(record.warnings, ['CLEANUP_WARNING']);
  assert.ok(!JSON.stringify(record).includes('perf-cleanup-1'));
  assert.doesNotThrow(() => assertRecordShape(record));
  assert.throws(() => assertRecordShape({ ...record, cleanupError: { name: 'X', extra: true } }), (e) => e.code === 'record_shape_invalid');
});

test('PERF producer-validator alignment: 512-char strings and 50 keys are accepted, 513/51 rejected', () => {
  const long = toPerfRecord(validRequest({ requestId: 'perf-long-1' }), completedResult({
    provenance: { source: 'word '.repeat(150) },
    performance: { fields: Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`f${i}`, i])) },
  }));
  assert.doesNotThrow(() => assertRecordShape(long));
  assert.throws(() => assertRecordShape({ ...long, provenance: { source: 'x'.repeat(513) } }), (e) => e.code === 'record_shape_invalid');
  assert.throws(() => assertRecordShape({ ...long, performance: { fields: Object.fromEntries(Array.from({ length: 51 }, (_, i) => [`f${i}`, i])) } }), (e) => e.code === 'record_shape_invalid');
});


test('PERF errors redact raw requestId from message, cause and stack', () => {
  const { normalizeOperationError } = require('../core/errors.cjs');
  const raw = 'a11y-runtime-1765600000000';
  const out = normalizeOperationError({
    name: 'Op', message: `falhou ${raw}`,
    stack: `Error: ${raw}\n at x (a.js:1:1)`,
    originalCause: { message: raw },
  }, 'n', 'm', raw);
  assert.ok(!JSON.stringify(out).includes(raw));
  assert.match(out.message, /req_[0-9a-f]{20}/);
  assert.match(out.stack, /req_[0-9a-f]{20}/);
  assert.match(out.originalCause.message, /req_[0-9a-f]{20}/);
});
