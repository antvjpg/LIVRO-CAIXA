'use strict';

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function operationError(name, message, requestId) {
  return {
    name,
    message,
    requestId,
  };
}

async function runCore(request, capability) {
  const requestId = isObject(request) && typeof request.requestId === 'string' ? request.requestId : null;

  if (!isObject(request) || requestId === null || requestId.trim() === '') {
    return {
      executionStatus: 'invalidRequest',
      accessibility: null,
      provenance: null,
      operationError: operationError('invalidRequest', 'request.requestId must be a non-empty string', requestId),
      requestId,
      experimental: true,
    };
  }

  if (!isObject(capability) || typeof capability.collect !== 'function') {
    return {
      executionStatus: 'invalidCapability',
      accessibility: null,
      provenance: null,
      operationError: operationError('invalidCapability', 'capability.collect must be a function', requestId),
      requestId,
      experimental: true,
    };
  }

  try {
    const collected = await capability.collect(request);

    if (!isObject(collected) || !Object.prototype.hasOwnProperty.call(collected, 'accessibility')) {
      return {
        executionStatus: 'operationError',
        accessibility: null,
        provenance: isObject(collected) && isObject(collected.provenance) ? collected.provenance : null,
        operationError: operationError('invalidAccessibilityResult', 'capability.collect must return an object containing accessibility', requestId),
        requestId,
        experimental: true,
      };
    }

    return {
      executionStatus: 'completed',
      accessibility: collected.accessibility,
      provenance: isObject(collected.provenance) ? collected.provenance : null,
      operationError: null,
      requestId,
      experimental: true,
    };
  } catch (error) {
    return {
      executionStatus: 'operationError',
      accessibility: null,
      provenance: null,
      operationError: {
        name: error instanceof Error ? error.name : 'UnknownOperationError',
        message: error instanceof Error ? error.message : String(error),
        requestId,
      },
      requestId,
      experimental: true,
    };
  }
}

module.exports = { runCore };
