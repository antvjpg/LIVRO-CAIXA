'use strict';

/* B6/C16 (12/12/2026) — conformidade da matriz Q12 sobre os módulos reais.
 *
 * Não cria consumidor de produto: exercita o contrato que um consumidor futuro
 * deverá respeitar, cenário a cenário (S01–S09 de Q12-MATRIZ-OPERACIONAL.md).
 * Nenhum resultado é PASS contratual. */

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
const { canonicalStringify } = require('../core/publication-gate.cjs');
const { createAuthorizationLedger } = require('../core/authorization-ledger.cjs');

const AT = '2026-12-11T12:00:00Z';
const LATER = '2026-12-11T12:10:00Z';
const EXPIRES = '2026-12-11T13:00:00Z';

const artifact = { experimental: true, requestId: 'req_0123456789abcdefabcd' };
const sanitized = sanitizeForDestination(artifact, { capability: 'collectAccessibility', purpose: 'record', destination: 'local-private', classification: 'C1', policyVersion: 'b6/1' });
const artifactDigest = `sha256:${crypto.createHash('sha256').update(canonicalStringify(sanitized.value)).digest('hex')}`;
const authorization = {
  policyVersion: 'b6/1', destination: 'local-private', capability: 'collectAccessibility', purpose: 'record',
  classification: 'C1', artifactDigest, expiresAt: EXPIRES,
  reviewer: { id: 'reviewer-1', role: 'reviewer', opinion: 'approved', reviewedAt: '2026-12-11T11:00:00Z' },
  owner: { id: 'owner-1', role: 'owner', decision: 'approved', decidedAt: '2026-12-11T11:30:00Z' },
};
const gateInput = { artifact, sanitized, classification: 'C1', destination: 'local-private', capability: 'collectAccessibility', authorization, policyVersion: 'b6/1', purpose: 'record' };

function ledgerCom(overrides = {}) {
  const ledger = createAuthorizationLedger();
  ledger.issue({
    id: 'auth-1', capability: 'collectAccessibility', purpose: 'record', classification: 'C1',
    destination: 'local-private', policyVersion: 'b6/1', artifactDigest, expiresAt: EXPIRES, at: AT, ...overrides,
  });
  return ledger;
}

const naoAprovado = (r) => {
  assert.equal(r.allowed, false);
  assert.notEqual(r.reason, 'PASS');
  return r.reason;
};

test('S01 autorização válida é consumida uma vez', () => {
  const ledger = ledgerCom();
  const r = ledger.authorizePublication({ authorizationId: 'auth-1', gateInput, at: AT });
  assert.equal(r.allowed, true);
  assert.equal(ledger.get('auth-1').state, 'consumed');
});

test('S02 autorização expirada não é aprovada nem consumida', () => {
  const ledger = ledgerCom({ expiresAt: '2026-12-11T12:05:00Z' });
  assert.equal(naoAprovado(ledger.authorizePublication({ authorizationId: 'auth-1', gateInput, at: LATER })), 'authorization_expired');
  assert.equal(ledger.get('auth-1').state, 'active');
});

test('S03 revogação voluntária bloqueia o uso', () => {
  const ledger = ledgerCom();
  ledger.revoke('auth-1', { at: LATER, reason: 'revisão do owner', actor: 'owner-1', role: 'owner' });
  assert.equal(naoAprovado(ledger.authorizePublication({ authorizationId: 'auth-1', gateInput, at: LATER })), 'authorization_revoked');
});

test('S04 incidente revoga a autorização vinculada', () => {
  const ledger = ledgerCom({ incidentRef: 'incident:S04' });
  ledger.revokeByIncident('incident:S04', { at: LATER, reason: 'incidente de segurança', actor: 'operador', role: 'incident-operator' });
  assert.equal(naoAprovado(ledger.authorizePublication({ authorizationId: 'auth-1', gateInput, at: LATER })), 'authorization_revoked');
});

test('S05 consumo repetido é replay', () => {
  const ledger = ledgerCom();
  assert.equal(ledger.authorizePublication({ authorizationId: 'auth-1', gateInput, at: AT }).allowed, true);
  assert.equal(naoAprovado(ledger.authorizePublication({ authorizationId: 'auth-1', gateInput, at: AT })), 'authorization_replayed');
});

test('S06 mudança de contexto nega sem consumir', () => {
  const ledger = ledgerCom();
  assert.equal(naoAprovado(ledger.authorizePublication({ authorizationId: 'auth-1', gateInput: { ...gateInput, destination: 'memory-only' }, at: AT })), 'authorization_destination_mismatch');
  assert.equal(ledger.get('auth-1').state, 'active');
});

test('S07 aprovação pendente (sem parecer) nega no gate e mantém a autorização', () => {
  const ledger = ledgerCom();
  const semParecer = { ...gateInput, authorization: { ...authorization, reviewer: undefined } };
  assert.equal(naoAprovado(ledger.authorizePublication({ authorizationId: 'auth-1', gateInput: semParecer, at: AT })), 'reviewer_missing');
  assert.equal(ledger.get('auth-1').state, 'active');
});

test('S08 falha durante operação autorizada não vira aprovação', () => {
  const ledger = ledgerCom();
  const comIncidente = { ...gateInput, authorization: { ...authorization, incidentRef: 'incident:S08' } };
  assert.equal(naoAprovado(ledger.authorizePublication({ authorizationId: 'auth-1', gateInput: comIncidente, at: AT })), 'authorization_incident');
  assert.equal(ledger.get('auth-1').state, 'active');
});

test('S09 reutilização após incidente é negada', () => {
  const ledger = ledgerCom({ incidentRef: 'incident:S09' });
  ledger.revokeByIncident('incident:S09', { at: LATER, reason: 'incidente', actor: 'operador', role: 'incident-operator' });
  assert.equal(naoAprovado(ledger.authorizePublication({ authorizationId: 'auth-1', gateInput, at: LATER })), 'authorization_revoked');
  assert.equal(ledger.get('auth-1').state, 'revoked');
});
