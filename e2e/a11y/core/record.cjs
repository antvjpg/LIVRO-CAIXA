'use strict';

const { CONTRACT_VERSION, SCHEMA_VERSION } = require('./versions.cjs');
const crypto = require('node:crypto');
const { isObject, isNonEmptyString } = require('./shared.cjs');
const { sanitizeValue, sanitizeText } = require('../../helpers/sanitize.cjs');
const { evaluatePublication, isPublicationApproved, PublicationError } = require('./publication-gate.cjs');

function opaqueReference(value) {
  return `ref:${crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 16)}`;
}

const SAFE_TOKEN = /^[A-Za-z][A-Za-z0-9_.:-]{0,63}$/;

/* Preserva identificadores em formato seguro; qualquer outro valor vira marcador. */
function tokenOrMask(value) {
  if (value === null || value === undefined) return value ?? null;
  if (typeof value !== 'string') return '[REDACTED]';
  const v = value.trim();
  return SAFE_TOKEN.test(v) ? v : '[REDACTED]';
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
  if (isObject(target.scope)) copy.scope = sanitizeValue(target.scope);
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
  return {
    contractVersion: CONTRACT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    requestId: tokenOrMask(result.requestId),
    execution: copyExecution(request.execution),
    target: copyTarget(request.target),
    scenario: isObject(request.scenario) ? { id: tokenOrMask(request.scenario.id) } : null,
    viewport: copyViewport(request.viewport),
    profile: isObject(request.profile) ? { mode: tokenOrMask(request.profile.mode) } : null,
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
  return JSON.stringify(sanitizeValue(record));
}

function exportA11yRecord(record, gateInput = {}) {
  const sanitized = gateInput.sanitized;
  const artifact = sanitized && sanitized.value;
  const approval = evaluatePublication({ ...gateInput, artifact });
  if (!isPublicationApproved(approval)) {
    throw new PublicationError('publication_denied', `publication denied: ${approval.reason || 'unknown'}`);
  }
  return JSON.stringify(artifact);
}

module.exports = { toA11yRecord, serializeA11yRecord, exportA11yRecord };
