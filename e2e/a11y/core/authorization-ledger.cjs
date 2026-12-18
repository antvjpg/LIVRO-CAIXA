'use strict';

/* B6/C16 (11/12/2026) — ciclo de vida da autorização de publicação.
 *
 * O gate (publication-gate.cjs) valida o CONTEÚDO da autorização no momento
 * do uso. Este ledger cobre o que o gate puro não pode representar: a
 * autorização nasce, é revisada/aprovada, expira, é revogada e só pode ser
 * consumida uma vez. A consulta ao estado atual acontece imediatamente antes
 * da liberação e o consumo é atômico (síncrono, sem await entre checagem e
 * marcação), impedindo reutilização (replay) e dupla aprovação concorrente.
 *
 * Reutiliza: isUtcInstant de core/shared.cjs e evaluatePublication/
 * isPublicationApproved de publication-gate.cjs. Não duplica regras do gate.
 */

const { isObject, isNonEmptyString, isUtcInstant } = require('./shared.cjs');
const { evaluatePublication, isPublicationApproved } = require('./publication-gate.cjs');

const AUTHORIZATION_STATES = Object.freeze(['active', 'consumed', 'revoked', 'expired']);

class AuthorizationLedgerError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'AuthorizationLedgerError';
    this.code = code;
  }
}

function requireInstant(at) {
  if (!isUtcInstant(at)) throw new AuthorizationLedgerError('invalid_at', 'at must be an ISO instant');
}

function requireId(id) {
  if (!isNonEmptyString(id) || id.length > 120) throw new AuthorizationLedgerError('invalid_id', 'authorization id must be a non-empty string');
}

/* Um ledger por processo; estado em memória, nunca persistido. */
function createAuthorizationLedger() {
  const entries = new Map();

  function view(entry, at) {
    const expired = entry.state === 'active' && Date.parse(entry.expiresAt) <= Date.parse(at);
    return Object.freeze({ ...entry, state: expired ? 'expired' : entry.state, effectiveState: expired ? 'expired' : entry.state });
  }

  function issue({
    id, capability, purpose, classification, destination, policyVersion,
    artifactDigest, contractVersion = null, schemaVersion = null, expiresAt, incidentRef = null, at,
    grantedBy = null,
  } = {}) {
    requireId(id);
    requireInstant(at);
    requireInstant(expiresAt);
    if (Date.parse(expiresAt) <= Date.parse(at)) throw new AuthorizationLedgerError('expired_at_issue', 'authorization must expire after issuance');
    if (entries.has(id)) throw new AuthorizationLedgerError('duplicate_authorization', `authorization already exists: ${id}`);
    for (const [field, value] of Object.entries({ capability, purpose, classification, destination, policyVersion, artifactDigest })) {
      if (!isNonEmptyString(value)) throw new AuthorizationLedgerError('invalid_field', `${field} is required`);
    }
    const entry = {
      id,
      state: 'active',
      capability,
      purpose,
      classification,
      destination,
      policyVersion,
      artifactDigest,
      contractVersion: contractVersion || null,
      schemaVersion: schemaVersion || null,
      incidentRef: incidentRef || null,
      grantedBy,
      issuedAt: at,
      expiresAt,
      consumedAt: null,
      revokedAt: null,
      revokeReason: null,
    };
    entries.set(id, entry);
    return view(entry, at);
  }

  function get(id, { at } = {}) {
    requireId(id);
    const entry = entries.get(id);
    if (!entry) return null;
    if (at === undefined) return Object.freeze({ ...entry });
    requireInstant(at);
    return view(entry, at);
  }

  /* Q12 decisão 3 (13/12/2026): revoga o owner ou o approver que concedeu;
   * revogação por incidente é feita pelo operador do incidente. */
  function requireRevokeActor(entry, { actor, role }) {
    if (!isNonEmptyString(actor) || !isNonEmptyString(role)) {
      throw new AuthorizationLedgerError('revoke_actor_required', 'revocation requires actor and role');
    }
    if (role === 'owner') return;
    if (role === 'approver' && entry.grantedBy === actor) return;
    throw new AuthorizationLedgerError('revoke_not_authorized', `role ${role} cannot revoke ${entry.id}`);
  }

  function doRevoke(entry, { at, reason, actor, role }) {
    if (entry.state === 'consumed') throw new AuthorizationLedgerError('already_consumed', 'consumed authorization cannot be revoked retroactively');
    if (entry.state === 'revoked') return Object.freeze({ ...entry });
    entries.set(entry.id, {
      ...entry, state: 'revoked', revokedAt: at, revokeReason: reason, revokedBy: Object.freeze({ actor, role }),
    });
    return Object.freeze({ ...entries.get(entry.id) });
  }

  function revoke(id, { at, reason, actor, role } = {}) {
    requireId(id);
    requireInstant(at);
    if (!isNonEmptyString(reason)) throw new AuthorizationLedgerError('missing_reason', 'revocation requires a reason');
    const entry = entries.get(id);
    if (!entry) throw new AuthorizationLedgerError('unknown_authorization', `unknown authorization: ${id}`);
    requireRevokeActor(entry, { actor, role });
    return doRevoke(entry, { at, reason, actor, role });
  }

  function revokeByIncident(incidentRef, { at, reason, actor, role } = {}) {
    requireInstant(at);
    if (!isNonEmptyString(incidentRef)) throw new AuthorizationLedgerError('invalid_incident', 'incidentRef is required');
    if (!isNonEmptyString(actor) || !['owner', 'incident-operator'].includes(role)) {
      throw new AuthorizationLedgerError('revoke_not_authorized', 'incident revocation requires the incident operator or the owner');
    }
    if (!isNonEmptyString(reason)) throw new AuthorizationLedgerError('missing_reason', 'revocation requires a reason');
    const revoked = [];
    for (const entry of entries.values()) {
      if (entry.incidentRef === incidentRef && entry.state === 'active') {
        revoked.push(doRevoke(entry, { at, reason, actor, role }));
      }
    }
    return Object.freeze(revoked);
  }

  /* Somente leitura: o gate consulta o estado ATUAL antes de liberar. */
  function check(id, { at, artifactDigest } = {}) {
    requireId(id);
    requireInstant(at);
    const entry = entries.get(id);
    if (!entry) return Object.freeze({ ok: false, reason: 'unknown_authorization' });
    const current = view(entry, at);
    if (current.effectiveState === 'revoked') return Object.freeze({ ok: false, reason: 'authorization_revoked' });
    if (current.effectiveState === 'consumed') return Object.freeze({ ok: false, reason: 'authorization_replayed' });
    if (current.effectiveState === 'expired') return Object.freeze({ ok: false, reason: 'authorization_expired' });
    if (artifactDigest !== undefined && entry.artifactDigest !== artifactDigest) {
      return Object.freeze({ ok: false, reason: 'authorization_artifact_mismatch' });
    }
    return Object.freeze({ ok: true, reason: null });
  }

  /* Consumo atômico: checa e marca sem qualquer ponto de suspensão. */
  function consume(id, { at, artifactDigest } = {}) {
    const status = check(id, { at, artifactDigest });
    if (!status.ok) throw new AuthorizationLedgerError(status.reason, `authorization cannot be consumed: ${status.reason}`);
    const entry = entries.get(id);
    entries.set(id, { ...entry, state: 'consumed', consumedAt: at });
    return Object.freeze({ ...entries.get(id) });
  }

  /* Campos que a entrada do ledger precisa compartilhar com o contexto do gate:
     uma autorização emitida para outro fluxo não pode liberar este. */
  const CONTEXT_FIELDS = Object.freeze(['capability', 'purpose', 'classification', 'destination', 'policyVersion']);

  /* Integração com o gate: consulta o ledger, confere o contexto, avalia o
     gate puro e só então consome. Nenhuma liberação ocorre se algo divergir. */
  function authorizePublication({ authorizationId, gateInput, at } = {}) {
    requireInstant(at);
    const entrada = entries.get(authorizationId);
    if (!entrada) return Object.freeze({ allowed: false, reason: 'unknown_authorization', approval: null });
    const pre = check(authorizationId, { at, artifactDigest: gateInput && gateInput.authorization && gateInput.authorization.artifactDigest });
    if (!pre.ok) return Object.freeze({ allowed: false, reason: pre.reason, approval: null });
    for (const campo of CONTEXT_FIELDS) {
      if (entrada[campo] !== (gateInput ? gateInput[campo] : undefined)) {
        return Object.freeze({ allowed: false, reason: `authorization_${campo}_mismatch`, approval: null });
      }
    }
    const approval = evaluatePublication({ ...gateInput, now: Date.parse(at) });
    if (!isPublicationApproved(approval)) {
      return Object.freeze({ allowed: false, reason: approval.reason || 'not_approved', approval });
    }
    consume(authorizationId, { at, artifactDigest: gateInput.authorization.artifactDigest });
    return Object.freeze({ allowed: true, reason: null, approval });
  }

  return Object.freeze({ issue, get, revoke, revokeByIncident, check, consume, authorizePublication });
}

module.exports = {
  AUTHORIZATION_STATES,
  AuthorizationLedgerError,
  createAuthorizationLedger,
};
