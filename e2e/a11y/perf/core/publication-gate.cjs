'use strict';

/* C.O.D.E. PERF Alpha-01 — gate de publicação mínimo.
 *
 * Publicar um record PERF exige, de forma verificável:
 *   sanitização válida para o destino
 *   → artefato idêntico ao valor sanitizado
 *   → revisão independente (reviewer aprovado)
 *   → autorização final do proprietário (owner aprovado)
 *   → validade temporal e digest coincidente.
 * Qualquer condição ausente ou divergente nega (fail-closed). Testes verdes ou
 * sanitização bem-sucedida NÃO são autorização.
 *
 * A matriz de classificação do A11Y não é reproduzida aqui: o vocabulário de
 * policy compartilhado ainda não possui entrada de performance. Quando a
 * policy de performance for registrada, o gate passa a reutilizá-la.
 */

const crypto = require('node:crypto');
const { isObject, isNonEmptyString } = require('./shared.cjs');
const { isSanitizedForDestination } = require('../../../helpers/api.cjs').sanitize;

const ROLES = Object.freeze({ REVIEWER: 'reviewer', OWNER: 'owner' });
/* Enquanto não existe policy de performance registrada, só os destinos mais
   restritos do vocabulário compartilhado são aceitos (fail-closed). */
const PERF_DESTINATIONS = Object.freeze(['memory-only', 'local-private']);
const APPROVED = Symbol('publication-approved');

class PublicationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'PublicationError';
    this.code = code;
  }
}

function deny(reason) {
  return Object.freeze({ allowed: false, reason });
}

/* Serialização canônica: chaves de objeto ordenadas, para que a mesma
   estrutura semântica produza o mesmo digest independente da ordem de inserção.
   A ordem de arrays é preservada (é significativa). */
function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (isObject(value)) {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = canonicalize(value[key]);
    return out;
  }
  return value;
}

function canonicalStringify(value) {
  return JSON.stringify(canonicalize(value));
}

function artifactDigestOf(value) {
  return crypto.createHash('sha256').update(canonicalStringify(value)).digest('hex');
}

function validReviewer(reviewer) {
  return isObject(reviewer)
    && isNonEmptyString(reviewer.id)
    && reviewer.role === ROLES.REVIEWER
    && reviewer.opinion === 'approved'
    && isNonEmptyString(reviewer.reviewedAt)
    && !Number.isNaN(Date.parse(reviewer.reviewedAt));
}

function validOwner(owner) {
  return isObject(owner)
    && isNonEmptyString(owner.id)
    && owner.role === ROLES.OWNER
    && owner.decision === 'approved'
    && isNonEmptyString(owner.decidedAt)
    && !Number.isNaN(Date.parse(owner.decidedAt));
}

function isRejected(value) {
  return typeof value === 'string' && /^(rejected|rejeitado)$/i.test(value);
}

function isConflict(value) {
  return typeof value === 'string' && /^(conflict|conflito|em conflito)$/i.test(value);
}

function authorizationProblem(authorization, artifactDigest, now) {
  if (!isObject(authorization)) return 'not_authorized';
  if (authorization.artifactDigest !== `sha256:${artifactDigest}`) return 'authorization_artifact_mismatch';
  if (isNonEmptyString(authorization.revokedAt)) return 'authorization_revoked';
  if (isNonEmptyString(authorization.incidentRef)) return 'authorization_incident';
  if (!isNonEmptyString(authorization.expiresAt) || Number.isNaN(Date.parse(authorization.expiresAt))) {
    return 'authorization_expiry_missing';
  }
  if (Date.parse(authorization.expiresAt) <= Number(now)) return 'authorization_expired';
  if (isObject(authorization.reviewer) && isRejected(authorization.reviewer.opinion)) return 'reviewer_rejected';
  if (isObject(authorization.reviewer) && isConflict(authorization.reviewer.opinion)) return 'conflict';
  if (!validReviewer(authorization.reviewer)) return 'reviewer_missing';
  if (isObject(authorization.owner) && isRejected(authorization.owner.decision)) return 'owner_rejected';
  if (isObject(authorization.owner) && isConflict(authorization.owner.decision)) return 'conflict';
  if (!validOwner(authorization.owner)) return 'owner_missing';
  if (authorization.reviewer.id === authorization.owner.id) return 'reviewer_not_independent';
  if (Date.parse(authorization.reviewer.reviewedAt) > Date.parse(authorization.owner.decidedAt)) return 'decision_order_invalid';
  if (Date.parse(authorization.expiresAt) <= Date.parse(authorization.owner.decidedAt)) return 'authorization_expiry_invalid';
  return null;
}

function evaluatePublication({
  artifact,
  sanitized,
  authorization,
  destination,
  now = Date.now(),
} = {}) {
  if (!isNonEmptyString(destination)) return deny('destination_missing');
  if (!PERF_DESTINATIONS.includes(destination)) return deny('destination_not_allowed');
  if (artifact === undefined || artifact === null) return deny('artifact_missing');
  if (!isSanitizedForDestination(sanitized)) return deny('not_sanitized');
  if (!isObject(sanitized.value) || canonicalStringify(artifact) !== canonicalStringify(sanitized.value)) {
    return deny('artifact_mismatch');
  }

  const digest = artifactDigestOf(sanitized.value);
  const problema = authorizationProblem(authorization, digest, now);
  if (problema) return deny(problema);

  const approval = {
    allowed: true,
    reason: null,
    destination,
    trail: Object.freeze({
      artifactDigest: `sha256:${digest}`,
      destination,
      validations: Object.freeze(['sanitization', 'artifact-identity', 'review', 'authorization']),
      reviewer: Object.freeze({
        id: authorization.reviewer.id,
        role: ROLES.REVIEWER,
        opinion: authorization.reviewer.opinion,
        reviewedAt: authorization.reviewer.reviewedAt,
      }),
      owner: Object.freeze({
        id: authorization.owner.id,
        role: ROLES.OWNER,
        decision: authorization.owner.decision,
        decidedAt: authorization.owner.decidedAt,
      }),
      decidedAt: authorization.owner.decidedAt,
    }),
  };
  Object.defineProperty(approval, APPROVED, { value: true, enumerable: false });
  return Object.freeze(approval);
}

function isPublicationApproved(value) {
  return Boolean(isObject(value) && value.allowed === true && value[APPROVED] === true);
}

module.exports = {
  ROLES,
  PERF_DESTINATIONS,
  PublicationError,
  evaluatePublication,
  isPublicationApproved,
  canonicalStringify,
  artifactDigestOf,
};
