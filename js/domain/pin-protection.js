/* LIVRO-CAIXA · js/domain/pin-protection.js — regras e criptografia da Proteção local.
   Sem DOM ou armazenamento. Web Crypto API; importável em Node para testes. */

export const PIN_HASH_ALGORITHM = 'PBKDF2-SHA256';
export const PIN_HASH_VERSION = 2;
export const PIN_HASH_ITERATIONS = 600000;
const MIN_ITERATIONS = 100000;
const MAX_ITERATIONS = 2000000;
const SALT_BYTES = 16;
const HASH_BYTES = 32;

function bytesToHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(value) {
  if (typeof value !== 'string' || !/^(?:[0-9a-f]{2})+$/i.test(value)) {
    throw new TypeError('Valor hexadecimal inválido.');
  }
  return Uint8Array.from(value.match(/../g), byte => Number.parseInt(byte, 16));
}

function equalHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return difference === 0;
}

function resolveCrypto(provider) {
  const api = provider || globalThis.crypto;
  if (!api?.subtle || typeof api.getRandomValues !== 'function') {
    throw new Error('Web Crypto API indisponível neste ambiente.');
  }
  return api;
}

async function derivePbkdf2(pin, salt, iterations, cryptoApi) {
  const key = await cryptoApi.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(pin)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await cryptoApi.subtle.deriveBits({
    name: 'PBKDF2',
    hash: 'SHA-256',
    salt,
    iterations
  }, key, HASH_BYTES * 8);
  return bytesToHex(new Uint8Array(bits));
}

async function legacySha256(pin, cryptoApi) {
  const digest = await cryptoApi.subtle.digest('SHA-256', new TextEncoder().encode(String(pin)));
  return bytesToHex(new Uint8Array(digest));
}

export async function createPinRecord(pin, options = {}) {
  const cryptoApi = resolveCrypto(options.crypto);
  const iterations = options.iterations ?? PIN_HASH_ITERATIONS;
  if (!Number.isInteger(iterations) || iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) {
    throw new RangeError('Número de iterações PBKDF2 fora dos limites permitidos.');
  }
  const salt = cryptoApi.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derivePbkdf2(pin, salt, iterations, cryptoApi);
  return {
    version: PIN_HASH_VERSION,
    algorithm: PIN_HASH_ALGORITHM,
    iterations,
    salt: bytesToHex(salt),
    hash
  };
}

export async function verifyPinRecord(pin, record, options = {}) {
  const cryptoApi = resolveCrypto(options.crypto);
  const classification = classifyPinRecord(JSON.stringify(record));
  if (!classification.valid) return { valid: false, needsRehash: false, upgradedRecord: null };

  if (classification.format === 'legacy-sha256') {
    const valid = equalHex(await legacySha256(pin, cryptoApi), record.hash.toLowerCase());
    if (!valid) return { valid: false, needsRehash: false, upgradedRecord: null };
    const upgradedRecord = await createPinRecord(pin, { crypto: cryptoApi });
    return { valid: true, needsRehash: true, upgradedRecord };
  }

  const salt = hexToBytes(record.salt);
  const actual = await derivePbkdf2(pin, salt, record.iterations, cryptoApi);
  return {
    valid: equalHex(actual, record.hash.toLowerCase()),
    needsRehash: false,
    upgradedRecord: null
  };
}

// Classifica registros legados e PBKDF2 sem tratar corrupção como ausência.
export function classifyPinRecord(raw) {
  if (raw === null) return { exists: false, valid: false, error: 'no_record', record: null };
  let record;
  try { record = JSON.parse(raw); } catch (err) {
    return { exists: true, valid: false, error: 'parse_error', record: null };
  }
  if (record === null) return { exists: true, valid: false, error: 'json_null', record: null };
  if (typeof record !== 'object' || Array.isArray(record)) {
    return { exists: true, valid: false, error: 'json_type_invalid', record: null };
  }

  const hash = record.hash;
  if (record.version === PIN_HASH_VERSION && record.algorithm === PIN_HASH_ALGORITHM) {
    const validIterations = Number.isInteger(record.iterations)
      && record.iterations >= MIN_ITERATIONS
      && record.iterations <= MAX_ITERATIONS;
    const validSalt = typeof record.salt === 'string' && /^[0-9a-f]{32}$/i.test(record.salt);
    const validHash = typeof hash === 'string' && /^[0-9a-f]{64}$/i.test(hash);
    if (!validIterations || !validSalt || !validHash) {
      return { exists: true, valid: false, error: 'pbkdf2_record_invalid', record };
    }
    return { exists: true, valid: true, error: null, format: 'pbkdf2', record };
  }

  // Formato anterior: SHA-256(pin), sem salt individual.
  if (record.version == null && record.algorithm == null
      && typeof hash === 'string' && /^[0-9a-f]{64}$/i.test(hash)) {
    return { exists: true, valid: true, error: null, format: 'legacy-sha256', record };
  }
  return { exists: true, valid: false, error: 'hash_missing_or_invalid', record };
}

// Decide o bloqueio a partir dos parâmetros resolvidos.
export function evaluateLock(params) {
  const { recordResult, lockOnOpen, graceMs, lastPinActivity, now } = params;
  if (!recordResult.exists) {
    // Sem PIN cadastrado não há o que bloquear; o app permanece acessível.
    return { locked: false, reason: 'no_record', pinUnlocked: true };
  }
  if (!recordResult.valid) {
    return { locked: true, reason: 'invalid_record', pinUnlocked: false };
  }
  if (graceMs > 0 && typeof lastPinActivity === 'number' && lastPinActivity > 0
      && typeof now === 'number' && now >= lastPinActivity
      && (now - lastPinActivity) < graceMs) {
    return { locked: false, reason: 'within_grace_period', pinUnlocked: true };
  }
  return { locked: true, reason: 'needs_unlock', pinUnlocked: false };
}

if (typeof window !== 'undefined') {
  window.PinProtection = {
    classifyPinRecord,
    evaluateLock,
    createPinRecord,
    verifyPinRecord,
    PIN_HASH_ALGORITHM,
    PIN_HASH_VERSION,
    PIN_HASH_ITERATIONS
  };
}
