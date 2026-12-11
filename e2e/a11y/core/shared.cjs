'use strict';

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

module.exports = { isObject, isNonEmptyString, isSafeToken, pseudonymizeRequestId, pseudonymizeRequestIds };
