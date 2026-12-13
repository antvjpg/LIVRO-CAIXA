'use strict';

/* C.O.D.E. PERF Alpha-01 — primitivas compartilhadas do contrato.
 *
 * Mesmo vocabulário de segurança do A11Y: requestId nunca aparece cru em
 * resultado, erro ou record; é pseudonimizado com HMAC-SHA256 e salt aleatório
 * por processo (mapa reverso em memória, nunca persistido).
 */

const crypto = require('node:crypto');

const REQUEST_ID_SALT = crypto.randomBytes(32);
const emittedRequestIds = new Map();
const knownPseudonyms = new Set();

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/* Token seguro: começa com letra e só usa caracteres operacionais. */
const SAFE_TOKEN = /^[A-Za-z][A-Za-z0-9_.:-]{0,63}$/;

function isSafeToken(value) {
  return typeof value === 'string' && SAFE_TOKEN.test(value.trim());
}

const SHA256_HEX = /^[0-9a-f]{64}$/;
const OPAQUE_REF = /^ref:[0-9a-f]{16}$/;
const UTC_DAY = /^\d{4}-\d{2}-\d{2}$/;

/* Instante ISO aceito no contrato de evidência: data UTC ou com offset. */
function isUtcInstant(value) {
  return isNonEmptyString(value)
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    && !Number.isNaN(Date.parse(value));
}

/* Classificação semântica de um valor de campo: nunca inventa um tipo. */
function valueKind(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'object') return 'object';
  return typeof value;
}

function pseudonymizeRequestId(value) {
  if (!isNonEmptyString(value)) return null;
  if (emittedRequestIds.has(value)) return emittedRequestIds.get(value);
  if (knownPseudonyms.has(value)) return value;
  const pseudonym = `req_${crypto.createHmac('sha256', REQUEST_ID_SALT).update(value).digest('hex').slice(0, 20)}`;
  if (knownPseudonyms.has(pseudonym)) throw new Error('request_id_pseudonym_collision');
  emittedRequestIds.set(value, pseudonym);
  knownPseudonyms.add(pseudonym);
  return pseudonym;
}

function pseudonymizeRequestIdValue(value) {
  if (Array.isArray(value)) return value.map(pseudonymizeRequestIdValue);
  if (isObject(value)) return pseudonymizeRequestIds(value);
  return pseudonymizeRequestId(value);
}

function pseudonymizeRequestIds(value) {
  if (Array.isArray(value)) return value.map(pseudonymizeRequestIds);
  if (!isObject(value)) return value;
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    out[key] = /request_?ids?$/i.test(key) ? pseudonymizeRequestIdValue(item) : pseudonymizeRequestIds(item);
  }
  return out;
}

module.exports = {
  isObject, isNonEmptyString, isSafeToken, isUtcInstant, valueKind,
  SHA256_HEX, OPAQUE_REF, UTC_DAY,
  pseudonymizeRequestId, pseudonymizeRequestIds,
};
