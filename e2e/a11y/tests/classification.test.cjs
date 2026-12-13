'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CLASSES,
  DESTINATIONS,
  PURPOSES,
  ClassificationError,
  classifyField,
  classifyValue,
  destinationDecision,
  evaluateDestination,
  evaluatePurposeDestination,
  capabilityPolicyDecision,
  matrix,
} = require('../core/classification.cjs');
const { sanitizeValue } = require('../../helpers/sanitize.cjs');

const context = { capability: 'collectAccessibility', purpose: 'record', destination: 'local-private' };

test('matrix carries field, class, capability, purpose, destination and treatment', () => {
  const rows = matrix(context);
  assert.ok(rows.length > 10);
  for (const row of rows) {
    assert.equal(typeof row.field, 'string');
    assert.equal(row.capability, 'collectAccessibility');
    assert.equal(row.purpose, 'record');
    assert.equal(row.destination, 'local-private');
    assert.equal(typeof row.treatment, 'string');
    assert.ok(row.classification === null || /^C[0-5]$/.test(row.classification));
  }
  assert.ok(rows.some((row) => row.ruleId === 'secret.key' && row.classification === 'C4'));
  assert.ok(rows.some((row) => row.ruleId === 'correlation.execution-environment' && row.classification === 'C2'));
});

test('every concrete matrix path resolves to its declared rule without shadowing', () => {
  const rows = matrix(context);
  assert.equal(new Set(rows.map((row) => row.ruleId)).size, rows.length);
  for (const row of rows) {
    assert.ok(row.treatment, row.ruleId);
    assert.ok(row.classification === null || CLASSES.includes(row.classification), row.ruleId);
    assert.match(row.field, /^\$\./, row.ruleId);
    if (row.ruleId.startsWith('correlation.') || row.field.includes('<')) continue;
    const resolved = classifyField(row.field, context);
    assert.equal(resolved.ruleId, row.ruleId, row.field);
    assert.equal(resolved.classification, row.classification, row.field);
  }
});

test('known fields are classified and unknown fields default to C5', () => {
  assert.equal(classifyField('$.password', context).classification, 'C4');
  assert.equal(classifyField('$.target.origin', context).classification, 'C2');
  assert.equal(classifyField('$.target.route', context).classification, 'C3');
  assert.equal(classifyField('$.target.reference', context).classification, 'C3');
  assert.equal(classifyField('$.requestId', context).classification, 'C1');
  assert.equal(classifyField('$.target.scope.scopeSelector', context).classification, 'C5');
  assert.equal(classifyField('$.extensions.foo', context).classification, 'C5');
  assert.equal(classifyField('$.campoNovo', context).classification, 'C5');
  assert.equal(classifyField('$.campoNovo', context).treatment, 'quarantine');
});

test('invalid capability context is refused instead of guessed', () => {
  assert.throws(() => classifyField('$.requestId', { capability: '' }), (error) => error instanceof ClassificationError && error.code === 'invalid_capability');
  assert.throws(() => classifyField('$.requestId', { capability: '*' }), (error) => error.code === 'invalid_capability');
  assert.throws(() => classifyField('$.requestId', { purpose: 'record', destination: 'local-private' }), (error) => error.code === 'invalid_capability');
  assert.throws(() => classifyField('$.requestId', { purpose: 'unknown' }), (error) => error.code === 'invalid_purpose');
  assert.throws(() => classifyField('$.requestId', { destination: 'unknown' }), (error) => error.code === 'invalid_destination');
});

test('value classification aggregates containers and keeps unknown structures in quarantine', () => {
  assert.equal(classifyValue({ password: 'simple-secret' }, context).classification, 'C4');
  assert.equal(classifyValue({ password: '[REDACTED]' }, context).classification, 'C1');
  assert.equal(classifyValue({ accessibility: { state: 'unknown' } }, context).classification, 'C1');
  assert.equal(classifyValue({ accessibility: { meta: { sessionToken: '[REDACTED]' } } }, context).classification, 'C5');
  assert.equal(classifyValue({ campoNovo: 'x' }, context).classification, 'C5');
  assert.equal(classifyValue({ warnings: [] }, context).classification, 'C1');
  assert.equal(classifyValue({ warnings: ['texto livre'] }, context).classification, 'C5');
  assert.equal(classifyValue({ operationError: null, cleanupError: null, cleanup: null }, context).classification, 'C1');
});

test('requestId is pseudonymized operational data, but raw identifiers and paths stay restricted', () => {
  assert.equal(classifyValue({ requestId: 'req_0123456789abcdefabcd' }, context).classification, 'C1');
  assert.equal(classifyValue({ requestId: 'user@example.com' }, context).classification, 'C3');
  assert.equal(classifyValue({ file: '/home/alice/simple-secret.txt' }, context).classification, 'C3');
  assert.equal(classifyValue({ target: { origin: 'https://example.test', route: '/dashboard' } }, context).classification, 'C3');
});

test('multiple operational identifiers elevate the combination to C2', () => {
  const result = classifyValue({ requestId: 'req_0123456789abcdefabcd', execution: { runId: '12345' } }, context);
  assert.equal(result.classification, 'C2');
  assert.ok(result.entries.some((entry) => entry.ruleId === 'correlation.execution-environment'));
});

test('combinations model execution/personal correlation with private content and secrets', () => {
  const executionPrivate = classifyValue({ requestId: 'req_0123456789abcdefabcd', operationError: { message: 'falha' } }, context);
  assert.equal(executionPrivate.classification, 'C3');
  assert.ok(executionPrivate.entries.some((entry) => entry.ruleId === 'correlation.execution-private'));

  const personalPrivate = classifyValue({ email: 'user@example.com', title: 'relatório' }, context);
  assert.equal(personalPrivate.classification, 'C3');
  assert.ok(personalPrivate.entries.some((entry) => entry.ruleId === 'correlation.personal-private'));

  const secret = classifyValue({ password: 'simple-secret' }, context);
  assert.equal(secret.classification, 'C4');
  assert.ok(secret.entries.some((entry) => entry.ruleId === 'correlation.secret'));

  const redacted = classifyValue({ password: '[REDACTED]' }, context);
  assert.equal(redacted.classification, 'C1');
  assert.equal(redacted.entries.some((entry) => entry.ruleId === 'correlation.secret'), false);
});

test('destination decisions follow the approved class matrix', () => {
  assert.equal(destinationDecision('C0', 'public').decision, 'allowed');
  assert.equal(destinationDecision('C1', 'public').decision, 'conditional');
  assert.equal(destinationDecision('C2', 'public').decision, 'denied');
  assert.equal(destinationDecision('C3', 'public').decision, 'denied');
  assert.equal(destinationDecision('C4', 'log').decision, 'denied');
  assert.equal(destinationDecision('C5', 'export').decision, 'denied');
  assert.equal(destinationDecision('C5', 'memory-only').decision, 'conditional');
});

test('real request and diagnostic fields are classified explicitly', () => {
  assert.equal(classifyField('$.capability.id', context).classification, 'C1');
  assert.equal(classifyField('$.profile.optIn', context).classification, 'C1');
  assert.equal(classifyField('$.theme.mode', context).classification, 'C1');
  assert.equal(classifyField('$.theme.ref', context).classification, 'C2');
  assert.equal(classifyField('$.configuration.source', context).classification, 'C2');
  assert.equal(classifyField('$.configuration.values.foo', context).classification, 'C5');
  assert.equal(classifyField('$.operationError.context.executionRef', context).classification, 'C2');
  assert.equal(classifyField('$.operationError.context.validationErrors[].path', context).classification, 'C2');
  assert.equal(classifyField('$.operationError.context.desconhecido', context).classification, 'C5');
});

test('evaluateDestination blocks denied destinations and keeps conditional states visible', () => {
  const pub = { ...context, destination: 'public' };
  assert.equal(evaluateDestination({ password: 'x' }, pub).classification, 'C4');
  assert.equal(evaluateDestination({ password: 'x' }, pub).blocked, true);
  const conditional = evaluateDestination({ requestId: 'req_0123456789abcdefabcd' }, pub);
  assert.equal(conditional.classification, 'C1');
  assert.equal(conditional.destinationDecision.decision, 'conditional');
  assert.equal(conditional.blocked, false);
  assert.equal(conditional.allowed, false);
  const unknown = evaluateDestination({ campoNovo: 'x' }, { ...context, destination: 'export' });
  assert.equal(unknown.classification, 'C5');
  assert.equal(unknown.blocked, true);
});

test('minimization removes known secrets and unknown structures remain quarantined', () => {
  const raw = {
    password: 'CANARY-PASSWORD',
    idToken: 'CANARY-TOKEN',
    accessibility: { state: 'unknown', reason: 'CANARY-REASON' },
    provenance: { source: 'fake', meta: { note: 'CANARY-META' } },
    operationError: {
      message: 'CANARY-MESSAGE',
      context: { password: 'CANARY-CONTEXT' },
      originalCause: { token: 'CANARY-CAUSE' },
      secondary: [{ secret: 'CANARY-SECONDARY' }],
    },
    warnings: ['CANARY-WARNING'],
  };
  const before = classifyValue(raw, context);
  assert.ok(['C4', 'C5'].includes(before.classification));

  const minimized = sanitizeValue(raw);
  const text = JSON.stringify(minimized);
  for (const canary of ['CANARY-PASSWORD', 'CANARY-TOKEN', 'CANARY-CONTEXT', 'CANARY-CAUSE', 'CANARY-SECONDARY']) {
    assert.equal(text.includes(canary), false, canary);
  }
  const after = classifyValue(minimized, context);
  assert.equal(after.classification, 'C5');
  assert.equal(evaluateDestination(minimized, { ...context, destination: 'public' }).blocked, true);
});

test('purpose x destination matrix is exhaustive and never treats conditional as allowed', () => {
  for (const purpose of PURPOSES) {
    for (const destination of DESTINATIONS) {
      const result = evaluatePurposeDestination({ purpose, destination, classification: 'C0' });
      assert.ok(['allowed', 'conditional', 'denied'].includes(result.decision), `${purpose}:${destination}`);
      assert.notEqual(result.decision, 'PASS');
      if (result.decision === 'conditional') {
        assert.equal(result.allowed, false, `${purpose}:${destination}`);
        assert.equal(result.reason, 'conditional_requirements_not_proven');
      }
    }
  }
  assert.equal(evaluatePurposeDestination({ purpose: 'record', destination: 'local-private', classification: 'C0' }).allowed, true);
  assert.equal(evaluatePurposeDestination({ purpose: 'record', destination: 'export', classification: 'C0' }).decision, 'denied');
  const reportPublic = evaluatePurposeDestination({ purpose: 'report', destination: 'public', classification: 'C0' });
  assert.equal(reportPublic.decision, 'conditional');
  assert.equal(reportPublic.allowed, false);
  assert.deepEqual(reportPublic.requirements, ['classification-C0', 'reviewer', 'owner']);
  assert.equal(evaluatePurposeDestination({ purpose: 'export', destination: 'export', classification: 'C0' }).decision, 'conditional');
});

test('purpose destination evaluation fails closed for aliases and unknown values', () => {
  for (const input of [
    { purpose: 'publication', destination: 'export' },
    { purpose: 'record', destination: 'internal-report' },
    { purpose: 'record', destination: 'public-export' },
    { purpose: 'desconhecido', destination: 'export' },
    { purpose: 'record', destination: 'desconhecido' },
  ]) {
    const result = evaluatePurposeDestination({ ...input, classification: 'C0' });
    assert.equal(result.allowed, false, JSON.stringify(input));
    assert.equal(result.decision, 'denied', JSON.stringify(input));
  }
  assert.equal(evaluatePurposeDestination({ purpose: 'record', destination: 'export', classification: 'PUBLIC' }).reason, 'unknown_classification');
});

test('capability policy enforces purpose, destination and maximum classification', () => {
  const base = { capability: 'collectAccessibility', purpose: 'record', destination: 'local-private', classification: 'C2' };
  assert.equal(capabilityPolicyDecision(base).allowed, true);
  assert.equal(capabilityPolicyDecision({ ...base, classification: 'C3' }).reason, 'capability_classification_exceeded');
  assert.equal(capabilityPolicyDecision({ ...base, purpose: 'report', destination: 'export' }).reason, 'capability_destination_not_allowed');
  assert.equal(capabilityPolicyDecision({ ...base, purpose: 'export', destination: 'export' }).reason, 'purpose_not_allowed');
  assert.equal(capabilityPolicyDecision({ ...base, capability: 'outra' }).reason, 'capability_not_allowed');
});

test('class precedence overrides the purpose destination matrix', () => {
  assert.equal(evaluatePurposeDestination({ purpose: 'record', destination: 'memory-only', classification: 'C4' }).decision, 'conditional');
  assert.equal(evaluatePurposeDestination({ purpose: 'record', destination: 'local-private', classification: 'C4' }).decision, 'denied');
  assert.equal(evaluatePurposeDestination({ purpose: 'record', destination: 'local-private', classification: 'C3' }).decision, 'conditional');
  assert.equal(evaluatePurposeDestination({ purpose: 'report', destination: 'public', classification: 'C2' }).decision, 'denied');
  assert.equal(evaluatePurposeDestination({ purpose: 'export', destination: 'export', classification: 'C1' }).decision, 'conditional');
  assert.equal(evaluatePurposeDestination({ purpose: 'evidence-manifest', destination: 'memory-only', classification: 'C5' }).decision, 'conditional');
});

test('classification is deterministic and does not mutate input', () => {
  const input = { requestId: 'req_0123456789abcdefabcd', target: { origin: 'https://example.test' } };
  const before = JSON.stringify(input);
  const first = classifyValue(input, context);
  const second = classifyValue(input, context);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(input), before);
});

test('F04: payload real do adapter é metadado C1 e meta/reason seguem C5', () => {
  const { toAccessibility } = require('../adapters/axe-adapter.cjs');
  const real = toAccessibility({
    violations: [{ id: 'color-contrast', impact: 'serious', nodes: [{}] }],
    incomplete: [{ id: 'landmark-one-main', impact: 'moderate', nodes: [{}] }],
    inapplicable: [],
    passes: [],
  }, ['wcag2a']);
  const out = classifyValue({ accessibility: real }, context);
  assert.equal(out.classification, 'C1', JSON.stringify(out));
  assert.equal(classifyValue({ accessibility: { meta: { sessionToken: '[REDACTED]' } } }, context).classification, 'C5');
  assert.equal(classifyValue({ accessibility: { reason: 'texto livre' } }, context).classification, 'C5');
});
