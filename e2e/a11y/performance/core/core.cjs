'use strict';

/* C.O.D.E. PERF Alpha-01 — Core.
 *
 * O Core valida o request, verifica a capability e preserva o que a coleta
 * devolveu. Ele NÃO interpreta métricas: não classifica rápido/lento, não
 * deriva PASS e não transforma operationError em sucesso.
 *
 * Regras de executionStatus:
 *   performance sem erro            -> completed
 *   performance + operationError    -> incomplete
 *   somente operationError          -> failed
 *   request/capability inválidos    -> rejected
 */

const crypto = require('node:crypto');
const { isObject, pseudonymizeRequestId } = require('./shared.cjs');
const { normalizeOperationError, errorOperationError } = require('./errors.cjs');
const { validateRequest } = require('./request-contract.cjs');

/* Evidência só existe quando performance é um objeto de métricas.
   performance: null/undefined sem operationError NÃO é sucesso: é resultado
   inválido (failed), porque o shape do contrato nunca é nulo. */
function hasPerformance(value) {
  return isObject(value) && isObject(value.performance);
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
      performance: null,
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
      performance: null,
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
      performance: null,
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

    if (!hasPerformance(collected) && !(isObject(collected) && collected.operationError != null)) {
      return {
        ...resultBase(requestId),
        executionStatus: 'failed',
        performance: null,
        provenance: isObject(collected) && isObject(collected.provenance) ? collected.provenance : null,
        operationError: normalizeOperationError(
          {
            name: 'invalidPerformanceResult',
            context: {
              stage: 'collect',
              executionRef: executionRef(requestId),
              capabilityId: request.capability.id,
              errorType: collectedType(collected),
            },
          },
          'invalidPerformanceResult',
          'capability.collect must return an object containing performance or operationError',
          requestId
        ),
      };
    }

    const provenance = isObject(collected) && isObject(collected.provenance) ? collected.provenance : null;
    const performance = hasPerformance(collected) ? collected.performance : null;
    const capabilityError = isObject(collected) && collected.operationError != null
      ? normalizeOperationError(collected.operationError, 'operationError', 'capability reported an operational failure', requestId)
      : null;

    return {
      ...resultBase(requestId),
      executionStatus: capabilityError ? (performance !== null ? 'incomplete' : 'failed') : 'completed',
      performance,
      provenance,
      operationError: capabilityError,
    };
  } catch (error) {
    const evidence = hasPerformance(error) ? error.performance : null;
    const provenance = isObject(error) && isObject(error.provenance) ? error.provenance : null;
    const partial = evidence !== null;

    return {
      ...resultBase(requestId),
      executionStatus: partial ? 'incomplete' : 'failed',
      performance: evidence,
      provenance,
      operationError: errorOperationError(error, requestId, 'capability.collect'),
    };
  }
}

module.exports = { runCore };
