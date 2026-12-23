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
const { isObject, isNonEmptyString, isSafeToken, isUtcInstant } = require('./shared.cjs');
const { isSanitizedForDestination } = require('../../helpers/api.cjs').sanitize;
const { policyRegistryEntry, capabilityOutputType, CLASSES } = require('../../helpers/api.cjs').policyVocabulary;
const { isSupportedContractVersion, isSupportedSchemaVersion, isSupportedPolicyVersion } = require('./versions.cjs');
const { CLASS_RANK, DESTINATIONS, PURPOSES, classifyValue, evaluatePurposeDestination } = require('./classification.cjs');

const PUBLIC_CLASS = 'C0';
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

/* Serialização canônica: chaves de objeto ordenadas, para que a mesma
   estrutura semântica produza o mesmo digest independente da ordem de inserção.
   A ordem de arrays é preservada (é significativa).
   Injetividade (A11Y-05): cada valor aceito tem uma única codificação. Valores
   que o JSON colapsaria (`undefined`, funções/símbolos, buracos de array,
   números não finitos, objetos com protótipo estranho ou ciclos) são recusados
   em vez de virarem `{}`, `null` ou uma chave ausente. `__proto__` é gravado com
   `defineProperty` como chave própria, sem alterar o protótipo do acumulador. */
function canonicalize(value, seen = new Set()) {
  if (value === null) return null;
  const type = typeof value;
  if (type === 'string' || type === 'boolean') return value;
  if (type === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('non-finite number');
    return value === 0 ? 0 : value;
  }
  if (type !== 'object') throw new TypeError(`unsupported type: ${type}`);
  if (seen.has(value)) throw new TypeError('circular reference');
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      const out = [];
      for (let index = 0; index < value.length; index += 1) {
        if (!(index in value)) throw new TypeError('array hole');
        out.push(canonicalize(value[index], seen));
      }
      return out;
    }
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) throw new TypeError('non-plain object');
    const out = Object.create(null);
    for (const key of Object.keys(value).sort()) {
      Object.defineProperty(out, key, {
        value: canonicalize(value[key], seen), enumerable: true, writable: true, configurable: true,
      });
    }
    return out;
  } finally {
    seen.delete(value);
  }
}

function canonicalStringify(value) {
  return JSON.stringify(canonicalize(value));
}

function digestOf(value) {
  return crypto.createHash('sha256').update(canonicalStringify(value)).digest('hex');
}

function validReviewer(reviewer) {
  return isObject(reviewer)
    && isNonEmptyString(reviewer.id)
    && reviewer.role === ROLES.REVIEWER
    && reviewer.opinion === 'approved'
    && isUtcInstant(reviewer.reviewedAt);
}

function validOwner(owner) {
  return isObject(owner)
    && isNonEmptyString(owner.id)
    && owner.role === ROLES.OWNER
    && owner.decision === 'approved'
    && isUtcInstant(owner.decidedAt);
}

function isRejected(value) {
  return typeof value === 'string' && /^(rejected|rejeitado)$/i.test(value);
}

function isConflict(value) {
  return typeof value === 'string' && /^(conflict|conflito|em conflito)$/i.test(value);
}

function authorizationProblem(authorization, {
  destination, policyVersion, capability, purpose, classification, artifactDigest,
  contractVersion, schemaVersion, audience, now = Date.now(),
} = {}) {
  if (!isObject(authorization)) return 'not_authorized';
  /* F06: um relógio inválido não pode desativar as comparações temporais. */
  if (!Number.isFinite(Number(now))) return 'authorization_now_invalid';
  if (authorization.policyVersion !== policyVersion || authorization.destination !== destination) return 'not_authorized';
  if (authorization.capability !== capability) return 'authorization_capability_mismatch';
  if (authorization.purpose !== purpose) return 'authorization_purpose_mismatch';
  if (authorization.classification !== classification) return 'authorization_classification_mismatch';
  if (authorization.artifactDigest !== artifactDigest) return 'authorization_artifact_mismatch';
  if (contractVersion != null && contractVersion !== '' && authorization.contractVersion !== contractVersion) return 'authorization_contract_mismatch';
  if (schemaVersion != null && schemaVersion !== '' && authorization.schemaVersion !== schemaVersion) return 'authorization_schema_mismatch';
  if (authorization.audience !== undefined && !isNonEmptyString(authorization.audience)) return 'authorization_audience_invalid';
  if (audience !== undefined && authorization.audience !== audience) return 'authorization_audience_mismatch';
  /* F06: só null/undefined significam ausente; '' , 0 ou objeto são inválidos, não ignorados. */
  if (authorization.revokedAt !== undefined && authorization.revokedAt !== null) return 'authorization_revoked';
  if (authorization.incidentRef !== undefined && authorization.incidentRef !== null) return 'authorization_incident';
  if (!isNonEmptyString(authorization.expiresAt) || Number.isNaN(Date.parse(authorization.expiresAt))) return 'authorization_expiry_missing';
  if (Date.parse(authorization.expiresAt) <= Number(now)) return 'authorization_expired';
  if (isObject(authorization.reviewer) && isRejected(authorization.reviewer.opinion)) return 'reviewer_rejected';
  if (isObject(authorization.reviewer) && isConflict(authorization.reviewer.opinion)) return 'conflict';
  if (!validReviewer(authorization.reviewer)) return 'reviewer_missing';
  if (isObject(authorization.owner) && isRejected(authorization.owner.decision)) return 'owner_rejected';
  if (isObject(authorization.owner) && isConflict(authorization.owner.decision)) return 'conflict';
  if (!validOwner(authorization.owner)) return 'owner_missing';
  /* F06: aprovação datada no futuro não pode valer no presente. */
  if (Date.parse(authorization.reviewer.reviewedAt) > Number(now)) return 'reviewer_time_in_future';
  if (Date.parse(authorization.owner.decidedAt) > Number(now)) return 'owner_time_in_future';
  if (authorization.reviewer.id === authorization.owner.id) return 'reviewer_not_independent';
  if (Date.parse(authorization.reviewer.reviewedAt) > Date.parse(authorization.owner.decidedAt)) return 'decision_order_invalid';
  if (Date.parse(authorization.expiresAt) <= Date.parse(authorization.owner.decidedAt)) return 'authorization_expiry_invalid';
  return null;
}

function buildTrail({
  artifact, artifactDigest, classification, computedClassification, destination,
  purposeDestination, capability, policyVersion, purpose, contractVersion, schemaVersion, authorization, outputType,
}) {
  const ruleIds = [...new Set(computedClassification.entries.map((entry) => entry.ruleId).filter(Boolean))].slice(0, 50);
  return Object.freeze({
    artifactId: isNonEmptyString(artifact.artifactId) ? artifact.artifactId : `artifact:${artifactDigest.slice(0, 16)}`,
    artifactDigest: `sha256:${artifactDigest}`,
    classification,
    computedClassification: computedClassification.classification,
    classificationContext: Object.freeze({ capability, purpose, destination }),
    destinationDecision: purposeDestination.decision,
    classDestinationDecision: purposeDestination.classDecision,
    purposeDestinationDecision: purposeDestination.matrixDecision,
    conditionalRequirements: purposeDestination.requirements,
    ruleIds: Object.freeze(ruleIds),
    purpose: isNonEmptyString(purpose) ? purpose : null,
    outputType: isNonEmptyString(outputType) ? outputType : null,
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
  capability,
  now = Date.now(),
} = {}) {
  if (!CLASSES.includes(classification)) {
    throw new PublicationError('invalid_classification', `unknown classification: ${String(classification)}`);
  }
  if (!isNonEmptyString(policyVersion)) return deny('policy_version_missing');
  if (!isSupportedPolicyVersion(policyVersion)) return deny('policy_version_unknown');
  const registryEntry = policyRegistryEntry(policyVersion);
  if (!registryEntry || registryEntry.status !== 'active') return deny('policy_registry_unavailable');
  if (!isNonEmptyString(destination)) return deny('destination_missing');
  if (artifact === undefined || artifact === null) return deny('artifact_missing');
  if (!isSanitizedForDestination(sanitized)) return deny('not_sanitized');
  if (sanitized.classification !== classification) return deny('classification_mismatch');
  if (sanitized.destination !== destination) return deny('destination_mismatch');
  if (!isDeepStrictEqual(artifact, sanitized.value)) return deny('artifact_mismatch');
  if (sanitized.policyVersion !== policyVersion) return deny('sanitized_policy_version_mismatch');
  if (sanitized.purpose !== purpose) return deny('purpose_mismatch');
  if (contractVersion == null && isObject(artifact) && artifact.contractVersion != null) contractVersion = artifact.contractVersion;
  if (schemaVersion == null && isObject(artifact) && artifact.schemaVersion != null) schemaVersion = artifact.schemaVersion;
  if (contractVersion != null && contractVersion !== '' && !isSupportedContractVersion(contractVersion)) return deny('contract_version_unknown');
  if (schemaVersion != null && schemaVersion !== '' && !isSupportedSchemaVersion(schemaVersion)) return deny('schema_version_unknown');
  if (isObject(artifact) && artifact.contractVersion !== undefined && artifact.contractVersion !== contractVersion) return deny('contract_version_mismatch');
  if (isObject(artifact) && artifact.schemaVersion !== undefined && artifact.schemaVersion !== schemaVersion) return deny('schema_version_mismatch');

  if (!isNonEmptyString(purpose)) return deny('purpose_missing');
  if (!PURPOSES.includes(purpose)) return deny('purpose_unknown');
  if (!DESTINATIONS.includes(destination)) return deny('destination_unknown');
  if (!isSafeToken(capability)) return deny('capability_invalid');
  if (sanitized.capability !== capability) return deny('capability_mismatch');
  const expectedOutputType = capabilityOutputType(capability, purpose);
  if (!expectedOutputType) return deny('output_type_not_allowed');
  if (sanitized.outputType !== expectedOutputType) return deny('output_type_mismatch');

  let computedClassification;
  try {
    computedClassification = classifyValue(sanitized.value, {
      capability,
      purpose,
      destination,
    });
  } catch {
    return deny('classification_context_invalid');
  }
  if (CLASS_RANK[classification] < CLASS_RANK[computedClassification.classification]) return deny('classification_understated');
  if (computedClassification.classification === 'C4' || computedClassification.classification === 'C5') return deny('secret_or_unclassified');
  const purposeDestination = evaluatePurposeDestination({ purpose, destination, classification, capability });
  if (purposeDestination.capabilityDecision && !purposeDestination.capabilityDecision.allowed) {
    return deny(purposeDestination.capabilityDecision.reason);
  }
  if (purposeDestination.decision === 'denied') return deny('destination_not_allowed');

  let artifactDigest;
  try {
    artifactDigest = digestOf(sanitized.value);
  } catch {
    return deny('artifact_unserializable');
  }

  const problema = authorizationProblem(authorization, {
    destination,
    policyVersion,
    capability,
    purpose,
    classification,
    artifactDigest: `sha256:${artifactDigest}`,
    contractVersion,
    schemaVersion,
    audience: isObject(artifact) ? artifact.audience : undefined,
    now,
  });
  if (problema) return deny(problema);

  if (purposeDestination.decision === 'conditional') {
    const proven = new Set(['publication-gate-B6-C16', 'reviewer', 'owner']);
    if (classification === PUBLIC_CLASS) proven.add('classification-C0');
    if (computedClassification.classification === classification) proven.add('classification');
    if (isSanitizedForDestination(sanitized)) proven.add('sanitization');
    if (contractVersion && schemaVersion && isSupportedContractVersion(contractVersion) && isSupportedSchemaVersion(schemaVersion)) proven.add('schema');
    const missing = purposeDestination.requirements.filter((requirement) => !proven.has(requirement));
    if (missing.length) return deny('conditional_gate_not_implemented');
  }

  const approval = {
    allowed: true,
    reason: null,
    destination,
    classification,
    policyVersion,
    trail: buildTrail({
      artifact, artifactDigest, classification, computedClassification, destination,
      purposeDestination, capability, policyVersion, purpose, contractVersion, schemaVersion, authorization, outputType: expectedOutputType,
    }),
  };
  Object.defineProperty(approval, APPROVED, { value: true, enumerable: false });
  return Object.freeze(approval);
}

function isPublicationApproved(value) {
  return Boolean(isObject(value) && value.allowed === true && value[APPROVED] === true);
}

module.exports = { PUBLIC_CLASS, CLASSES, ROLES, PublicationError, evaluatePublication, isPublicationApproved, canonicalStringify };
