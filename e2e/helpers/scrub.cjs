'use strict';

/* C.O.D.E. — sanitização dos metadados persistidos (identidade e resumo).
   Nunca grava senha/token: o scrub é profundo e defensivo. */

const { isSensitiveKey, sanitizeText } = require('./sanitize.cjs');

const SENSITIVE_EXTRA = /^key$/i;

function scrub(value, keyName = '') {
  if (Array.isArray(value)) return value.map((item) => scrub(item, keyName));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (isSensitiveKey(k) || SENSITIVE_EXTRA.test(k)) continue;
      out[k] = scrub(v, k);
    }
    return out;
  }
  if (typeof value === 'string') return keyName === 'email' ? value : sanitizeText(value);
  return value;
}

module.exports = { scrub };
