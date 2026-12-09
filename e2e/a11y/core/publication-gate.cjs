'use strict';

/* B6/Q9/C16 — gate de publicação.
 *
 * Publicar exige, em ordem e de forma verificável:
 *   classificação e sanitização válidas (C0 público)
 *   → revisão independente (reviewer, parecer)
 *   → autorização final do proprietário (owner, decisão)
 *   → trilha mínima de aprovação.
 * Qualquer condição ausente ou divergente nega (fail-closed). Testes verdes ou
 * sanitização bem-sucedida NÃO são autorização.
 */

const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { isObject, isNonEmptyString } = require('./shared.cjs');
const { isSanitizedForDestination } = require('../../helpers/sanitize.cjs');
const { isSupportedContractVersion, isSupportedSchemaVersion, isSupportedPolicyVersion } = require('./versions.cjs');

const PUBLIC_CLASS = 'C0';
const CLASSES = Object.freeze(['C0', 'C1', 'C2', 'C3', 'C4', 'C5']);
const ROLES = Object.freeze({ REVIEWER: 'reviewer', OWNER: 'owner' });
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

function digestOf(value) {
  return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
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

function authorizationProblem(authorization, { destination, policyVersion } = {}) {
  if (!isObject(authorization)) return 'not_authorized';
  if (authorization.policyVersion !== policyVersion || authorization.destination !== destination) return 'not_authorized';
  if (isObject(authorization.reviewer) && authorization.reviewer.opinion === 'rejected') return 'reviewer_rejected';
  if (isObject(authorization.reviewer) && ['conflict', 'EM CONFLITO'].includes(authorization.reviewer.opinion)) return 'conflict';
  if (!validReviewer(authorization.reviewer)) return 'reviewer_missing';
  if (isObject(authorization.owner) && authorization.owner.decision === 'rejected') return 'owner_rejected';
  if (isObject(authorization.owner) && ['conflict', 'EM CONFLITO'].includes(authorization.owner.decision)) return 'conflict';
  if (!validOwner(authorization.owner)) return 'owner_missing';
  if (authorization.reviewer.id === authorization.owner.id) return 'reviewer_not_independent';
  if (Date.parse(authorization.reviewer.reviewedAt) > Date.parse(authorization.owner.decidedAt)) return 'decision_order_invalid';
  return null;
}

function buildTrail({
  artifact, artifactDigest, classification, destination, policyVersion,
  purpose, contractVersion, schemaVersion, authorization,
}) {
  return Object.freeze({
    artifactId: isNonEmptyString(artifact.artifactId) ? artifact.artifactId : `artifact:${artifactDigest.slice(0, 16)}`,
    artifactDigest: `sha256:${artifactDigest}`,
    classification,
    purpose: isNonEmptyString(purpose) ? purpose : null,
    destination,
    contractVersion: isNonEmptyString(contractVersion) ? contractVersion : null,
    schemaVersion: isNonEmptyString(schemaVersion) ? schemaVersion : null,
    policyVersion,
    validations: Object.freeze(['classification', 'sanitization', 'destination', 'review', 'authorization']),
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
  });
}

function evaluatePublication({
  artifact,
  sanitized,
  classification,
  destination,
  authorization,
  policyVersion,
  purpose,
  contractVersion,
  schemaVersion,
} = {}) {
  if (!CLASSES.includes(classification)) {
    throw new PublicationError('invalid_classification', `unknown classification: ${String(classification)}`);
  }
  if (!isNonEmptyString(policyVersion)) return deny('policy_version_missing');
  if (!isSupportedPolicyVersion(policyVersion)) return deny('policy_version_unknown');
  if (!isNonEmptyString(destination)) return deny('destination_missing');
  if (artifact === undefined || artifact === null) return deny('artifact_missing');
  if (!isSanitizedForDestination(sanitized)) return deny('not_sanitized');
  if (sanitized.classification !== classification) return deny('classification_mismatch');
  if (sanitized.destination !== destination) return deny('destination_mismatch');
  if (classification !== PUBLIC_CLASS) return deny('classification_not_public');
  if (!isDeepStrictEqual(artifact, sanitized.value)) return deny('artifact_mismatch');
  if (sanitized.policyVersion !== policyVersion) return deny('sanitized_policy_version_mismatch');
  if (sanitized.purpose !== purpose) return deny('purpose_mismatch');
  if (contractVersion == null && isObject(artifact) && artifact.contractVersion != null) contractVersion = artifact.contractVersion;
  if (schemaVersion == null && isObject(artifact) && artifact.schemaVersion != null) schemaVersion = artifact.schemaVersion;
  if (contractVersion != null && contractVersion !== '' && !isSupportedContractVersion(contractVersion)) return deny('contract_version_unknown');
  if (schemaVersion != null && schemaVersion !== '' && !isSupportedSchemaVersion(schemaVersion)) return deny('schema_version_unknown');
  if (isObject(artifact) && artifact.contractVersion !== undefined && artifact.contractVersion !== contractVersion) return deny('contract_version_mismatch');
  if (isObject(artifact) && artifact.schemaVersion !== undefined && artifact.schemaVersion !== schemaVersion) return deny('schema_version_mismatch');
  const problema = authorizationProblem(authorization, { destination, policyVersion });
  if (problema) return deny(problema);

  let artifactDigest;
  try {
    artifactDigest = digestOf(sanitized.value);
  } catch {
    return deny('artifact_unserializable');
  }

  const approval = {
    allowed: true,
    reason: null,
    destination,
    classification,
    policyVersion,
    trail: buildTrail({
      artifact, artifactDigest, classification, destination, policyVersion,
      purpose, contractVersion, schemaVersion, authorization,
    }),
  };
  Object.defineProperty(approval, APPROVED, { value: true, enumerable: false });
  return Object.freeze(approval);
}

function isPublicationApproved(value) {
  return Boolean(isObject(value) && value.allowed === true && value[APPROVED] === true);
}

module.exports = { PUBLIC_CLASS, CLASSES, ROLES, PublicationError, evaluatePublication, isPublicationApproved };
