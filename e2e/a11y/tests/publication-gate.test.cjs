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

const { CONTRACT_VERSION, SCHEMA_VERSION } = require('../core/versions.cjs');

const policyVersion = 'b6/1';
const destination = 'export';
const reviewer = { id: 'reviewer-1', role: 'reviewer', opinion: 'approved', reviewedAt: '2026-12-08T12:00:00Z' };
const owner = { id: 'owner-1', role: 'owner', decision: 'approved', decidedAt: '2026-12-08T12:10:00Z' };
const authorization = { policyVersion, destination, reviewer, owner };
const artifact = { requestId: 'req_0123456789abcdefabcd' };
const sanitized = sanitizeForDestination(artifact, { purpose: 'export', destination, classification: 'C1', policyVersion });
const base = {
  artifact,
  sanitized,
  classification: 'C1',
  destination,
  capability: 'collectAccessibility',
  authorization,
  policyVersion,
  purpose: 'export',
};

test('C1 content requires valid authorization for internal export', () => {
  const approval = evaluatePublication(base);
  assert.equal(approval.allowed, true);
  assert.equal(approval.reason, null);
  assert.equal(isPublicationApproved(approval), true);
});

test('approval carries the Q9 trail', () => {
  const { trail } = evaluatePublication({ ...base, contractVersion: CONTRACT_VERSION, schemaVersion: SCHEMA_VERSION });
  assert.match(trail.artifactId, /^artifact:/);
  assert.match(trail.artifactDigest, /^sha256:[0-9a-f]{64}$/);
  assert.equal(trail.classification, 'C1');
  assert.equal(trail.computedClassification, 'C1');
  assert.equal(trail.destinationDecision, 'conditional');
  assert.deepEqual(trail.classificationContext, { capability: 'collectAccessibility', purpose: 'export', destination: 'export' });
  assert.equal(trail.purposeDestinationDecision, 'conditional');
  assert.ok(trail.conditionalRequirements.includes('publication-gate-B6-C16'));
  assert.equal(trail.destination, destination);
  assert.equal(trail.policyVersion, policyVersion);
  assert.equal(trail.purpose, 'export');
  assert.equal(trail.contractVersion, CONTRACT_VERSION);
  assert.equal(trail.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(trail.reviewer, reviewer);
  assert.deepEqual(trail.owner, owner);
  assert.equal(trail.decidedAt, owner.decidedAt);
  assert.ok(trail.validations.includes('review'));
});

test('C1-C2 are conditional; C3-C5 are denied with valid authorization', () => {
  for (const classification of ['C1', 'C2']) {
    const sealed = sanitizeForDestination(artifact, { purpose: 'export', destination, classification, policyVersion });
    const result = evaluatePublication({ ...base, classification, sanitized: sealed });
    assert.equal(result.allowed, true, classification);
    assert.equal(isPublicationApproved(result), true, classification);
  }
  for (const classification of ['C3', 'C4', 'C5']) {
    const sealed = sanitizeForDestination(artifact, { purpose: 'export', destination, classification, policyVersion });
    const result = evaluatePublication({ ...base, classification, sanitized: sealed });
    assert.equal(result.allowed, false, classification);
    assert.equal(isPublicationApproved(result), false, classification);
  }
});

test('public destination requires C0 while internal export allows conditional C1/C2', () => {
  const publicSealed = sanitizeForDestination(artifact, { purpose: 'export', destination: 'public', classification: 'C1', policyVersion });
  const publicAuthorization = { ...authorization, destination: 'public' };
  assert.equal(
    evaluatePublication({ ...base, destination: 'public', authorization: publicAuthorization, sanitized: publicSealed }).reason,
    'conditional_gate_not_implemented'
  );
});

test('declared classification cannot be less restrictive than the artifact classification', () => {
  const sealedC0 = sanitizeForDestination(artifact, { purpose: 'export', destination, classification: 'C0', policyVersion });
  assert.equal(
    evaluatePublication({ ...base, classification: 'C0', sanitized: sealedC0 }).reason,
    'classification_understated'
  );
});

test('gate rejects destination aliases, unknown purposes and invalid capabilities', () => {
  const aliasSanitized = { ...sanitized, destination: 'internal-report' };
  assert.equal(
    evaluatePublication({
      ...base,
      destination: 'internal-report',
      authorization: { ...authorization, destination: 'internal-report' },
      sanitized: aliasSanitized,
    }).reason,
    'destination_unknown'
  );

  const publicationPurpose = { ...sanitized, purpose: 'publication' };
  assert.equal(evaluatePublication({ ...base, purpose: 'publication', sanitized: publicationPurpose }).reason, 'purpose_unknown');
  assert.equal(evaluatePublication({ ...base, capability: undefined }).reason, 'capability_invalid');
  assert.equal(evaluatePublication({ ...base, capability: '*' }).reason, 'capability_invalid');
});

test('bare booleans and unsealed objects are not proof of sanitization or authorization', () => {
  assert.equal(evaluatePublication({ ...base, sanitized: { ok: true } }).reason, 'not_sanitized');
  assert.equal(evaluatePublication({ ...base, sanitized: true }).reason, 'not_sanitized');
  assert.equal(evaluatePublication({ ...base, authorization: true }).reason, 'not_authorized');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, policyVersion: 'other' } }).reason, 'not_authorized');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, destination: 'public' } }).reason, 'not_authorized');
  assert.equal(evaluatePublication({ ...base, policyVersion: '' }).reason, 'policy_version_missing');
  assert.equal(evaluatePublication({ ...base, policyVersion: 'b6/999' }).reason, 'policy_version_unknown');
  assert.equal(evaluatePublication({ ...base, artifact: null }).reason, 'artifact_missing');
});

test('reviewer and owner are mandatory, independent and ordered', () => {
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, reviewer: undefined } }).reason, 'reviewer_missing');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, reviewer: { ...reviewer, opinion: 'rejected' } } }).reason, 'reviewer_rejected');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, reviewer: { ...reviewer, opinion: 'Rejeitado' } } }).reason, 'reviewer_rejected');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, reviewer: { ...reviewer, opinion: 'EM CONFLITO' } } }).reason, 'conflict');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, reviewer: { ...reviewer, opinion: 'rejeitado' } } }).reason, 'reviewer_rejected');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, owner: { ...owner, decision: 'conflito' } } }).reason, 'conflict');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, reviewer: { ...reviewer, opinion: 'Conflito' } } }).reason, 'conflict');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, reviewer: { ...reviewer, role: 'owner' } } }).reason, 'reviewer_missing');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, owner: undefined } }).reason, 'owner_missing');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, owner: { ...owner, decision: 'rejected' } } }).reason, 'owner_rejected');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, owner: { ...owner, decision: 'EM CONFLITO' } } }).reason, 'conflict');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, owner: { ...owner, id: reviewer.id } } }).reason, 'reviewer_not_independent');
  assert.equal(evaluatePublication({ ...base, authorization: { ...authorization, owner: { ...owner, decidedAt: '2026-12-08T11:00:00Z' } } }).reason, 'decision_order_invalid');
});

test('classification and destination must match the sealed sanitization', () => {
  assert.equal(evaluatePublication({ ...base, sanitized: { ...sanitized, destination: 'public' } }).reason, 'destination_mismatch');
  assert.equal(evaluatePublication({ ...base, sanitized: { ...sanitized, classification: 'C2' } }).reason, 'classification_mismatch');
});

test('unknown classification is refused instead of defaulting', () => {
  assert.throws(() => evaluatePublication({ ...base, classification: 'PUBLIC' }), (e) => e instanceof PublicationError && e.code === 'invalid_classification');
  assert.throws(() => evaluatePublication({ ...base, classification: undefined }), (e) => e.code === 'invalid_classification');
});

test('the approval seal is not forgeable by copy', () => {
  const approval = evaluatePublication(base);
  assert.equal(isPublicationApproved({ ...approval }), false);
});

test('artifact, sanitization policy, purpose and versions must match the sealed sanitization', () => {
  assert.equal(evaluatePublication({ ...base, artifact: { ok: false } }).reason, 'artifact_mismatch');
  assert.equal(evaluatePublication({ ...base, sanitized: { ...sanitized, policyVersion: 'other' } }).reason, 'sanitized_policy_version_mismatch');
  assert.equal(evaluatePublication({ ...base, purpose: 'other' }).reason, 'purpose_mismatch');
  assert.equal(evaluatePublication({ ...base, contractVersion: '9.9.9' }).reason, 'contract_version_unknown');
  assert.equal(evaluatePublication({ ...base, schemaVersion: 'a11y-result/999' }).reason, 'schema_version_unknown');
});

test('no publication decision is PASS', () => {
  for (const classification of CLASSES) {
    const sealed = sanitizeForDestination({}, { purpose: 'export', destination, classification, policyVersion });
    const result = evaluatePublication({ ...base, classification, sanitized: sealed });
    assert.notEqual(result.allowed, 'PASS');
    assert.notEqual(result.reason, 'PASS');
  }
});
