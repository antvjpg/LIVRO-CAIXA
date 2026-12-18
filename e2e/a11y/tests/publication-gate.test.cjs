'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
const {
  CLASSES,
  PublicationError,
  evaluatePublication,
  isPublicationApproved,
  canonicalStringify,
} = require('../core/publication-gate.cjs');

const { CONTRACT_VERSION, SCHEMA_VERSION } = require('../core/versions.cjs');

const policyVersion = 'b6/1';
const destination = 'local-private';
const reviewer = { id: 'reviewer-1', role: 'reviewer', opinion: 'approved', reviewedAt: '2026-12-08T12:00:00Z' };
const owner = { id: 'owner-1', role: 'owner', decision: 'approved', decidedAt: '2026-12-08T12:10:00Z' };
const artifact = { requestId: 'req_0123456789abcdefabcd' };
const sanitized = sanitizeForDestination(artifact, { capability: 'collectAccessibility', purpose: 'record', destination, classification: 'C1', policyVersion });
const artifactDigest = `sha256:${crypto.createHash('sha256').update(canonicalStringify(sanitized.value)).digest('hex')}`;
const authorization = {
  policyVersion,
  destination,
  capability: 'collectAccessibility',
  purpose: 'record',
  classification: 'C1',
  artifactDigest,
  expiresAt: '2099-01-01T00:00:00Z',
  reviewer,
  owner,
};
const base = {
  artifact,
  sanitized,
  classification: 'C1',
  destination,
  capability: 'collectAccessibility',
  authorization,
  policyVersion,
  purpose: 'record',
};

test('C1 content requires valid authorization for the approved local purpose', () => {
  const approval = evaluatePublication(base);
  assert.equal(approval.allowed, true);
  assert.equal(approval.reason, null);
  assert.equal(isPublicationApproved(approval), true);
});

test('approval carries the Q9 trail', () => {
  const { trail } = evaluatePublication({
    ...base,
    contractVersion: CONTRACT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    authorization: { ...authorization, contractVersion: CONTRACT_VERSION, schemaVersion: SCHEMA_VERSION },
  });
  assert.match(trail.artifactId, /^artifact:/);
  assert.match(trail.artifactDigest, /^sha256:[0-9a-f]{64}$/);
  assert.equal(trail.classification, 'C1');
  assert.equal(trail.computedClassification, 'C1');
  assert.equal(trail.destinationDecision, 'conditional');
  assert.deepEqual(trail.classificationContext, { capability: 'collectAccessibility', purpose: 'record', destination: 'local-private' });
  assert.equal(trail.purposeDestinationDecision, 'allowed');
  assert.deepEqual(trail.conditionalRequirements, []);
  assert.equal(trail.destination, destination);
  assert.equal(trail.policyVersion, policyVersion);
  assert.equal(trail.purpose, 'record');
  assert.equal(trail.outputType, 'a11y-record');
  assert.equal(trail.contractVersion, CONTRACT_VERSION);
  assert.equal(trail.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(trail.reviewer, reviewer);
  assert.deepEqual(trail.owner, owner);
  assert.equal(trail.decidedAt, owner.decidedAt);
  assert.ok(trail.validations.includes('review'));
});

test('C1-C2 are conditional; C3-C5 are denied with valid authorization', () => {
  for (const classification of ['C1', 'C2']) {
    const sealed = sanitizeForDestination(artifact, { capability: 'collectAccessibility', purpose: 'record', destination, classification, policyVersion });
    const result = evaluatePublication({ ...base, classification, sanitized: sealed, authorization: { ...authorization, classification } });
    assert.equal(result.allowed, true, classification);
    assert.equal(isPublicationApproved(result), true, classification);
  }
  for (const classification of ['C3', 'C4', 'C5']) {
    const sealed = sanitizeForDestination(artifact, { capability: 'collectAccessibility', purpose: 'record', destination, classification, policyVersion });
    const result = evaluatePublication({ ...base, classification, sanitized: sealed, authorization: { ...authorization, classification } });
    assert.equal(result.allowed, false, classification);
    assert.equal(isPublicationApproved(result), false, classification);
  }
});

test('public destination is denied before publication by the capability policy', () => {
  const publicSealed = sanitizeForDestination(artifact, { capability: 'collectAccessibility', purpose: 'record', destination: 'public', classification: 'C1', policyVersion });
  assert.equal(publicSealed.blocked, true);
  assert.equal(publicSealed.reason, 'capability_destination_not_allowed');
  const publicAuthorization = { ...authorization, destination: 'public' };
  assert.equal(
    evaluatePublication({ ...base, destination: 'public', authorization: publicAuthorization, sanitized: publicSealed }).reason,
    'not_sanitized'
  );
});

test('declared classification cannot be less restrictive than the artifact classification', () => {
  const sealedC0 = sanitizeForDestination(artifact, { capability: 'collectAccessibility', purpose: 'record', destination, classification: 'C0', policyVersion });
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
    const sealed = sanitizeForDestination({}, { capability: 'collectAccessibility', purpose: 'record', destination, classification, policyVersion });
    const result = evaluatePublication({ ...base, classification, sanitized: sealed });
    assert.notEqual(result.allowed, 'PASS');
    assert.notEqual(result.reason, 'PASS');
  }
});

test('C16 authorization is bound to artifact, capability, purpose, class and validity', () => {
  const cases = [
    [{ capability: 'other' }, 'authorization_capability_mismatch'],
    [{ purpose: 'report' }, 'authorization_purpose_mismatch'],
    [{ classification: 'C0' }, 'authorization_classification_mismatch'],
    [{ artifactDigest: `sha256:${'0'.repeat(64)}` }, 'authorization_artifact_mismatch'],
    [{ audience: 42 }, 'authorization_audience_invalid'],
    [{ expiresAt: '2020-01-01T00:00:00Z' }, 'authorization_expired'],
    [{ revokedAt: '2026-12-10T12:00:00Z' }, 'authorization_revoked'],
    [{ incidentRef: 'incident:1' }, 'authorization_incident'],
  ];
  for (const [patch, reason] of cases) {
    const result = evaluatePublication({ ...base, authorization: { ...authorization, ...patch } });
    assert.equal(result.allowed, false, JSON.stringify(patch));
    assert.equal(result.reason, reason, JSON.stringify(patch));
  }
});

test('C16 authorization binds contract and schema versions when applicable', () => {
  const versions = { contractVersion: CONTRACT_VERSION, schemaVersion: SCHEMA_VERSION };
  const bound = { ...authorization, ...versions };
  const approval = evaluatePublication({ ...base, ...versions, authorization: bound });
  assert.equal(isPublicationApproved(approval), true);

  const cases = [
    [{ contractVersion: '9.9.9' }, 'authorization_contract_mismatch'],
    [{ contractVersion: undefined }, 'authorization_contract_mismatch'],
    [{ schemaVersion: 'a11y-result/999' }, 'authorization_schema_mismatch'],
    [{ schemaVersion: undefined }, 'authorization_schema_mismatch'],
  ];
  for (const [patch, reason] of cases) {
    const result = evaluatePublication({ ...base, ...versions, authorization: { ...bound, ...patch } });
    assert.equal(result.allowed, false, JSON.stringify(patch));
    assert.equal(result.reason, reason, JSON.stringify(patch));
  }
});

test('C07 capability and output type cannot be swapped after sanitization', () => {
  assert.equal(evaluatePublication({ ...base, capability: 'otherCapability' }).reason, 'capability_mismatch');
  assert.equal(evaluatePublication({ ...base, sanitized: { ...sanitized, capability: 'otherCapability' } }).reason, 'capability_mismatch');
  assert.equal(evaluatePublication({ ...base, sanitized: { ...sanitized, outputType: 'error-summary' } }).reason, 'output_type_mismatch');
  const errorSanitized = sanitizeForDestination(artifact, { capability: 'collectAccessibility', purpose: 'error-summary', destination, classification: 'C1', policyVersion });
  const errorAuthorization = { ...authorization, purpose: 'error-summary' };
  assert.equal(isPublicationApproved(evaluatePublication({ ...base, purpose: 'error-summary', sanitized: errorSanitized, authorization: errorAuthorization })), true);
});

test('artifact digest is canonical: key order does not change the decision', () => {
  const ordered = { experimental: true, requestId: 'req_0123456789abcdefabcd' };
  const reordered = { requestId: 'req_0123456789abcdefabcd', experimental: true };
  assert.notEqual(JSON.stringify(ordered), JSON.stringify(reordered));
  assert.equal(canonicalStringify(ordered), canonicalStringify(reordered));

  const sealed = sanitizeForDestination(ordered, { capability: 'collectAccessibility', purpose: 'record', destination, classification: 'C1', policyVersion });
  const digest = `sha256:${crypto.createHash('sha256').update(canonicalStringify(sealed.value)).digest('hex')}`;
  const approval = evaluatePublication({
    ...base,
    artifact: reordered,
    sanitized: sealed,
    authorization: { ...authorization, artifactDigest: digest },
  });
  assert.equal(approval.allowed, true);
  assert.equal(isPublicationApproved(approval), true);

  const wrongDigest = evaluatePublication({
    ...base,
    artifact: reordered,
    sanitized: sealed,
    authorization: { ...authorization, artifactDigest: `sha256:${'0'.repeat(64)}` },
  });
  assert.equal(wrongDigest.allowed, false);
  assert.equal(wrongDigest.reason, 'authorization_artifact_mismatch');
});

test('F06: instantes futuros, revogação malformada e now inválido são fail-closed', () => {
  const now = Date.parse('2026-12-13T00:00:00Z');
  const pub = (over) => evaluatePublication({ ...base, now, authorization: { ...authorization, ...over } });
  assert.equal(pub({ reviewer: { ...reviewer, reviewedAt: '2099-01-01T00:00:00Z' } }).reason, 'reviewer_time_in_future');
  assert.equal(pub({ owner: { ...owner, decidedAt: '2099-01-02T00:00:00Z' } }).reason, 'owner_time_in_future');
  assert.equal(pub({ reviewer: { ...reviewer, reviewedAt: '2026-12-08' } }).reason, 'reviewer_missing');
  for (const value of [0, '', false]) assert.equal(pub({ revokedAt: value }).reason, 'authorization_revoked');
  for (const value of ['', 0]) assert.equal(pub({ incidentRef: value }).reason, 'authorization_incident');
  assert.equal(isPublicationApproved(pub({ revokedAt: null, incidentRef: null })), true);
  assert.equal(evaluatePublication({ ...base, now: NaN, authorization }).reason, 'authorization_now_invalid');
});

test('A11Y-05: o digest canônico é injetivo', () => {
  const a = JSON.parse('{"__proto__":{"x":1},"ok":1}');
  const b = { ok: 1 };
  assert.notDeepEqual(a, b);
  assert.notEqual(canonicalStringify(a), canonicalStringify(b));
  assert.equal(canonicalStringify(JSON.parse('{"__proto__":1}')), '{"__proto__":1}');
  assert.throws(() => canonicalStringify({ a: undefined }), /unsupported type/);
  assert.throws(() => canonicalStringify([, 1]), /array hole/);
  assert.throws(() => canonicalStringify({ a: Infinity }), /non-finite/);
  assert.throws(() => canonicalStringify(new Date(0)), /non-plain/);
  const circular = {}; circular.self = circular;
  assert.throws(() => canonicalStringify(circular), /circular/);
});
