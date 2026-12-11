'use strict';

const { CONTRACT_VERSION, SCHEMA_VERSION } = require('./versions.cjs');
const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { isObject, isNonEmptyString, isSafeToken, pseudonymizeRequestId, pseudonymizeRequestIds } = require('./shared.cjs');
const { sanitizeValue, sanitizeText, isSanitizedForDestination } = require('../../helpers/sanitize.cjs');
const { evaluatePublication, isPublicationApproved, PublicationError } = require('./publication-gate.cjs');
const { assertArtifactOfType } = require('./artifact-contract.cjs');

function opaqueReference(value) {
  return `ref:${crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 16)}`;
}

const MINIMIZATION = Symbol('a11y-minimization-manifest');
const MINIMIZATION_ENTRIES = Object.freeze([
  Object.freeze({ field: 'target.url', action: 'reduced', reason: 'origin-and-path-only' }),
  Object.freeze({ field: 'target.reference', action: 'replaced', reason: 'opaque-reference' }),
  Object.freeze({ field: 'target.scope', action: 'sanitized', reason: 'pseudonymized' }),
  Object.freeze({ field: 'scenario.description', action: 'omitted', reason: 'free-text-not-projected' }),
  Object.freeze({ field: 'scenario.interactions', action: 'omitted', reason: 'payload-not-projected' }),
  Object.freeze({ field: 'profile', action: 'reduced', reason: 'mode-only' }),
  Object.freeze({ field: 'accessibility', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'provenance', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'operationError', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'cleanupError', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'warnings', action: 'reduced', reason: 'cleanup-warning-only' }),
  Object.freeze({ field: 'cleanup', action: 'omitted', reason: 'not-owned-by-record' }),
  Object.freeze({ field: 'artifacts', action: 'omitted', reason: 'artifact-channel-separate' }),
]);

function attachMinimizationManifest(record) {
  Object.defineProperty(record, MINIMIZATION, { value: MINIMIZATION_ENTRIES, enumerable: false });
  return record;
}

function getMinimizationManifest(record) {
  if (!isObject(record) || !Array.isArray(record[MINIMIZATION])) return null;
  return Object.freeze(record[MINIMIZATION].map((entry) => Object.freeze({ ...entry })));
}

/* Preserva identificadores em formato seguro; qualquer outro valor vira marcador. */
function tokenOrMask(value) {
  if (value === null || value === undefined) return value ?? null;
  if (typeof value !== 'string') return '[REDACTED]';
  return isSafeToken(value) ? value.trim() : '[REDACTED]';
}

/* Origin reduzida à origem pura: sem credenciais, path, query ou fragmento. */
function safeOrigin(origin) {
  if (typeof origin !== 'string' || !origin) return null;
  try {
    return new URL(origin).origin;
  } catch {
    return null;
  }
}

function copyTarget(target) {
  if (!isObject(target)) return null;
  const copy = { kind: tokenOrMask(target.kind), origin: safeOrigin(target.origin), route: null };
  if (typeof target.url === 'string') {
    try {
      const url = new URL(target.url);
      copy.route = sanitizeText(url.pathname);
      if (!copy.origin) copy.origin = url.origin;
    } catch {
      copy.route = null;
    }
  }
  if (isNonEmptyString(target.reference)) copy.reference = opaqueReference(target.reference);
  if (isObject(target.scope)) copy.scope = pseudonymizeRequestIds(sanitizeValue(target.scope));
  return copy;
}

function copyExecution(execution) {
  if (!isObject(execution)) return null;
  return {
    runId: tokenOrMask(execution.runId),
    runAttempt: execution.runAttempt,
    workflowId: tokenOrMask(execution.workflowId),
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
  return attachMinimizationManifest({
    contractVersion: CONTRACT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    requestId: pseudonymizeRequestId(result.requestId),
    execution: copyExecution(request.execution),
    target: copyTarget(request.target),
    scenario: isObject(request.scenario) ? { id: tokenOrMask(request.scenario.id) } : null,
    viewport: copyViewport(request.viewport),
    profile: isObject(request.profile) ? { mode: tokenOrMask(request.profile.mode) } : null,
    executionStatus: result.executionStatus,
    accessibility: pseudonymizeRequestIds(sanitizeValue(result.accessibility)),
    provenance: pseudonymizeRequestIds(sanitizeValue(result.provenance)),
    operationError: pseudonymizeRequestIds(sanitizeValue(result.operationError)),
    cleanupError: result.cleanupError == null ? null : pseudonymizeRequestIds(sanitizeValue(result.cleanupError)),
    cleanup: null,
    artifacts: [],
    warnings: result.cleanupWarning == null ? [] : sanitizeValue([result.cleanupWarning]),
  });
}

const RECORD_FIELDS = new Set([
  'contractVersion', 'schemaVersion', 'requestId', 'execution', 'target', 'scenario',
  'viewport', 'profile', 'executionStatus', 'accessibility', 'provenance', 'operationError',
  'cleanupError', 'cleanup', 'artifacts', 'warnings',
]);
const EXECUTION_STATUSES = new Set(['completed', 'incomplete', 'failed', 'rejected']);
const REQUEST_ID = /^req_[0-9a-f]{20}$/;

function assertRecordShape(record) {
  if (!isObject(record)) throw new PublicationError('record_shape_invalid', 'record must be an object');
  for (const key of Object.keys(record)) {
    if (!RECORD_FIELDS.has(key)) throw new PublicationError('record_shape_invalid', `record field not allowed: ${key}`);
  }
  if (!EXECUTION_STATUSES.has(record.executionStatus)) {
    throw new PublicationError('record_status_invalid', `record executionStatus not allowed: ${String(record.executionStatus)}`);
  }
  if (!REQUEST_ID.test(String(record.requestId))) {
    throw new PublicationError('record_request_id_invalid', 'record requestId must be pseudonymized');
  }
  if (record.contractVersion !== CONTRACT_VERSION || record.schemaVersion !== SCHEMA_VERSION) {
    throw new PublicationError('record_version_invalid', 'record versions are not supported');
  }
}

function serializeA11yRecord(record) {
  assertRecordShape(record);
  return JSON.stringify(sanitizeValue(record));
}

function exportA11yRecord(record, gateInput = {}) {
  const sanitized = gateInput.sanitized;
  if (!isSanitizedForDestination(sanitized)) {
    throw new PublicationError('publication_denied', `publication denied: ${sanitized?.reason || 'not_sanitized'}`);
  }
  const artifact = sanitized.value;
  if (!isDeepStrictEqual(record, artifact)) {
    throw new PublicationError('publication_denied', 'publication denied: record_mismatch');
  }
  assertRecordShape(artifact);
  if (gateInput.outputType !== undefined && gateInput.outputType !== 'a11y-record') {
    throw new PublicationError('publication_denied', `publication denied: output_type_mismatch`);
  }
  assertArtifactOfType('a11y-record', artifact, { assertRecordShape });
  const approval = evaluatePublication({ ...gateInput, artifact });
  if (!isPublicationApproved(approval)) {
    throw new PublicationError('publication_denied', `publication denied: ${approval.reason || 'unknown'}`);
  }
  return JSON.stringify(artifact);
}

module.exports = { toA11yRecord, serializeA11yRecord, exportA11yRecord, getMinimizationManifest, assertRecordShape };
