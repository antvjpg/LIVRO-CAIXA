'use strict';

/* B6/C05/C10 aprovado em 10/12/2026: nesta versão só artefatos estruturados
   derivados podem ser coletados/persistidos. O MIME declarado não é prova:
   o conteúdo JSON é parseado, classificado recursivamente, limitado,
   sanitizado estruturalmente e só então liberado. Qualquer ambiguidade nega. */

const { classifyValue, CLASS_RANK } = require('../a11y/core/classification.cjs');
const { sanitizeForDestination } = require('./sanitize.cjs');
const { MAX_ARTIFACT_BYTES } = require('./retention.cjs');
const { POLICY_VERSION } = require('./policy-vocabulary.cjs');

const COLLECTABLE_MEDIA_TYPES = Object.freeze(['application/json']);
const DENIED_MEDIA_PATTERN = /^(?:image|video|audio|font)\/|html|xml|zip|gzip|octet-stream|trace|har|multipart/i;
const DENIED_NAME_PATTERN = /\.(?:png|jpe?g|webp|gif|bmp|svg|webm|mp4|mov|zip|gz|tar|trace|har|html?|mht|mhtml)$/i;
/* Estado operacional e sessão QA (storageState com tokens) nunca são artefato coletável. */
const DENIED_STATE_NAME_PATTERN = /(?:^|\/)(?:\.state|qa-session|qa-summary)(?:\/|\.|$)/i;
const ARTIFACT_CONTEXT = Object.freeze({ capability: 'collectAccessibility', purpose: 'report', destination: 'local-private' });
const ARTIFACT_SANITIZE_POLICY = Object.freeze({ capability: 'collectAccessibility', purpose: 'report', destination: 'local-private', policyVersion: POLICY_VERSION });

function normalizeMediaType(value) {
  return String(value || '').toLowerCase().split(';')[0].trim();
}

function isCollectableArtifact(artifact) {
  if (artifact === null || typeof artifact !== 'object' || Array.isArray(artifact)) return false;
  const mediaType = normalizeMediaType(artifact.contentType || artifact.mediaType);
  const name = String(artifact.name || artifact.path || '');
  if (DENIED_MEDIA_PATTERN.test(mediaType)) return false;
  if (DENIED_NAME_PATTERN.test(name)) return false;
  if (DENIED_STATE_NAME_PATTERN.test(name)) return false;
  if (mediaType === 'application/json' || mediaType.endsWith('+json')) return true;
  return COLLECTABLE_MEDIA_TYPES.includes(mediaType);
}

function denied(reason, classification = null) {
  return Object.freeze({ ok: false, reason, classification, value: null });
}

function parseBody(body) {
  if (body !== null && typeof body === 'object' && !Array.isArray(body)) return { ok: true, value: body };
  if (typeof body !== 'string') return { ok: false, reason: 'body_not_json' };
  try {
    return { ok: true, value: JSON.parse(body) };
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }
}

function validateCollectableArtifact(artifact, options = {}) {
  if (!isCollectableArtifact(artifact)) return denied('artifact_type_denied');
  const parsed = parseBody(artifact.body);
  if (!parsed.ok) return denied(parsed.reason);

  let serialized;
  try {
    serialized = JSON.stringify(parsed.value);
  } catch {
    return denied('artifact_not_serializable');
  }
  if (serialized === undefined) return denied('artifact_not_serializable');
  const maxBytes = options.maxBytes ?? MAX_ARTIFACT_BYTES;
  if (Buffer.byteLength(serialized, 'utf8') > maxBytes) return denied('artifact_too_large');

  let classified;
  try {
    classified = classifyValue(parsed.value, ARTIFACT_CONTEXT, { maxDepth: 6, maxItems: 50 });
  } catch {
    return denied('artifact_classification_failed');
  }
  if (classified.classification === 'C4' || classified.classification === 'C5') {
    return denied('artifact_classification_denied', classified.classification);
  }
  if (CLASS_RANK[classified.classification] > CLASS_RANK.C2) {
    return denied('artifact_classification_exceeded', classified.classification);
  }

  const sanitized = sanitizeForDestination(parsed.value, {
    ...ARTIFACT_SANITIZE_POLICY,
    classification: classified.classification,
  });
  if (sanitized.blocked) return denied(`sanitization_${sanitized.reason}`, classified.classification);

  return Object.freeze({
    ok: true,
    reason: null,
    classification: classified.classification,
    mediaType: normalizeMediaType(artifact.contentType || artifact.mediaType),
    value: sanitized.value,
  });
}

module.exports = {
  COLLECTABLE_MEDIA_TYPES,
  DENIED_MEDIA_PATTERN,
  DENIED_NAME_PATTERN,
  DENIED_STATE_NAME_PATTERN,
  ARTIFACT_CONTEXT,
  normalizeMediaType,
  isCollectableArtifact,
  validateCollectableArtifact,
};
