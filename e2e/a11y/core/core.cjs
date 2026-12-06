'use strict';

const { validateRequest } = require('./request-contract.cjs');

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasAccessibility(value) {
  return isObject(value) && Object.prototype.hasOwnProperty.call(value, 'accessibility');
}

function secondaryList(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function normalizeAccessibility(value) {
  return value === undefined ? null : value;
}

function contextWithCapabilityRequestId(context, capabilityRequestId) {
  const base = isObject(context) ? context : null;
  if (typeof capabilityRequestId !== 'string' || capabilityRequestId.trim() === '') return base;
  if (base !== null && Object.prototype.hasOwnProperty.call(base, 'capabilityRequestId')) return base;
  return { ...(base || {}), capabilityRequestId };
}

function normalizeOperationError(value, fallbackName, fallbackMessage, requestId) {
  const source = isObject(value) ? value : { originalCause: value, message: String(value) };
  return {
    name: typeof source.name === 'string' ? source.name : fallbackName,
    message: typeof source.message === 'string' ? source.message : fallbackMessage,
    requestId,
    operation: typeof source.operation === 'string' ? source.operation : null,
    context: contextWithCapabilityRequestId(source.context, source.requestId),
    originalCause: source.originalCause !== undefined ? source.originalCause : source.cause !== undefined ? source.cause : null,
    secondary: secondaryList(source.secondary),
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
    message,
    requestId,
    operation,
    context: contextWithCapabilityRequestId(source.context, source.requestId),
    originalCause,
    secondary,
  };
}

function resultBase(requestId) {
  return { requestId, experimental: true };
}

async function runCore(request, capability) {
  const requestId = isObject(request) && typeof request.requestId === 'string' ? request.requestId : null;
  const validation = validateRequest(request);

  if (!validation.ok) {
    return {
      ...resultBase(requestId),
      executionStatus: 'rejected',
      accessibility: null,
      provenance: null,
      operationError: normalizeOperationError(
        { name: 'invalidRequest', originalCause: request, context: { validationErrors: validation.errors } },
        'invalidRequest',
        'request does not satisfy the contract',
        requestId
      ),
    };
  }

  if (!isObject(capability) || typeof capability.collect !== 'function') {
    return {
      ...resultBase(requestId),
      executionStatus: 'rejected',
      accessibility: null,
      provenance: null,
      operationError: normalizeOperationError(
        { name: 'invalidCapability', originalCause: capability, context: { capability } },
        'invalidCapability',
        'capability.collect must be a function',
        requestId
      ),
    };
  }

  try {
    const collected = await capability.collect(request);

    if (!hasAccessibility(collected) && !(isObject(collected) && collected.operationError != null)) {
      return {
        ...resultBase(requestId),
        executionStatus: 'failed',
        accessibility: null,
        provenance: isObject(collected) && isObject(collected.provenance) ? collected.provenance : null,
        operationError: normalizeOperationError(
          {
            name: 'invalidAccessibilityResult',
            originalCause: collected,
            context: { collected },
          },
          'invalidAccessibilityResult',
          'capability.collect must return an object containing accessibility or operationError',
          requestId
        ),
      };
    }

    const provenance = isObject(collected) && isObject(collected.provenance) ? collected.provenance : null;
    const accessibility = hasAccessibility(collected) ? normalizeAccessibility(collected.accessibility) : null;
    const capabilityError = isObject(collected) && collected.operationError != null
      ? normalizeOperationError(collected.operationError, 'operationError', 'capability reported an operational failure', requestId)
      : null;

    return {
      ...resultBase(requestId),
      executionStatus: capabilityError ? (hasAccessibility(collected) || provenance ? 'incomplete' : 'failed') : 'completed',
      accessibility,
      provenance,
      operationError: capabilityError,
    };
  } catch (error) {
    const evidence = hasAccessibility(error) ? normalizeAccessibility(error.accessibility) : null;
    const provenance = isObject(error) && isObject(error.provenance) ? error.provenance : null;
    const partial = evidence !== null || provenance !== null;

    return {
      ...resultBase(requestId),
      executionStatus: partial ? 'incomplete' : 'failed',
      accessibility: evidence,
      provenance,
      operationError: errorOperationError(error, requestId, 'capability.collect'),
    };
  }
}

module.exports = { runCore };
