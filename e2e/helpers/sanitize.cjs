/* C.O.D.E. — sanitização de texto para relatórios/evidências (FASE 12).
   Regra: nenhum artefato gerado pelo C.O.D.E. pode conter e-mail completo,
   senha ou token. Este módulo é puro (sem rede/arquivo) para ser auditável
   pelos testes em e2e/livro-caixa/security/security.test.mjs. */
'use strict';

function maskEmailLike(m) {
  const at = m.indexOf('@');
  const local = m.slice(0, at);
  const keep = local.slice(0, Math.min(8, Math.max(3, local.length - 6)));
  return `${keep}***${m.slice(at)}`;
}

function sanitizeText(text) {
  let t = String(text == null ? '' : text);
  /* e-mails → local mascarado + domínio preservado */
  t = t.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, maskEmailLike);
  /* pares chave=valor sensíveis → valor oculto */
  t = t.replace(
    /(password|senha|idtoken|accesstoken|refreshtoken|apikey|authorization)(["']?\s*[:=]\s*["']?)[^"'\s,;&)]+/gi,
    '$1$2***'
  );
  /* trechos longos tipo token/senha (base64url, hex) → prefixo…sufixo */
  t = t.replace(/\b[A-Za-z0-9_-]{30,}\b/g, (m) => `${m.slice(0, 6)}…${m.slice(-4)}`);
  return t;
}

const SENSITIVE_KEY = /^(password|senha|passwd|secret|token|access_?token|refresh_?token|id_?token|api_?key|apikey|authorization|cookie|set-cookie|session|credential|private_?key|client_?secret)$/i;
const SENSITIVE_KEY_PART = /(token|secret|password|senha|credential|authorization|cookie|session|api[-_]?key|private)/i;

function sanitizeValue(value, options = {}) {
  const maxDepth = options.maxDepth ?? 6;
  const maxString = options.maxString ?? 500;
  const maxItems = options.maxItems ?? 50;
  const seen = new WeakSet();

  function walk(v, depth) {
    if (v === null || v === undefined) return v;
    if (typeof v === 'string') {
      const t = sanitizeText(v);
      return t.length > maxString ? `${t.slice(0, maxString)}…[truncated]` : t;
    }
    if (typeof v === 'number' || typeof v === 'boolean') return v;
    if (typeof v === 'bigint') return String(v);
    if (typeof v === 'function' || typeof v === 'symbol') return '[omitted]';
    if (depth >= maxDepth) return '[depth-limit]';
    if (Buffer.isBuffer(v)) return { type: 'Buffer', bytes: v.length };
    if (seen.has(v)) return '[circular]';
    seen.add(v);
    if (Array.isArray(v)) return v.slice(0, maxItems).map((item) => walk(item, depth + 1));
    if (v instanceof Error) return { name: v.name, message: walk(v.message, depth + 1) };
    let keys;
    try { keys = Object.keys(v); } catch { return '[unreadable]'; }
    const out = {};
    let count = 0;
    for (const key of keys) {
      if (count >= maxItems) { setOwn(out, '…', '[items-truncated]'); break; }
      count += 1;
      let item;
      try { item = v[key]; } catch { setOwn(out, key, '[unreadable]'); continue; }
      const matchKey = normalizeKeyForMatch(key);
      if (SENSITIVE_KEY.test(matchKey) || SENSITIVE_KEY_PART.test(matchKey)) setOwn(out, key, '[REDACTED]');
      else setOwn(out, key, walk(item, depth + 1));
    }
    return out;
  }

  return walk(value, 0);
}

const POLICY_FIELDS = ['purpose', 'destination', 'classification', 'policyVersion'];
const SANITIZED = Symbol('sanitized-for-destination');
const BLOCKED = Symbol('blocked');

function normalizeKeyForMatch(key) {
  return String(key).normalize('NFKC').replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '');
}

function setOwn(target, key, value) {
  Object.defineProperty(target, key, { value, enumerable: true, writable: true, configurable: true });
}

function safeKey(key, index) {
  return /^[A-Za-z0-9_.-]{1,64}$/.test(key) ? key : `field_${index}`;
}

function policyString(value, maxString) {
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      url.username = '';
      url.password = '';
      url.search = '';
      url.hash = '';
      return url.origin + url.pathname;
    } catch {
      return BLOCKED;
    }
  }
  const text = sanitizeText(value);
  return text.length > maxString ? BLOCKED : text;
}

function policyWalk(value, limits, depth, seen) {
  if (value === null || value === undefined) return value;
  if (depth >= limits.maxDepth) return BLOCKED;
  if (typeof value === 'string') return policyString(value, limits.maxString);
  if (typeof value === 'number') return Number.isFinite(value) ? value : BLOCKED;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'bigint') return String(value);
  if (typeof value === 'function' || typeof value === 'symbol') return BLOCKED;
  if (Buffer.isBuffer(value)) return value.length > limits.maxItems * 64 ? BLOCKED : { type: 'Buffer', bytes: value.length };
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? BLOCKED : value.toISOString();
  if (seen.has(value)) return BLOCKED;
  seen.add(value);
  if (value instanceof Error) {
    const name = policyString(value.name || 'Error', limits.maxString);
    return name === BLOCKED ? BLOCKED : { name, message: '[REDACTED]' };
  }
  if (Array.isArray(value)) {
    if (value.length > limits.maxItems) return BLOCKED;
    const out = [];
    for (const item of value) {
      const walked = policyWalk(item, limits, depth + 1, seen);
      if (walked === BLOCKED) return BLOCKED;
      out.push(walked);
    }
    return out;
  }
  let keys;
  try { keys = Object.keys(value); } catch { return BLOCKED; }
  if (keys.length > limits.maxItems) return BLOCKED;
  const out = {};
  for (let index = 0; index < keys.length; index += 1) {
    const key = keys[index];
    const target = safeKey(key, index);
    let item;
    try { item = value[key]; } catch { return BLOCKED; }
    const matchKey = normalizeKeyForMatch(key);
    if (SENSITIVE_KEY.test(matchKey) || SENSITIVE_KEY_PART.test(matchKey)) { setOwn(out, target, '[REDACTED]'); continue; }
    const walked = policyWalk(item, limits, depth + 1, seen);
    if (walked === BLOCKED) return BLOCKED;
    setOwn(out, target, walked);
  }
  return out;
}

function blockedResult(policy, reason) {
  return Object.freeze({
    blocked: true, reason,
    classification: null,
    destination: typeof policy.destination === 'string' ? policy.destination : null,
    purpose: typeof policy.purpose === 'string' ? policy.purpose : null,
    policyVersion: typeof policy.policyVersion === 'string' ? policy.policyVersion : null,
    value: null,
  });
}

function sanitizeForDestination(value, policy = {}) {
  for (const field of POLICY_FIELDS) {
    if (typeof policy[field] !== 'string' || policy[field].trim() === '') {
      throw new Error(`sanitizeForDestination requires ${field}`);
    }
  }
  if (!/^C[0-5]$/.test(policy.classification)) return blockedResult(policy, 'invalid_classification');
  if (policy.classification === 'C5') return blockedResult(policy, 'unclassified');
  const walked = policyWalk(value, { maxDepth: 6, maxString: 500, maxItems: 50 }, 0, new WeakSet());
  if (walked === BLOCKED) return blockedResult(policy, 'limit_cycle_or_unsupported_type');
  return Object.freeze({
    blocked: false, reason: null,
    classification: policy.classification,
    destination: policy.destination,
    purpose: policy.purpose,
    policyVersion: policy.policyVersion,
    value: walked,
    [SANITIZED]: true,
  });
}

function isSanitizedForDestination(result) {
  return Boolean(result && result[SANITIZED] === true && result.blocked === false);
}

module.exports = { sanitizeText, sanitizeValue, sanitizeForDestination, isSanitizedForDestination };
