'use strict';

const crypto = require('node:crypto');
const { isObject, pseudonymizeRequestId } = require('./shared.cjs');
const { normalizeOperationError, errorOperationError } = require('./errors.cjs');
const { validateRequest } = require('./request-contract.cjs');

function hasAccessibility(value) {
  if (!isObject(value)) return false;
  let descriptor;
  try { descriptor = Object.getOwnPropertyDescriptor(value, 'accessibility'); } catch { return false; }
  if (!descriptor || !Object.prototype.hasOwnProperty.call(descriptor, 'value')) return false;
  return descriptor.value === null || isObject(descriptor.value);
}

function normalizeAccessibility(value) {
  return value === undefined ? null : value;
}

function executionRef(requestId) {
  if (typeof requestId !== 'string' || requestId === '') return null;
  return `ref:${crypto.createHash('sha256').update(requestId).digest('hex').slice(0, 16)}`;
}

function collectedType(collected) {
  if (collected === null) return 'null';
  if (Array.isArray(collected)) return 'array';
  return typeof collected;
}

function resultBase(requestId) {
  return { requestId, experimental: true };
}

async function runCore(request, capability) {
  const requestId = isObject(request) && typeof request.requestId === 'string'
    ? pseudonymizeRequestId(request.requestId)
    : null;
  const validation = validateRequest(request);

  if (!validation.ok) {
    return {
      ...resultBase(requestId),
      executionStatus: 'rejected',
      accessibility: null,
      provenance: null,
      operationError: normalizeOperationError(
        { name: 'invalidRequest', context: { stage: 'validation', executionRef: executionRef(requestId), validationErrors: validation.errors } },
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
        { name: 'invalidCapability', context: { stage: 'capability', executionRef: executionRef(requestId), capabilityType: typeof capability } },
        'invalidCapability',
        'capability.collect must be a function',
        requestId
      ),
    };
  }

  if (typeof capability.id === 'string' && capability.id !== request.capability.id) {
    return {
      ...resultBase(requestId),
      executionStatus: 'rejected',
      accessibility: null,
      provenance: null,
      operationError: normalizeOperationError(
        { name: 'capabilityIdentityMismatch', context: { stage: 'capability', executionRef: executionRef(requestId), declared: request.capability.id, provided: capability.id } },
        'capabilityIdentityMismatch',
        'capability.id does not match request.capability.id',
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
            context: {
              stage: 'collect',
              executionRef: executionRef(requestId),
              capabilityId: request.capability.id,
              errorType: collectedType(collected),
            },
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
      executionStatus: capabilityError ? (accessibility !== null ? 'incomplete' : 'failed') : 'completed',
      accessibility,
      provenance,
      operationError: capabilityError,
    };
  } catch (error) {
    const evidence = hasAccessibility(error) ? normalizeAccessibility(error.accessibility) : null;
    const provenance = isObject(error) && isObject(error.provenance) ? error.provenance : null;
    const partial = evidence !== null;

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
