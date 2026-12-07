/* C.O.D.E. — sanitização de texto para relatórios/evidências (FASE 12).
   Regra: nenhum artefato gerado pelo C.O.D.E. pode conter e-mail completo,
   senha ou token. Este módulo é puro (sem rede/arquivo) para ser auditável
   pelos testes em e2e/security/security.test.mjs. */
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
    const out = {};
    let count = 0;
    for (const [key, item] of Object.entries(v)) {
      if (count >= maxItems) { out['…'] = '[items-truncated]'; break; }
      count += 1;
      if (SENSITIVE_KEY.test(key) || SENSITIVE_KEY_PART.test(key)) out[key] = '[REDACTED]';
      else out[key] = walk(item, depth + 1);
    }
    return out;
  }

  return walk(value, 0);
}

module.exports = { sanitizeText, sanitizeValue };
