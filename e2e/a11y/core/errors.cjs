'use strict';

const { isObject } = require('./shared.cjs');
const { sanitizeText, sanitizeValue } = require('../../helpers/sanitize.cjs');

function secondaryList(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function contextWithCapabilityRequestId(context, capabilityRequestId) {
  const base = isObject(context) ? context : null;
  if (typeof capabilityRequestId !== 'string' || capabilityRequestId.trim() === '') return base;
  if (base !== null && Object.prototype.hasOwnProperty.call(base, 'capabilityRequestId')) return base;
  return { ...(base || {}), capabilityRequestId };
}

function normalizeOperationError(value, fallbackName, fallbackMessage, requestId) {
  const source = isObject(value) ? value : { originalCause: value, message: String(value) };
  const originalCause = source.originalCause !== undefined ? source.originalCause : source.cause !== undefined ? source.cause : null;
  return {
    name: typeof source.name === 'string' ? source.name : fallbackName,
    message: sanitizeText(typeof source.message === 'string' ? source.message : fallbackMessage),
    requestId,
    operation: typeof source.operation === 'string' ? source.operation : null,
    context: sanitizeValue(contextWithCapabilityRequestId(source.context, source.requestId)),
    originalCause: sanitizeValue(originalCause),
    secondary: sanitizeValue(secondaryList(source.secondary)),
  };
}

function errorOperationError(error, requestId, operation) {
  const source = error instanceof Error || isObject(error) ? error : {};
  const name = typeof source.name === 'string' ? source.name : 'UnknownOperationError';
  const message = typeof source.message === 'string' ? source.message : String(error);
  const originalCause = source.originalCause !== undefined
    ? source.originalCause
    : source.cause !== undefined
      ? source.cause
      : error;
  const secondary = secondaryList(source.secondary);

  return {
    name,
    message: sanitizeText(message),
    requestId,
    operation,
    context: sanitizeValue(contextWithCapabilityRequestId(source.context, source.requestId)),
    originalCause: sanitizeValue(originalCause),
    secondary: sanitizeValue(secondary),
  };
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
