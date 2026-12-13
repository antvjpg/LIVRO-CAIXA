/* C.O.D.E. — sanitização de texto para relatórios/evidências (FASE 12).
   Regra: nenhum artefato gerado pelo C.O.D.E. pode conter e-mail completo,
   senha ou token. Este módulo é puro (sem rede/arquivo) para ser auditável
   pelos testes em e2e/livro-caixa/security/security.test.mjs.
   Fronteira (F02, 13/12/2026): a redação é por FORMA do valor e NOME da chave,
   não por semântica. Valores opacos em texto livre sob chaves benignas são
   preservados por desenho (não é um DLP semântico); a fronteira é fixada por
   e2e/a11y/tests/fuzz.test.cjs e e2e/a11y/tests/sanitize-value.test.cjs. */
'use strict';

const { CLASSES, DESTINATIONS, PURPOSES, DESTINATION_POLICY, isSupportedPolicyVersion, capabilityPolicyDecision, capabilityOutputType } = require('./policy-vocabulary.cjs');

function maskEmailLike(m) {
  /* F13: o local inteiro é mascarado; só o domínio é preservado para diagnóstico. */
  const at = m.lastIndexOf('@');
  return `***${m.slice(at)}`;
}

const SENSITIVE_FIELD_NAMES = [
  'client-secret', 'client_secret', 'proxy-authorization', 'refresh-token', 'refresh_token',
  'access-token', 'access_token', 'session-token', 'session_token', 'session-id', 'session_id',
  'private-key', 'private_key', 'set-cookie', 'x-api-key', 'x_api_key', 'id-token', 'id_token',
  'idtoken', 'accesstoken', 'refreshtoken', 'api-key', 'api_key', 'apikey', 'password', 'senha',
  'passwd', 'authorization', 'credential', 'secret', 'session', 'cookie', 'token',
].join('|');

function sanitizeText(text) {
  let t = String(text == null ? '' : text);
  t = t.replace(/\u001B\][^\u0007]*(?:\u0007|\u001B\\)/g, '');
  t = t.replace(/\u001B\[[0-?]*[ -/]*[@-~]/g, '');
  /* blocos PEM de chave privada inteiros */
  t = t.replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g, '[REDACTED:private-key]');
  /* e-mails → local mascarado + domínio preservado */
  t = t.replace(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu, maskEmailLike);
  /* esquemas de autorização com credencial opaca */
  t = t.replace(/\b((?:proxy-)?authorization\s*[:=]\s*)(basic|digest|negotiate|ntlm)\s+[^\s,;]+/gi, '$1[REDACTED]');
  /* Bearer antes da regra chave=valor. */
  t = t.replace(/\b(bearer)\s+[^\s,;&)]+/gi, '$1 ***');
  /* pares chave=valor sensíveis → valor oculto, inclusive valores citados com espaços. */
  const key = `(?:${SENSITIVE_FIELD_NAMES})`;
  const separator = `(["']?\\s*[:=]\\s*)`;
  t = t.replace(new RegExp(`\\b(${key})${separator}"(?:\\\\.|[^"\\\\])*"`, 'gi'), '$1$2"***"');
  t = t.replace(new RegExp(`\\b(${key})${separator}'(?:\\\\.|[^'\\\\])*'`, 'gi'), "$1$2'***'");
  t = t.replace(new RegExp(`\\b(${key})${separator}[^"'\\s,;&)]+`, 'gi'), '$1$2***');
  /* atribuições com separador codificado (URL/HTML) */
  t = t.replace(/\b(password|senha|token|secret|api_?key|authorization|session|credential)(%3D|%3A|&#0*61;|&#x0*3d;)[^&\s]+/gi, '$1$2[REDACTED]');
  /* JWT, chaves Google/Firebase */
  t = t.replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, 'eyJ…[jwt]');
  t = t.replace(/\bAIza[0-9A-Za-z_-]{30,}\b/g, 'AIza…[key]');
  t = t.replace(/\bya29\.[0-9A-Za-z_-]{10,}\b/g, 'ya29…[oauth]');
  /* credenciais de provedores conhecidos */
  t = t.replace(/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, '[REDACTED:aws-key]');
  t = t.replace(/\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g, '[REDACTED:github-token]');
  t = t.replace(/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, '[REDACTED:slack-token]');
  t = t.replace(/\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{10,}\b/g, '[REDACTED:stripe-key]');
  /* CPF formatado e cartão em grupos de 4 */
  t = t.replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, '***.***.***-**');
  t = t.replace(/\b\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{4}\b/g, '**** **** **** ****');
  /* Base64 padrão é tratado como opaco; nunca é decodificado aqui. */
  t = t.replace(/\b[A-Za-z0-9+/]{30,}={0,2}/g, (m) => `${m.slice(0, 6)}…[base64]`);
  /* trechos longos tipo token/senha (base64url, hex) → prefixo…sufixo */
  const uuid = String.raw`[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}`;
  const safeUuid = new RegExp(`^(?:[a-z]+-)?${uuid}$`, 'i');
  t = t.replace(/\b[A-Za-z0-9_-]{30,}\b/g, (m) => safeUuid.test(m) ? m : `${m.slice(0, 6)}…${m.slice(-4)}`);
  /* bytes de controle (NUL, CR/LF extra etc.), preservando \n e \t */
  t = t.replace(/[\u0000-\u0008\u000B\u000C\u000D\u000E-\u001F\u007F]/g, '');
  return t;
}

const SENSITIVE_KEY = /^(password|senha|passwd|secret|token|access_?token|refresh_?token|id_?token|api_?key|apikey|x-api-key|authorization|proxy-authorization|cookie|set-cookie|session|session_?id|session_?ref|session_?token|credential|private_?key|client_?secret)$/i;
const SENSITIVE_KEY_PART = /(token|secret|password|senha|credential|authorization|cookie|session|api[-_]?key|private)/i;

function truncateUnicode(text, maxString) {
  const chars = Array.from(text);
  return chars.length > maxString ? `${chars.slice(0, maxString).join('')}…[truncated]` : text;
}

function uniqueKeyName(out, key, index) {
  const clean = String(key).slice(0, 100);
  let candidate = clean || `field_${index}`;
  let suffix = 0;
  while (Object.prototype.hasOwnProperty.call(out, candidate)) {
    suffix += 1;
    candidate = `field_${index}_${suffix}`;
  }
  return candidate;
}

function sanitizeValue(value, options = {}) {
  const maxDepth = options.maxDepth ?? 6;
  const maxString = options.maxString ?? 500;
  const maxItems = options.maxItems ?? 50;
  const seen = new WeakSet();

  function walk(v, depth) {
    if (v === null || v === undefined) return v;
    if (typeof v === 'string') {
      const t = sanitizeText(v);
      return truncateUnicode(t, maxString);
    }
    if (typeof v === 'number' || typeof v === 'boolean') return v;
    if (typeof v === 'bigint') return String(v);
    if (typeof v === 'function' || typeof v === 'symbol') return '[omitted]';
    if (depth >= maxDepth) return '[depth-limit]';
    if (Buffer.isBuffer(v)) return { type: 'Buffer', bytes: v.length };
    if (seen.has(v)) return '[circular]';
    seen.add(v);
    try {
      if (Array.isArray(v)) return v.slice(0, maxItems).map((item) => walk(item, depth + 1));
      if (v instanceof Error) return { name: v.name, message: walk(v.message, depth + 1) };
      if (v instanceof Date) return Number.isNaN(v.getTime()) ? '[invalid-date]' : v.toISOString();
      if (v instanceof Map) {
        const out = {};
        let count = 0;
        for (const [key, item] of v) {
          if (count >= maxItems) { setOwn(out, '…', '[items-truncated]'); break; }
          count += 1;
          const rawKey = String(key);
          const matchKey = normalizeKeyForMatch(rawKey);
          let keyName = sanitizeText(rawKey).slice(0, 100) || `field_${count}`;
          let suffix = 0;
          while (Object.prototype.hasOwnProperty.call(out, keyName)) {
            suffix += 1;
            keyName = `field_${count}_${suffix}`;
          }
          if (SENSITIVE_KEY.test(matchKey) || SENSITIVE_KEY_PART.test(matchKey)) setOwn(out, keyName, '[REDACTED]');
          else setOwn(out, keyName, walk(item, depth + 1));
        }
        return out;
      }
      if (v instanceof Set) {
        const values = [...v];
        const out = values.slice(0, maxItems).map((item) => walk(item, depth + 1));
        if (values.length > maxItems) out.push('[items-truncated]');
        return out;
      }
      let keys;
      try { keys = Object.keys(v); } catch { return '[unreadable]'; }
      const out = {};
      let count = 0;
      for (const key of keys) {
        if (count >= maxItems) { setOwn(out, '…', '[items-truncated]'); break; }
        count += 1;
        const keyName = uniqueKeyName(out, sanitizeText(String(key)), count);
        let item;
        try { item = v[key]; } catch { setOwn(out, keyName, '[unreadable]'); continue; }
        const matchKey = normalizeKeyForMatch(key);
        if (SENSITIVE_KEY.test(matchKey) || SENSITIVE_KEY_PART.test(matchKey)) setOwn(out, keyName, '[REDACTED]');
        else setOwn(out, keyName, walk(item, depth + 1));
      }
      return out;
    } finally {
      seen.delete(v);
    }
  }

  return walk(value, 0);
}

const POLICY_FIELDS = ['capability', 'purpose', 'destination', 'classification', 'policyVersion'];
const SANITIZED = Symbol('sanitized-for-destination');
const BLOCKED = Symbol('blocked');

function normalizeKeyForMatch(key) {
  return String(key).normalize('NFKC').replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '');
}

function setOwn(target, key, value) {
  Object.defineProperty(target, key, { value, enumerable: true, writable: true, configurable: true });
}

function safeKey(key, index, used) {
  const original = String(key);
  const valid = /^[A-Za-z0-9_.-]{1,64}$/.test(original);
  let target = valid ? original : `field_${index}`;
  let suffix = 0;
  while (used.has(target)) {
    suffix += 1;
    target = `field_${index}_${suffix}`;
  }
  used.add(target);
  return target;
}

function policyString(value, maxString) {
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      url.username = '';
      url.password = '';
      url.search = '';
      url.hash = '';
      return sanitizeText(url.origin + url.pathname);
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
  if (value instanceof Map || value instanceof Set) return BLOCKED;
  if (seen.has(value)) return BLOCKED;
  seen.add(value);
  try {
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
    const usedTargets = new Set();
    for (let index = 0; index < keys.length; index += 1) {
      const key = keys[index];
      const target = safeKey(key, index, usedTargets);
      let item;
      try { item = value[key]; } catch { return BLOCKED; }
      const matchKey = normalizeKeyForMatch(key);
      if (SENSITIVE_KEY.test(matchKey) || SENSITIVE_KEY_PART.test(matchKey)) { setOwn(out, target, '[REDACTED]'); continue; }
      const walked = policyWalk(item, limits, depth + 1, seen);
      if (walked === BLOCKED) return BLOCKED;
      setOwn(out, target, walked);
    }
    return out;
  } finally {
    seen.delete(value);
  }
}

function blockedResult(policy, reason, destinationDecision = null) {
  return Object.freeze({
    blocked: true, reason,
    classification: null,
    capability: typeof policy.capability === 'string' ? policy.capability : null,
    destination: typeof policy.destination === 'string' ? policy.destination : null,
    purpose: typeof policy.purpose === 'string' ? policy.purpose : null,
    policyVersion: typeof policy.policyVersion === 'string' ? policy.policyVersion : null,
    destinationDecision,
    value: null,
  });
}

function sanitizeForDestination(value, policy = {}) {
  for (const field of POLICY_FIELDS) {
    if (typeof policy[field] !== 'string' || policy[field].trim() === '') {
      throw new Error(`sanitizeForDestination requires ${field}`);
    }
  }
  if (!PURPOSES.includes(policy.purpose)) throw new Error(`sanitizeForDestination requires a supported purpose: ${policy.purpose}`);
  if (!DESTINATIONS.includes(policy.destination)) throw new Error(`sanitizeForDestination requires a supported destination: ${policy.destination}`);
  if (!isSupportedPolicyVersion(policy.policyVersion)) throw new Error(`sanitizeForDestination requires a supported policyVersion: ${policy.policyVersion}`);
  if (!CLASSES.includes(policy.classification)) return blockedResult(policy, 'invalid_classification');
  if (policy.classification === 'C5') return blockedResult(policy, 'unclassified');
  const capabilityDecision = capabilityPolicyDecision(policy);
  if (!capabilityDecision.allowed) return blockedResult(policy, capabilityDecision.reason);
  const outputType = capabilityOutputType(policy.capability, policy.purpose);
  if (!outputType) return blockedResult(policy, 'output_type_not_allowed');
  if (policy.outputType !== undefined && policy.outputType !== outputType) return blockedResult(policy, 'output_type_mismatch');
  const classDestination = DESTINATION_POLICY[policy.classification][policy.destination];
  if (classDestination === 'denied') return blockedResult(policy, 'destination_not_allowed', classDestination);
  const walked = policyWalk(value, { maxDepth: 6, maxString: 500, maxItems: 50 }, 0, new WeakSet());
  if (walked === BLOCKED) return blockedResult(policy, 'limit_cycle_or_unsupported_type');
  return Object.freeze({
    blocked: false, reason: null,
    capability: policy.capability,
    classification: policy.classification,
    destination: policy.destination,
    purpose: policy.purpose,
    outputType,
    policyVersion: policy.policyVersion,
    destinationDecision: classDestination,
    value: walked,
    [SANITIZED]: true,
  });
}

function isSanitizedForDestination(result) {
  return Boolean(result && result[SANITIZED] === true && result.blocked === false && result.destinationDecision !== 'denied' && typeof result.capability === 'string' && typeof result.outputType === 'string');
}

/* Contrato central de chave sensível, reutilizado por outros helpers
   (ex.: e2e/helpers/identity.cjs) para não manter listas divergentes. */
function isSensitiveKey(key) {
  const k = normalizeKeyForMatch(key);
  return SENSITIVE_KEY.test(k) || SENSITIVE_KEY_PART.test(k);
}

module.exports = { sanitizeText, sanitizeValue, sanitizeForDestination, isSanitizedForDestination, isSensitiveKey };
