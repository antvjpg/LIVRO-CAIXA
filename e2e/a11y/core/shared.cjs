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

function setOwn(target, key, value) {
  Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true });
}

function pseudonymizeRequestIds(value) {
  if (Array.isArray(value)) return value.map(pseudonymizeRequestIds);
  if (!isObject(value)) return value;
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    setOwn(out, key, /request_?ids?$/i.test(key) ? pseudonymizeRequestIdValue(item) : pseudonymizeRequestIds(item));
  }
  return out;
}

/* F01: redação textual do requestId original em mensagens/stacks. O mapa só
 * contém IDs já pseudonimizados; cada substituição exige comprimento mínimo
 * para não corromper trechos curtos (ex.: 'r') que coincidam com um ID. */
const MIN_TEXT_REQUEST_ID = 8;

function pseudonymizeRequestIdText(text) {
  if (typeof text !== 'string' || text === '') return text;
  const entries = [...emittedRequestIds.entries()]
    .filter(([raw]) => raw.length >= MIN_TEXT_REQUEST_ID)
    .sort((a, b) => b[0].length - a[0].length);
  if (!entries.length) return text;
  const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\function pseudonymizeRequestIdText(text) {
  if (typeof text !== 'string' || text === '') return text;
  let out = text;
  for (const [raw, pseudonym] of emittedRequestIds) {
    if (raw.length < MIN_TEXT_REQUEST_ID) continue;
    if (out.includes(raw)) out = out.split(raw).join(pseudonym);
  }
  return out;
}');
  const pattern = new RegExp(entries.map(([raw]) => escapeRegex(raw)).join('|'), 'g');
  const replacements = new Map(entries);
  return text.replace(pattern, (raw) => replacements.get(raw));
}

/* Mesma redação aplicada recursivamente a dados de diagnóstico brutos
 * (strings, arrays, objetos e Error) antes da sanitização. */
function pseudonymizeRequestIdTextDeep(value, seen = new WeakSet()) {
  if (typeof value === 'string') return pseudonymizeRequestIdText(value);
  if (value instanceof Error) {
    return { name: value.name, message: pseudonymizeRequestIdText(value.message) };
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) return '[circular]';
    seen.add(value);
    return value.map((item) => pseudonymizeRequestIdTextDeep(item, seen));
  }
  if (isObject(value)) {
    if (seen.has(value)) return '[circular]';
    seen.add(value);
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = pseudonymizeRequestIdTextDeep(item, seen);
    return out;
  }
  return value;
}

module.exports = {
  isObject, isNonEmptyString, isSafeToken, isUtcInstant, valueKind,
  SHA256_HEX, OPAQUE_REF, UTC_DAY,
  pseudonymizeRequestId, pseudonymizeRequestIds, pseudonymizeRequestIdText, pseudonymizeRequestIdTextDeep,
};
