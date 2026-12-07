'use strict';

const { CONTRACT_VERSION, SCHEMA_VERSION } = require('./versions.cjs');
const { isObject } = require('./shared.cjs');
const { sanitizeValue } = require('../../helpers/sanitize.cjs');

function copyTarget(target) {
  if (!isObject(target)) return null;
  const copy = { kind: target.kind, origin: target.origin };
  if (target.url !== undefined) copy.url = target.url;
  if (target.reference !== undefined) copy.reference = target.reference;
  if (isObject(target.scope)) copy.scope = { ...target.scope };
  return copy;
}

function copyExecution(execution) {
  if (!isObject(execution)) return null;
  return {
    runId: execution.runId,
    runAttempt: execution.runAttempt,
    workflowId: execution.workflowId,
  };
}

function copyViewport(viewport) {
  if (!isObject(viewport)) return null;
  const copy = { width: viewport.width, height: viewport.height };
  for (const key of ['deviceScaleFactor', 'isMobile', 'hasTouch', 'orientation']) {
    if (viewport[key] !== undefined) copy[key] = viewport[key];
  }
  return copy;
}

function toA11yRecord(request, result) {
  if (!isObject(request) || !isObject(result)) {
    throw new TypeError('toA11yRecord requires the request and the Core result');
  }
  return {
    contractVersion: CONTRACT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    requestId: result.requestId,
    execution: copyExecution(request.execution),
    target: copyTarget(request.target),
    scenario: isObject(request.scenario) ? { id: request.scenario.id } : null,
    viewport: copyViewport(request.viewport),
    profile: isObject(request.profile) ? { mode: request.profile.mode } : null,
    executionStatus: result.executionStatus,
    accessibility: sanitizeValue(result.accessibility),
    provenance: sanitizeValue(result.provenance),
    operationError: sanitizeValue(result.operationError),
    cleanupError: null,
    cleanup: null,
    artifacts: [],
    warnings: [],
  };
}

function serializeA11yRecord(record) {
  return JSON.stringify(record);
}

module.exports = { toA11yRecord, serializeA11yRecord };
