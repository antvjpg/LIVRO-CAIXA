'use strict';

const { CONTRACT_VERSION, SCHEMA_VERSION } = require('./versions.cjs');
const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const {
  isObject, isNonEmptyString, isSafeToken, valueKind, OPAQUE_REF,
  pseudonymizeRequestId, pseudonymizeRequestIds, pseudonymizeRequestIdTextDeep,
} = require('./shared.cjs');
const { sanitizeValue, sanitizeText, isSanitizedForDestination } = require('../../helpers/api.cjs').sanitize;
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
  Object.freeze({ field: 'requestId', action: 'sanitized', reason: 'pseudonymized' }),
  Object.freeze({ field: 'execution', action: 'reduced', reason: 'safe-token-only' }),
  Object.freeze({ field: 'target.route', action: 'reduced', reason: 'pathname-only' }),
  Object.freeze({ field: 'scenario.description', action: 'omitted', reason: 'free-text-not-projected' }),
  Object.freeze({ field: 'scenario.interactions', action: 'omitted', reason: 'payload-not-projected' }),
  Object.freeze({ field: 'profile', action: 'reduced', reason: 'mode-only' }),
  Object.freeze({ field: 'accessibility', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'provenance', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'operationError', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'operationError.originalCause', action: 'omitted', reason: 'raw-cause-not-projected' }),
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

/* Campos do erro operacional que o registro projeta. `originalCause` fica de
   fora: era o canal de conteúdo bruto aninhado e nenhum consumidor o lê. */
const OPERATION_ERROR_KEYS = Object.freeze([
  'kind', 'name', 'code', 'message', 'requestId', 'operation', 'context', 'secondary', 'stack', 'omitted',
]);

/* Projeta o erro sanitizado pelas chaves do contrato de diagnóstico. O que não
   é diagnosticável no registro não é copiado. */
function projectOperationError(value) {
  const sanitized = pseudonymizeRequestIds(sanitizeValue(pseudonymizeRequestIdTextDeep(value)));
  if (sanitized === null || sanitized === undefined) return null;
  if (!isObject(sanitized)) return sanitized;
  const projected = {};
  for (const key of OPERATION_ERROR_KEYS) {
    if (Object.prototype.hasOwnProperty.call(sanitized, key)) projected[key] = sanitized[key];
  }
  return projected;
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
    operationError: projectOperationError(result.operationError),
    cleanupError: projectOperationError(result.cleanupError),
    cleanup: null,
    artifacts: [],
    warnings: result.cleanupWarning == null ? [] : sanitizeValue([result.cleanupWarning], { maxString: RECORD_LIMITS.maxWarningLength }),
  });
}

/* ------------------------------------------------------------------ */
/* Contrato semântico do registro                                      */
/* ------------------------------------------------------------------ */

const RECORD_FIELDS = new Set([
  'contractVersion', 'schemaVersion', 'requestId', 'execution', 'target', 'scenario',
  'viewport', 'profile', 'executionStatus', 'accessibility', 'provenance', 'operationError',
  'cleanupError', 'cleanup', 'artifacts', 'warnings',
]);
const EXECUTION_STATUSES = new Set(['completed', 'incomplete', 'failed', 'rejected']);
const REQUEST_ID = /^req_[0-9a-f]{20}$/;
const ORIENTATIONS = Object.freeze(['portrait', 'landscape']);
const REDACTED = '[REDACTED]';

/* Limites próprios do registro. Os payloads externos já passaram pela
   sanitização da política (profundidade 6, 512 caracteres, 50 itens/chaves); estes
   limites espelham o que o sanitizador pode emitir e limitam chaves/avisos. */
const RECORD_LIMITS = Object.freeze({
  maxDepth: 6,
  maxKeys: 50,
  maxItems: 50,
  maxString: 512,
  maxWarnings: 20,
  maxWarningLength: 300,
  maxRoute: 2000,
  maxOmittedEntry: 64,
});

function recordFail(code, field, detail) {
  throw new PublicationError(code, `${field}: ${detail}`);
}

/* O produtor mascara identificadores não seguros com [REDACTED]; o
   validador aceita token seguro ou exatamente esse marcador. */
function isProjectedToken(value) {
  return isSafeToken(value) || value === REDACTED;
}

/* Objeto simples: protótipo Object.prototype ou nulo. Date/Map/Set e outras
   instâncias mudam de forma ao serializar, então não entram no registro. */
function isPlainObject(value) {
  if (!isObject(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/* Origin normalizada: http(s) puro, sem credenciais, path, query ou fragmento. */
function isNormalizedOrigin(value) {
  if (value === null) return true;
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:')
      && (parsed.origin === value || `${parsed.origin}/` === value);
  } catch { return false; }
}
function isRoutePath(value) {
  return typeof value === 'string' && value.startsWith('/')
    && !value.includes('?') && !value.includes('#');
}

/* Valor sanitizado: aceita o que a política de sanitização pode produzir,
   com profundidade, chaves, itens e tamanho textual limitados. */
function checkSanitized(path, value, depth = 0) {
  if (depth > RECORD_LIMITS.maxDepth) recordFail('record_shape_invalid', path, 'exceeds the record depth limit');
  const kind = valueKind(value);
  if (kind === 'string') {
    if (value.length > RECORD_LIMITS.maxString) recordFail('record_shape_invalid', path, 'string exceeds the record limit');
    return;
  }
  if (kind === 'number') {
    if (!Number.isFinite(value)) recordFail('record_shape_invalid', path, 'number must be finite');
    return;
  }
  if (kind === 'boolean' || kind === 'null') return;
  if (kind === 'array') {
    if (value.length > RECORD_LIMITS.maxItems) recordFail('record_shape_invalid', path, 'array exceeds the record limit');
    value.forEach((item, index) => checkSanitized(`${path}[${index}]`, item, depth + 1));
    return;
  }
  if (kind === 'object') {
    if (!isPlainObject(value)) recordFail('record_shape_invalid', path, 'expected a plain object');
    const keys = Object.keys(value);
    if (keys.length > RECORD_LIMITS.maxKeys) recordFail('record_shape_invalid', path, 'object exceeds the record key limit');
    for (const key of keys) checkSanitized(`${path}.${key}`, value[key], depth + 1);
    return;
  }
  recordFail('record_shape_invalid', path, `unsupported value type: ${kind}`);
}

function expectAllowedKeys(path, value, allowed) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) recordFail('record_shape_invalid', path, `field not allowed: ${key}`);
  }
}

/* Um pedido rejeitado nunca chegou a executar: o registro correspondente pode
   não ter os campos estruturais do request. Nos demais estados eles existem. */
function allowsNullWhenRejected(value, status, path) {
  if (value !== null) return false;
  if (status === 'rejected') return true;
  recordFail('record_shape_invalid', path, 'expected object');
}

function checkExecution(execution, status) {
  if (allowsNullWhenRejected(execution, status, 'execution')) return;
  if (!isObject(execution)) recordFail('record_shape_invalid', 'execution', 'expected object or null');
  expectAllowedKeys('execution', execution, ['runId', 'runAttempt', 'workflowId']);
  if (!isProjectedToken(execution.runId)) recordFail('record_shape_invalid', 'execution.runId', 'expected a projected token');
  if (!Number.isSafeInteger(execution.runAttempt) || execution.runAttempt < 1) {
    recordFail('record_shape_invalid', 'execution.runAttempt', 'expected a positive safe integer');
  }
  if (!isProjectedToken(execution.workflowId)) recordFail('record_shape_invalid', 'execution.workflowId', 'expected a projected token');
}

function checkTarget(target, status) {
  if (allowsNullWhenRejected(target, status, 'target')) return;
  if (!isObject(target)) recordFail('record_shape_invalid', 'target', 'expected object or null');
  expectAllowedKeys('target', target, ['kind', 'origin', 'route', 'reference', 'scope']);
  if (!isProjectedToken(target.kind)) recordFail('record_shape_invalid', 'target.kind', 'expected a projected token');
  if (target.origin !== null && !isNormalizedOrigin(target.origin)) {
    recordFail('record_shape_invalid', 'target.origin', 'expected a normalized http(s) origin or null');
  }
  if (target.route !== null && (!isRoutePath(target.route) || target.route.length > RECORD_LIMITS.maxRoute)) {
    recordFail('record_shape_invalid', 'target.route', 'expected a bounded pathname or null');
  }
  if (target.reference !== undefined
    && (typeof target.reference !== 'string' || !OPAQUE_REF.test(target.reference))) {
    recordFail('record_shape_invalid', 'target.reference', 'expected an opaque reference');
  }
  if (target.scope !== undefined) {
    if (!isPlainObject(target.scope)) recordFail('record_shape_invalid', 'target.scope', 'expected a plain object');
    checkSanitized('target.scope', target.scope);
  }
}

function checkViewport(viewport, status) {
  if (allowsNullWhenRejected(viewport, status, 'viewport')) return;
  if (!isObject(viewport)) recordFail('record_shape_invalid', 'viewport', 'expected object or null');
  expectAllowedKeys('viewport', viewport, ['width', 'height', 'deviceScaleFactor', 'isMobile', 'hasTouch', 'orientation']);
  for (const key of ['width', 'height']) {
    if (!Number.isSafeInteger(viewport[key]) || viewport[key] < 1) {
      recordFail('record_shape_invalid', `viewport.${key}`, 'expected a positive safe integer');
    }
  }
  if (viewport.deviceScaleFactor !== undefined
    && (typeof viewport.deviceScaleFactor !== 'number' || !Number.isFinite(viewport.deviceScaleFactor) || viewport.deviceScaleFactor <= 0)) {
    recordFail('record_shape_invalid', 'viewport.deviceScaleFactor', 'expected a positive finite number');
  }
  for (const key of ['isMobile', 'hasTouch']) {
    if (viewport[key] !== undefined && typeof viewport[key] !== 'boolean') {
      recordFail('record_shape_invalid', `viewport.${key}`, 'expected boolean');
    }
  }
  if (viewport.orientation !== undefined && !ORIENTATIONS.includes(viewport.orientation)) {
    recordFail('record_shape_invalid', 'viewport.orientation', 'expected portrait or landscape');
  }
}

function checkScenario(scenario, status) {
  if (allowsNullWhenRejected(scenario, status, 'scenario')) return;
  if (!isObject(scenario)) recordFail('record_shape_invalid', 'scenario', 'expected object or null');
  expectAllowedKeys('scenario', scenario, ['id']);
  if (!isProjectedToken(scenario.id)) recordFail('record_shape_invalid', 'scenario.id', 'expected a projected token');
}

function checkProfile(profile, status) {
  if (allowsNullWhenRejected(profile, status, 'profile')) return;
  if (!isObject(profile)) recordFail('record_shape_invalid', 'profile', 'expected object or null');
  expectAllowedKeys('profile', profile, ['mode']);
  if (!isProjectedToken(profile.mode)) recordFail('record_shape_invalid', 'profile.mode', 'expected a projected token');
}

/* Envelope dos payloads de terceiros já sanitizados (accessibility,
   provenance): null ou objeto; a forma interna é definida pela capability e
   pela política de classes, não pelo registro. */
function checkPayload(path, value) {
  if (value === null) return;
  if (!isObject(value)) recordFail('record_shape_invalid', path, 'expected object or null');
  checkSanitized(path, value);
}

/* O erro operacional tem chaves conhecidas; context/secondary continuam
   payloads de diagnóstico limitados. */
function checkOperationError(path, value) {
  if (value === null) return;
  if (!isObject(value)) recordFail('record_shape_invalid', path, 'expected object or null');
  expectAllowedKeys(path, value, OPERATION_ERROR_KEYS);
  if (!isProjectedToken(value.name)) recordFail('record_shape_invalid', `${path}.name`, 'expected a projected token');
  for (const key of ['kind', 'code', 'operation']) {
    if (value[key] !== undefined && value[key] !== null && !isProjectedToken(value[key])) {
      recordFail('record_shape_invalid', `${path}.${key}`, 'expected a projected token or null');
    }
  }
  if (value.requestId !== undefined && value.requestId !== null
    && (typeof value.requestId !== 'string' || !REQUEST_ID.test(value.requestId))) {
    recordFail('record_shape_invalid', `${path}.requestId`, 'expected a pseudonymized requestId or null');
  }
  for (const key of ['message', 'stack']) {
    if (value[key] !== undefined && value[key] !== null
      && (typeof value[key] !== 'string' || value[key].length > RECORD_LIMITS.maxString)) {
      recordFail('record_shape_invalid', `${path}.${key}`, 'expected a bounded string or null');
    }
  }
  if (value.context !== undefined && value.context !== null) {
    if (!isObject(value.context)) recordFail('record_shape_invalid', `${path}.context`, 'expected object or null');
    checkSanitized(`${path}.context`, value.context);
  }
  if (value.secondary !== undefined && value.secondary !== null) {
    if (!Array.isArray(value.secondary)) recordFail('record_shape_invalid', `${path}.secondary`, 'expected array or null');
    checkSanitized(`${path}.secondary`, value.secondary);
  }
  if (value.omitted !== undefined) {
    if (!Array.isArray(value.omitted) || value.omitted.length > RECORD_LIMITS.maxItems
      || value.omitted.some((item) => typeof item !== 'string' || item.length === 0 || item.length > RECORD_LIMITS.maxOmittedEntry)) {
      recordFail('record_shape_invalid', `${path}.omitted`, 'expected an array of bounded non-empty strings');
    }
  }
}

function checkWarnings(warnings) {
  if (!Array.isArray(warnings)) recordFail('record_shape_invalid', 'warnings', 'expected array');
  if (warnings.length > RECORD_LIMITS.maxWarnings) recordFail('record_shape_invalid', 'warnings', 'too many warnings');
  for (const warning of warnings) {
    if (typeof warning !== 'string') recordFail('record_shape_invalid', 'warnings', 'warnings must be strings');
    if (warning.length > RECORD_LIMITS.maxWarningLength) recordFail('record_shape_invalid', 'warnings', 'warning exceeds the limit');
  }
}

function checkRecordFields(record) {
  checkExecution(record.execution, record.executionStatus);
  checkTarget(record.target, record.executionStatus);
  checkScenario(record.scenario, record.executionStatus);
  checkViewport(record.viewport, record.executionStatus);
  checkProfile(record.profile, record.executionStatus);
  checkPayload('accessibility', record.accessibility);
  checkPayload('provenance', record.provenance);
  checkOperationError('operationError', record.operationError);
  checkOperationError('cleanupError', record.cleanupError);
  if (record.cleanup !== null) recordFail('record_shape_invalid', 'cleanup', 'cleanup is not owned by the record');
  if (!Array.isArray(record.artifacts) || record.artifacts.length !== 0) {
    recordFail('record_shape_invalid', 'artifacts', 'artifacts belong to the artifact channel');
  }
  checkWarnings(record.warnings);
}

function assertRecordShape(record) {
  if (!isObject(record)) throw new PublicationError('record_shape_invalid', 'record must be an object');
  for (const key of Object.keys(record)) {
    if (!RECORD_FIELDS.has(key)) throw new PublicationError('record_shape_invalid', `record field not allowed: ${key}`);
  }
  if (!EXECUTION_STATUSES.has(record.executionStatus)) {
    throw new PublicationError('record_status_invalid', `record executionStatus not allowed: ${String(record.executionStatus)}`);
  }
  if (typeof record.requestId !== 'string' || !REQUEST_ID.test(record.requestId)) {
    throw new PublicationError('record_request_id_invalid', 'record requestId must be pseudonymized');
  }
  if (record.contractVersion !== CONTRACT_VERSION || record.schemaVersion !== SCHEMA_VERSION) {
    throw new PublicationError('record_version_invalid', 'record versions are not supported');
  }
  checkRecordFields(record);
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
