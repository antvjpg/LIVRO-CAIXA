'use strict';

/* C.O.D.E. PERF Alpha-01 — schema de erro sanitizado.
 *
 * Allowlist de campos: kind, name, code, message, requestId, operation,
 * context, originalCause, secondary, stack e omitted. A causalidade é
 * preservada: originalCause nunca desaparece e operationError/cleanupError
 * permanecem independentes (composeErrors). Sanitizar nunca transforma falha
 * em sucesso.
 */

const { isObject, isSafeToken, pseudonymizeRequestId, pseudonymizeRequestIds, pseudonymizeRequestIdText, pseudonymizeRequestIdTextDeep } = require('./shared.cjs');
const { sanitizeText, sanitizeValue } = require('../../../helpers/api.cjs').sanitize;

const CAMPOS_DO_SCHEMA = new Set([
  'kind', 'name', 'code', 'message', 'requestId', 'operation', 'context',
  'originalCause', 'cause', 'secondary', 'stack',
]);

function safeToken(value, fallback = null) {
  if (typeof value !== 'string') return fallback;
  return isSafeToken(value) ? value.trim() : fallback;
}

/* Mantém apenas frames potencialmente úteis do próprio projeto, limitando
   tamanho e quantidade. */
function safeStack(stack) {
  if (typeof stack !== 'string') return null;
  const linhas = stack
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l) => !/node_modules|node:internal/.test(l))
    .slice(0, 20)
    .map((l) => sanitizeText(pseudonymizeRequestIdText(l))
      .replace(/\/data\/data\/com\.termux\/files\/(?:home|usr)\S*/g, '[local-path]')
      .replace(/(?:file:\/\/)?(?:[A-Za-z]:[\\/]|\/)Users[\\/][^\\/\s]+/g, '[local-path]')
      .replace(/\/home\/[^/\s]+/g, '[local-path]')
      .replace(/\/(?:tmp|var\/tmp|private\/var\/folders|var\/folders)\/\S*/g, '[local-path]')
      .slice(0, 200));
  return linhas.length ? linhas.join('\n').slice(0, 2000) : null;
}

/* A causa pode ser um Error: vira objeto plano diagnosticável em vez de {} . */
function normalizeCause(value) {
  if (value instanceof Error) {
    return {
      name: safeToken(value.name, 'Error'),
      message: pseudonymizeRequestIdText(value.message),
      stack: safeStack(value.stack),
    };
  }
  return value;
}

function secondaryList(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function contextWithCapabilityRequestId(context, capabilityRequestId) {
  const base = isObject(context) ? context : null;
  const value = base !== null && Object.prototype.hasOwnProperty.call(base, 'capabilityRequestId')
    ? base.capabilityRequestId
    : capabilityRequestId;
  if (typeof value !== 'string' || value.trim() === '') return base;
  return { ...(base || {}), capabilityRequestId: pseudonymizeRequestId(value) };
}

function camposOmitidos(source) {
  if (!isObject(source)) return [];
  return Object.keys(source)
    .filter((k) => !CAMPOS_DO_SCHEMA.has(k))
    .filter((k) => /^[A-Za-z_][A-Za-z0-9_]{0,40}$/.test(k))
    .slice(0, 20);
}

function buildSafeError(source, options = {}) {
  const s = isObject(source) ? source : { originalCause: source, message: String(source) };
  const {
    fallbackName = 'UnknownOperationError',
    fallbackMessage = 'unknown failure',
    requestId = null,
    operation = null,
    defaultCause = null,
  } = options;
  const causa = s.originalCause !== undefined
    ? s.originalCause
    : s.cause !== undefined
      ? s.cause
      : defaultCause;

  /* F01: registra os IDs crus no mapa antes de redigir textos. */
  const safeRequestId = pseudonymizeRequestId(requestId);
  if (typeof s.requestId === 'string' && s.requestId !== '') pseudonymizeRequestId(s.requestId);

  return {
    kind: safeToken(s.kind),
    name: safeToken(s.name, fallbackName),
    code: safeToken(s.code),
    message: sanitizeText(pseudonymizeRequestIdText(typeof s.message === 'string' ? s.message : fallbackMessage)),
    requestId: safeRequestId,
    operation: safeToken(s.operation, safeToken(operation)),
    context: pseudonymizeRequestIds(sanitizeValue(pseudonymizeRequestIdTextDeep(contextWithCapabilityRequestId(s.context, s.requestId)))),
    originalCause: pseudonymizeRequestIds(sanitizeValue(pseudonymizeRequestIdTextDeep(normalizeCause(causa)))),
    secondary: pseudonymizeRequestIds(sanitizeValue(pseudonymizeRequestIdTextDeep(secondaryList(s.secondary)))),
    stack: safeStack(s.stack),
    omitted: camposOmitidos(s),
  };
}

function normalizeOperationError(value, fallbackName, fallbackMessage, requestId) {
  return buildSafeError(value, { fallbackName, fallbackMessage, requestId });
}

function errorOperationError(error, requestId, operation) {
  const source = error instanceof Error || isObject(error) ? error : { originalCause: error, message: String(error) };
  return buildSafeError(source, {
    fallbackName: 'UnknownOperationError',
    fallbackMessage: String(error),
    requestId,
    operation,
    defaultCause: source,
  });
}

function composeErrors({ operationError = null, cleanupError = null } = {}) {
  return Object.freeze({
    operationError,
    cleanupError,
    cleanupWarning: cleanupError === null ? null : 'CLEANUP_WARNING',
  });
}

module.exports = {
  secondaryList,
  contextWithCapabilityRequestId,
  normalizeOperationError,
  errorOperationError,
  composeErrors,
};
