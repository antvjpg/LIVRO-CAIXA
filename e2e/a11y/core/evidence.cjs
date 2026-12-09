'use strict';

const crypto = require('node:crypto');
const { isNonEmptyString } = require('./shared.cjs');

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

function createArtifactRef({ path: artifactPath, bytes, mediaType } = {}) {
  if (!isNonEmptyString(artifactPath)) throw new EvidenceError('invalid_path', 'artifact path must be a non-empty string');
  const buffer = bytes === undefined ? null : Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes), 'utf8');
  const digest = buffer === null ? null : Object.freeze({ algorithm: 'sha256', value: sha256Hex(buffer) });
  const artifactId = buffer === null ? `artifact:${crypto.randomUUID()}` : `artifact:${sha256Hex(buffer).slice(0, 16)}`;
  return Object.freeze({
    artifactId,
    mediaType: isNonEmptyString(mediaType) ? mediaType : null,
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
  return Object.freeze({ artifactId: ref.artifactId, digest: digest === null ? null : Object.freeze({ algorithm: 'sha256', value: digest.value }) });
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
  EvidenceError,
  sha256Hex,
  createArtifactRef,
  toExportableArtifactRef,
  classifyEvidence,
};
