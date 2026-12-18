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
const {
  INCIDENT_STEPS, createIncident, advanceIncident, requestException, registerReview, decideException,
} = require('../core/incident.cjs');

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
  ledger.revoke('auth-1', { at: LATER, reason: 'revisão do owner', actor: 'owner-1', role: 'owner' });
  assert.equal(ledger.check('auth-1', { at: LATER, artifactDigest }).reason, 'authorization_revoked');
  assert.throws(() => ledger.consume('auth-1', { at: LATER, artifactDigest }), (e) => e.code === 'authorization_revoked');
  assert.equal(ledger.revoke('auth-1', { at: LATER, reason: 'repetida', actor: 'owner-1', role: 'owner' }).state, 'revoked');

  const other = issuedLedger({ id: 'auth-2', incidentRef: 'incident:99' });
  const revoked = other.revokeByIncident('incident:99', { at: LATER, reason: 'incidente de segurança', actor: 'operador', role: 'incident-operator' });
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

test('C16 ledger entry is bound to the gate context, not only to the digest', () => {
  const ledger = issuedLedger();
  const cases = [
    [{ capability: 'otherCapability' }, 'authorization_capability_mismatch'],
    [{ purpose: 'report' }, 'authorization_purpose_mismatch'],
    [{ classification: 'C2' }, 'authorization_classification_mismatch'],
    [{ destination: 'memory-only' }, 'authorization_destination_mismatch'],
    [{ policyVersion: 'b6/999' }, 'authorization_policyVersion_mismatch'],
  ];
  for (const [patch, reason] of cases) {
    const r = ledger.authorizePublication({ authorizationId: 'auth-1', gateInput: { ...gateInput, ...patch }, at: AT });
    assert.equal(r.allowed, false, JSON.stringify(patch));
    assert.equal(r.reason, reason, JSON.stringify(patch));
    assert.equal(ledger.get('auth-1').state, 'active', 'negativa não pode consumir a autorização');
  }
  const outroFluxo = issuedLedger({ id: 'auth-2', purpose: 'error-summary' });
  assert.equal(outroFluxo.authorizePublication({ authorizationId: 'auth-2', gateInput, at: AT }).reason, 'authorization_purpose_mismatch');
});

test('C16 incident revocation invalidates the linked authorization', () => {
  const revokedRef = 'auth:revoked:incident-1';
  let incident = createIncident({ id: 'inc-1', detectedAt: AT, actor: 'detector', reason: 'exposição suspeita' });
  for (const step of INCIDENT_STEPS.slice(1)) {
    incident = advanceIncident(incident, {
      step, actor: 'operador', at: AT,
      evidenceRef: step === 'evidence-preserved' ? 'evidence:1' : undefined,
      revokedRef: step === 'authorization-revoked' ? revokedRef : undefined,
      reviewerId: step === 'revalidated' ? 'revisor' : undefined,
    });
  }
  assert.equal(incident.state, 'closed');
  const ledger = issuedLedger({ incidentRef: revokedRef });
  const revogadas = ledger.revokeByIncident(revokedRef, { at: LATER, reason: `incidente ${incident.id}`, actor: 'operador', role: 'incident-operator' });
  assert.equal(revogadas.length, 1);
  assert.equal(ledger.check('auth-1', { at: LATER, artifactDigest }).reason, 'authorization_revoked');
  assert.equal(ledger.authorizePublication({ authorizationId: 'auth-1', gateInput, at: LATER }).reason, 'authorization_revoked');
});

test('C14 an approved exception grants nothing in the ledger and never revives after expiry', () => {
  const base = {
    requester: 'ana', reviewer: 'bia', approver: 'caio', justification: 'teste controlado',
    scope: 'um artefato', purpose: 'error-summary', destination: 'local-private',
    classification: 'C2', evidenceRef: 'ev:1', rollbackPlan: 'apagar artefato', agora: Date.parse(AT),
  };
  const valida = requestException({ ...base, id: 'ex-1', expiresAt: '2026-12-11T12:30:00Z' });
  const aprovada = decideException(registerReview(valida, { reviewer: 'bia', decision: 'approved', at: AT }), {
    decision: 'approved', actor: 'caio', at: LATER, evidenceRef: 'ev:2',
  });
  assert.equal(aprovada.status, 'approved');
  const ledger = issuedLedger();
  assert.equal(ledger.get('auth-1').state, 'active', 'exceção aprovada não autoriza nem consome o ledger');

  const vencida = requestException({ ...base, id: 'ex-2', expiresAt: '2026-12-11T12:05:00Z' });
  const revisada = registerReview(vencida, { reviewer: 'bia', decision: 'approved', at: AT });
  assert.throws(
    () => decideException(revisada, { decision: 'approved', actor: 'caio', at: LATER, evidenceRef: 'ev:2' }),
    (error) => error.code === 'exception_expired'
  );
});

test('F07: revogação exige ator autorizado (owner ou approver concedente)', () => {
  const ledger = issuedLedger({ grantedBy: 'caio' });
  assert.throws(() => ledger.revoke('auth-1', { at: LATER, reason: 'x' }), (e) => e.code === 'revoke_actor_required');
  assert.throws(() => ledger.revoke('auth-1', { at: LATER, reason: 'x', actor: 'ana', role: 'approver' }), (e) => e.code === 'revoke_not_authorized');
  assert.equal(ledger.revoke('auth-1', { at: LATER, reason: 'x', actor: 'caio', role: 'approver' }).state, 'revoked');
  assert.deepEqual(ledger.get('auth-1').revokedBy, { actor: 'caio', role: 'approver' });

  const outro = issuedLedger({ id: 'auth-2', grantedBy: 'caio' });
  assert.equal(outro.revoke('auth-2', { at: LATER, reason: 'y', actor: 'dono', role: 'owner' }).state, 'revoked');
  assert.throws(() => outro.revokeByIncident('incident:x', { at: LATER, reason: 'z', actor: 'operador', role: 'approver' }), (e) => e.code === 'revoke_not_authorized');
});


test('C16 get can expose effective expiry when an observation instant is supplied', () => {
  const ledger = issuedLedger();
  assert.equal(ledger.get('auth-1').state, 'active', 'sem instante, get preserva o estado armazenado');
  assert.equal(ledger.get('auth-1', { at: EXPIRES }).state, 'expired');
  assert.equal(ledger.get('auth-1', { at: EXPIRES }).effectiveState, 'expired');
  assert.throws(() => ledger.get('auth-1', { at: 'invalid' }), (error) => error.code === 'invalid_at');
});

test('C16 incident revocation validates its clock even when no entry matches', () => {
  const ledger = issuedLedger();
  assert.throws(
    () => ledger.revokeByIncident('incident:missing', { at: 'invalid', reason: 'reason', actor: 'owner', role: 'owner' }),
    (error) => error.code === 'invalid_at'
  );
});
