'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
const { canonicalStringify } = require('../core/publication-gate.cjs');
const {
  AUTHORIZATION_STATES,
  AuthorizationLedgerError,
  createAuthorizationLedger,
} = require('../core/authorization-ledger.cjs');

const AT = '2026-12-11T12:00:00Z';
const LATER = '2026-12-11T12:10:00Z';
const EXPIRES = '2026-12-11T13:00:00Z';
const policyVersion = 'b6/1';
const destination = 'local-private';
const capability = 'collectAccessibility';
const purpose = 'record';

const artifact = { experimental: true, requestId: 'req_0123456789abcdefabcd' };
const sanitized = sanitizeForDestination(artifact, { capability, purpose, destination, classification: 'C1', policyVersion });
const artifactDigest = `sha256:${crypto.createHash('sha256').update(canonicalStringify(sanitized.value)).digest('hex')}`;

const reviewer = { id: 'reviewer-1', role: 'reviewer', opinion: 'approved', reviewedAt: '2026-12-11T11:00:00Z' };
const owner = { id: 'owner-1', role: 'owner', decision: 'approved', decidedAt: '2026-12-11T11:30:00Z' };
const authorization = {
  policyVersion, destination, capability, purpose, classification: 'C1', artifactDigest,
  expiresAt: EXPIRES, reviewer, owner,
};
const gateInput = {
  artifact, sanitized, classification: 'C1', destination, capability, authorization,
  policyVersion, purpose,
};

function issuedLedger(overrides = {}) {
  const ledger = createAuthorizationLedger();
  ledger.issue({
    id: 'auth-1', capability, purpose, classification: 'C1', destination, policyVersion,
    artifactDigest, expiresAt: EXPIRES, at: AT, ...overrides,
  });
  return ledger;
}

test('C16 ledger records the authorization lifecycle explicitly', () => {
  assert.deepEqual(AUTHORIZATION_STATES, ['active', 'consumed', 'revoked', 'expired']);
  const ledger = issuedLedger();
  assert.equal(ledger.get('auth-1').state, 'active');
  assert.equal(ledger.check('auth-1', { at: AT, artifactDigest }).ok, true);
  assert.equal(ledger.check('desconhecida', { at: AT }).reason, 'unknown_authorization');
  assert.throws(() => ledger.issue({ id: 'auth-1', capability, purpose, classification: 'C1', destination, policyVersion, artifactDigest, expiresAt: EXPIRES, at: AT }), (e) => e instanceof AuthorizationLedgerError && e.code === 'duplicate_authorization');
  assert.throws(() => ledger.issue({ id: 'auth-2', capability, purpose, classification: 'C1', destination, policyVersion, artifactDigest, expiresAt: '2026-12-11T11:00:00Z', at: AT }), (e) => e.code === 'expired_at_issue');
});

test('C16 a consumed authorization can never be replayed', () => {
  const ledger = issuedLedger();
  ledger.consume('auth-1', { at: AT, artifactDigest });
  assert.equal(ledger.get('auth-1').state, 'consumed');
  assert.equal(ledger.check('auth-1', { at: AT, artifactDigest }).reason, 'authorization_replayed');
  assert.throws(() => ledger.consume('auth-1', { at: AT, artifactDigest }), (e) => e.code === 'authorization_replayed');
});

test('C16 two competing uses: exactly one succeeds', () => {
  const ledger = issuedLedger();
  const first = ledger.consume('auth-1', { at: AT, artifactDigest });
  assert.equal(first.state, 'consumed');
  assert.throws(() => ledger.consume('auth-1', { at: AT, artifactDigest }), (e) => e.code === 'authorization_replayed');
  // Sem ponto de suspensão entre checagem e marcação: não há janela de corrida.
  assert.equal(ledger.get('auth-1').consumedAt, AT);
});

test('C16 revocation and incident invalidation block later use', () => {
  const ledger = issuedLedger({ incidentRef: 'incident:42' });
  ledger.revoke('auth-1', { at: LATER, reason: 'revisão do owner' });
  assert.equal(ledger.check('auth-1', { at: LATER, artifactDigest }).reason, 'authorization_revoked');
  assert.throws(() => ledger.consume('auth-1', { at: LATER, artifactDigest }), (e) => e.code === 'authorization_revoked');
  assert.equal(ledger.revoke('auth-1', { at: LATER, reason: 'repetida' }).state, 'revoked');

  const other = issuedLedger({ id: 'auth-2', incidentRef: 'incident:99' });
  const revoked = other.revokeByIncident('incident:99', { at: LATER, reason: 'incidente de segurança' });
  assert.equal(revoked.length, 1);
  assert.equal(other.check('auth-2', { at: LATER, artifactDigest }).reason, 'authorization_revoked');
});

test('C16 expiry is revalidated at use time, not only at issuance', () => {
  const ledger = issuedLedger();
  assert.equal(ledger.check('auth-1', { at: EXPIRES, artifactDigest }).reason, 'authorization_expired');
  assert.throws(() => ledger.consume('auth-1', { at: '2026-12-11T13:00:01Z', artifactDigest }), (e) => e.code === 'authorization_expired');
});

test('C16 authorization is bound to its artifact digest', () => {
  const ledger = issuedLedger();
  assert.equal(ledger.check('auth-1', { at: AT, artifactDigest: `sha256:${'0'.repeat(64)}` }).reason, 'authorization_artifact_mismatch');
  assert.throws(() => ledger.consume('auth-1', { at: AT, artifactDigest: `sha256:${'0'.repeat(64)}` }), (e) => e.code === 'authorization_artifact_mismatch');
});

test('C16 gate integration consumes only after an approved publication', () => {
  const ledger = issuedLedger();
  const denied = ledger.authorizePublication({ authorizationId: 'auth-1', gateInput: { ...gateInput, authorization: { ...authorization, artifactDigest: `sha256:${'0'.repeat(64)}` } }, at: AT });
  assert.equal(denied.allowed, false);
  assert.equal(ledger.get('auth-1').state, 'active');

  const approved = ledger.authorizePublication({ authorizationId: 'auth-1', gateInput, at: AT });
  assert.equal(approved.allowed, true);
  assert.equal(ledger.get('auth-1').state, 'consumed');

  const replay = ledger.authorizePublication({ authorizationId: 'auth-1', gateInput, at: AT });
  assert.equal(replay.allowed, false);
  assert.equal(replay.reason, 'authorization_replayed');
});
