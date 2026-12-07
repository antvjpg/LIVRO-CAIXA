'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
const {
  CLASSES,
  PublicationError,
  evaluatePublication,
  isPublicationApproved,
} = require('../core/publication-gate.cjs');

const policyVersion = 'b6/1';
const destination = 'internal-report';
const authorization = { approvedBy: 'test', approvedAt: '2026-12-07T00:00:00Z', policyVersion, destination };
const sanitized = sanitizeForDestination({ ok: true }, { purpose: 'publication', destination, classification: 'C0', policyVersion });
const base = { artifact: { requestId: 'r1' }, sanitized, classification: 'C0', destination, authorization, policyVersion };

test('only approved C0 content may be published', () => {
  const approval = evaluatePublication(base);
  assert.equal(approval.allowed, true);
  assert.equal(approval.reason, null);
  assert.equal(isPublicationApproved(approval), true);
});

test('C1 to C5 are denied even with valid authorization', () => {
  for (const classification of ['C1', 'C2', 'C3', 'C4', 'C5']) {
    const sealed = sanitizeForDestination({ ok: true }, { purpose: 'publication', destination, classification, policyVersion });
    const result = evaluatePublication({ ...base, classification, sanitized: sealed });
    assert.equal(result.allowed, false, classification);
    assert.equal(isPublicationApproved(result), false);
  }
});

test('bare booleans and unsealed objects are not proof of sanitization or authorization', () => {
  assert.equal(evaluatePublication({ ...base, sanitized: { ok: true } }).reason, 'not_sanitized');
  assert.equal(evaluatePublication({ ...base, sanitized: true }).reason, 'not_sanitized');
  assert.equal(evaluatePublication({ ...base, authorization: true }).reason, 'not_authorized');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, approvedBy: '' } }).reason, 'not_authorized');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, approvedAt: 'not-a-date' } }).reason, 'not_authorized');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, policyVersion: 'other' } }).reason, 'not_authorized');
  assert.equal(evaluatePublication({ ...base, policyVersion: '' }).reason, 'policy_version_missing');
  assert.equal(evaluatePublication({ ...base, artifact: null }).reason, 'artifact_missing');
});

test('classification and destination must match the sealed sanitization', () => {
  assert.equal(evaluatePublication({ ...base, sanitized: { ...sanitized, destination: 'public-export' } }).reason, 'destination_mismatch');
  assert.equal(evaluatePublication({ ...base, sanitized: { ...sanitized, classification: 'C1' } }).reason, 'classification_mismatch');
});

test('unknown classification is refused instead of defaulting', () => {
  assert.throws(() => evaluatePublication({ ...base, classification: 'PUBLIC' }), (e) => e instanceof PublicationError && e.code === 'invalid_classification');
  assert.throws(() => evaluatePublication({ ...base, classification: undefined }), (e) => e.code === 'invalid_classification');
});

test('no publication decision is PASS', () => {
  for (const classification of CLASSES) {
    const sealed = sanitizeForDestination({}, { purpose: 'publication', destination, classification, policyVersion });
    const result = evaluatePublication({ ...base, classification, sanitized: sealed });
    assert.notEqual(result.allowed, 'PASS');
    assert.notEqual(result.reason, 'PASS');
  }
});
