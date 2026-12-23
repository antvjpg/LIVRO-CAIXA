'use strict';

const crypto = require('node:crypto');
const { isNonEmptyString } = require('./shared.cjs');
const { CLASSES, DESTINATIONS, PURPOSES, isSupportedPolicyVersion } = require('../../helpers/api.cjs').policyVocabulary;
const { isSupportedSchemaVersion } = require('./versions.cjs');

const ARTIFACT_METADATA_FIELDS = Object.freeze([
  'mediaType', 'schemaVersion', 'classification', 'purpose', 'destination',
  'policyVersion', 'createdAt', 'expiresAt',
]);
const ARTIFACT_MEDIA_TYPES = Object.freeze(['application/json']);
const MAX_METADATA_LENGTH = 128;

const EVIDENCE_STATES = Object.freeze([
  'PRESENTE E VERIFICÁVEL',
  'PRESENTE, INTEGRIDADE NÃO VERIFICADA',
  'DECLARADO, NÃO LOCALIZADO',
  'INCOMPLETO',
  'NÃO VERIFICADO',
  'EM CONFLITO',
]);

const REPRODUCIBILITY_STATES = Object.freeze(['REPRODUZIDO', 'NÃO REPRODUZIDO', 'NÃO TENTADO']);

class EvidenceError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'EvidenceError';
    this.code = code;
  }
}

function sha256Hex(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

function validInstant(value) {
  return isNonEmptyString(value)
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    && !Number.isNaN(Date.parse(value));
}

function artifactMetadata({ mediaType, schemaVersion, classification, purpose, destination, policyVersion, createdAt, expiresAt } = {}) {
  const out = {};
  if (mediaType !== undefined) {
    const normalized = typeof mediaType === 'string' ? mediaType.toLowerCase() : '';
    if (!isNonEmptyString(mediaType) || mediaType.length > MAX_METADATA_LENGTH
      || !/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/i.test(mediaType)
      || !ARTIFACT_MEDIA_TYPES.includes(normalized)) {
      throw new EvidenceError('invalid_media_type', 'mediaType is not in the approved vocabulary');
    }
    out.mediaType = normalized;
  }
  if (schemaVersion !== undefined) {
    if (!isNonEmptyString(schemaVersion) || schemaVersion.length > MAX_METADATA_LENGTH || !isSupportedSchemaVersion(schemaVersion)) {
      throw new EvidenceError('invalid_schema_version', 'schemaVersion is not supported');
    }
    out.schemaVersion = schemaVersion;
  }
  if (classification !== undefined) {
    if (!CLASSES.includes(classification)) throw new EvidenceError('invalid_classification', 'classification must be C0-C5');
    out.classification = classification;
  }
  if (purpose !== undefined) {
    if (!PURPOSES.includes(purpose)) throw new EvidenceError('invalid_purpose', 'purpose is not supported');
    out.purpose = purpose;
  }
  if (destination !== undefined) {
    if (!DESTINATIONS.includes(destination)) throw new EvidenceError('invalid_destination', 'destination is not supported');
    out.destination = destination;
  }
  if (policyVersion !== undefined) {
    if (!isSupportedPolicyVersion(policyVersion)) throw new EvidenceError('invalid_policy_version', 'policyVersion is not supported');
    out.policyVersion = policyVersion;
  }
  for (const [field, value] of [['createdAt', createdAt], ['expiresAt', expiresAt]]) {
    if (value === undefined) continue;
    if (!validInstant(value)) throw new EvidenceError(`invalid_${field}`, `${field} must be an ISO instant`);
    out[field] = value;
  }
  if (out.createdAt && out.expiresAt && Date.parse(out.expiresAt) <= Date.parse(out.createdAt)) {
    throw new EvidenceError('invalid_expiry', 'expiresAt must be after createdAt');
  }
  return Object.freeze(out);
}

function createArtifactRef({ path: artifactPath, bytes, mediaType, schemaVersion, classification, purpose, destination, policyVersion, createdAt, expiresAt } = {}) {
  if (!isNonEmptyString(artifactPath)) throw new EvidenceError('invalid_path', 'artifact path must be a non-empty string');
  const buffer = bytes === undefined ? null : Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes), 'utf8');
  const digest = buffer === null ? null : Object.freeze({ algorithm: 'sha256', value: sha256Hex(buffer) });
  const artifactId = buffer === null ? `artifact:${crypto.randomUUID()}` : `artifact:${sha256Hex(buffer).slice(0, 16)}`;
  const metadata = artifactMetadata({ mediaType, schemaVersion, classification, purpose, destination, policyVersion, createdAt, expiresAt });
  return Object.freeze({
    artifactId,
    ...metadata,
    bytes: buffer === null ? null : buffer.length,
    digest,
  });
}

const ARTIFACT_ID = /^artifact:(?:[0-9a-f]{16}|[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;
const SHA256 = /^[0-9a-f]{64}$/;

function validDigest(digest) {
  return digest === null || Boolean(
    digest && digest.algorithm === 'sha256' && typeof digest.value === 'string' && SHA256.test(digest.value)
  );
}

function toExportableArtifactRef(ref) {
  if (ref === null || typeof ref !== 'object' || !isNonEmptyString(ref.artifactId)) {
    throw new EvidenceError('invalid_ref', 'artifact ref must carry an artifactId');
  }
  if (!ARTIFACT_ID.test(ref.artifactId)) throw new EvidenceError('invalid_artifact_id', 'artifactId must be opaque');
  const digest = ref.digest ?? null;
  if (!validDigest(digest)) throw new EvidenceError('invalid_digest', 'digest must be sha256 or null');
  const metadata = artifactMetadata(ref);
  return Object.freeze({
    artifactId: ref.artifactId,
    ...metadata,
    digest: digest === null ? null : Object.freeze({ algorithm: 'sha256', value: digest.value }),
  });
}

function classifyEvidence({
  present = 'unknown',
  integrity = 'unknown',
  completeness = 'unknown',
  reproduced = 'not-attempted',
} = {}) {
  if (![true, false, 'unknown'].includes(present)) throw new EvidenceError('invalid_present', 'present must be true|false|unknown');
  if (!['verified', 'unverified', 'mismatch', 'unknown'].includes(integrity)) throw new EvidenceError('invalid_integrity', 'integrity must be verified|unverified|mismatch|unknown');
  if (!['complete', 'partial', 'unknown'].includes(completeness)) throw new EvidenceError('invalid_completeness', 'completeness must be complete|partial|unknown');
  if (![true, false, 'not-attempted'].includes(reproduced)) throw new EvidenceError('invalid_reproduced', 'reproduced must be true|false|not-attempted');

  let state;
  if (present === false) state = 'DECLARADO, NÃO LOCALIZADO';
  else if (present === 'unknown') state = 'NÃO VERIFICADO';
  else if (integrity === 'mismatch') state = 'EM CONFLITO';
  else if (completeness === 'partial') state = 'INCOMPLETO';
  else if (integrity === 'verified') state = 'PRESENTE E VERIFICÁVEL';
  else state = 'PRESENTE, INTEGRIDADE NÃO VERIFICADA';

  const reproducibility = reproduced === true ? 'REPRODUZIDO' : reproduced === false ? 'NÃO REPRODUZIDO' : 'NÃO TENTADO';
  return Object.freeze({ state, reproducibility });
}

module.exports = {
  EVIDENCE_STATES,
  REPRODUCIBILITY_STATES,
  ARTIFACT_METADATA_FIELDS,
  ARTIFACT_MEDIA_TYPES,
  MAX_METADATA_LENGTH,
  EvidenceError,
  sha256Hex,
  createArtifactRef,
  toExportableArtifactRef,
  classifyEvidence,
};
