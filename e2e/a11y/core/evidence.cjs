'use strict';

const crypto = require('node:crypto');
const path = require('node:path');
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

function normalizeArtifactPath(value) {
  const unified = String(value).replace(/\\/g, '/');
  const normalized = path.posix.normalize(unified).replace(/^\.\//, '');
  if (normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized) || normalized === '..' || normalized.startsWith('../')) {
    return path.posix.basename(normalized);
  }
  return normalized;
}

function createArtifactRef({ path: artifactPath, bytes }) {
  if (!isNonEmptyString(artifactPath)) throw new EvidenceError('invalid_path', 'artifact path must be a non-empty string');
  const normalized = normalizeArtifactPath(artifactPath);
  const ref = Object.freeze({
    id: `artifact:${sha256Hex(Buffer.from(normalized, 'utf8')).slice(0, 16)}`,
    name: path.posix.basename(normalized),
  });
  if (bytes === undefined) {
    return Object.freeze({ path: normalized, ref, bytes: null, digest: null });
  }
  const buffer = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes), 'utf8');
  return Object.freeze({
    path: normalized,
    ref,
    bytes: buffer.length,
    digest: Object.freeze({ algorithm: 'sha256', value: sha256Hex(buffer) }),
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
  EvidenceError,
  sha256Hex,
  createArtifactRef,
  classifyEvidence,
};
