'use strict';

/* C.O.D.E. PERF Alpha-01 — record canônico.
 *
 * O record é uma projeção minimizada do request e do resultado do Core:
 * requestId pseudonimizado, target reduzido a origem+path, scenario reduzido
 * a id, profile reduzido a mode e performance/provenance/operationError
 * sanitizados. Publicar exige sanitização válida E autorização explícita
 * (reviewer + owner independentes) — nunca apenas um teste verde.
 */

const { CONTRACT_VERSION, SCHEMA_VERSION } = require('./versions.cjs');
const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { isObject, isNonEmptyString, isSafeToken, isUtcInstant, valueKind, OPAQUE_REF, pseudonymizeRequestId, pseudonymizeRequestIds, pseudonymizeRequestIdTextDeep } = require('./shared.cjs');
const { THRESHOLD_KEYS } = require('./request-contract.cjs');
const { sanitizeValue, sanitizeText, isSanitizedForDestination } = require('../../../helpers/api.cjs').sanitize;
const { evaluatePublication, isPublicationApproved, PublicationError } = require('./publication-gate.cjs');

function opaqueReference(value) {
  return `ref:${crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 16)}`;
}

const MINIMIZATION = Symbol('perf-minimization-manifest');
const MINIMIZATION_ENTRIES = Object.freeze([
  Object.freeze({ field: 'target.url', action: 'reduced', reason: 'origin-and-path-only' }),
  Object.freeze({ field: 'target.reference', action: 'replaced', reason: 'opaque-reference' }),
  Object.freeze({ field: 'target.scope', action: 'sanitized', reason: 'pseudonymized' }),
  Object.freeze({ field: 'scenario.description', action: 'omitted', reason: 'free-text-not-projected' }),
  Object.freeze({ field: 'scenario.interactions', action: 'omitted', reason: 'payload-not-projected' }),
  Object.freeze({ field: 'profile', action: 'reduced', reason: 'mode-only' }),
  Object.freeze({ field: 'performance', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'provenance', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'operationError', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'cleanupError', action: 'sanitized', reason: 'class-policy' }),
  Object.freeze({ field: 'warnings', action: 'reduced', reason: 'contract-warning-only' }),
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

/* Campos do erro operacional que o registro projeta. Diferente do A11Y, o
   contrato PERF preserva `originalCause` como diagnóstico sanitizado
   (e2e/a11y/perf/core/errors.cjs: "originalCause nunca desaparece"). */
const OPERATION_ERROR_KEYS = Object.freeze([
  'kind', 'name', 'code', 'message', 'requestId', 'operation', 'context', 'originalCause', 'secondary', 'stack', 'omitted',
]);

const REDACTED = '[REDACTED]';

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

function toPerfRecord(request, result) {
  const safeRequestId = pseudonymizeRequestId(result.requestId);
  if (isObject(request) && typeof request.requestId === 'string' && request.requestId !== '') pseudonymizeRequestId(request.requestId);

  if (!isObject(request) || !isObject(result)) {
    throw new TypeError('toPerfRecord requires the request and the Core result');
  }
  return attachMinimizationManifest({
    contractVersion: CONTRACT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    requestId: safeRequestId,
    execution: copyExecution(request.execution),
    target: copyTarget(request.target),
    scenario: isObject(request.scenario) ? { id: tokenOrMask(request.scenario.id) } : null,
    viewport: copyViewport(request.viewport),
    profile: isObject(request.profile) ? { mode: tokenOrMask(request.profile.mode) } : null,
    executionStatus: result.executionStatus,
    performance: pseudonymizeRequestIds(sanitizeValue(result.performance)),
    provenance: pseudonymizeRequestIds(sanitizeValue(result.provenance)),
    operationError: projectOperationError(result.operationError),
    cleanupError: projectOperationError(result.cleanupError ?? null),
    cleanup: null,
    artifacts: [],
    warnings: result.cleanupWarning == null ? [] : sanitizeValue([result.cleanupWarning], { maxString: RECORD_LIMITS.maxWarningLength }),
  });
}

const RECORD_FIELDS = new Set([
  'contractVersion', 'schemaVersion', 'requestId', 'execution', 'target', 'scenario',
  'viewport', 'profile', 'executionStatus', 'performance', 'provenance', 'operationError',
  'cleanupError', 'cleanup', 'artifacts', 'warnings',
]);
const EXECUTION_STATUSES = new Set(['completed', 'incomplete', 'failed', 'rejected']);
const REQUEST_ID = /^req_[0-9a-f]{20}$/;
const ORIENTATIONS = Object.freeze(['portrait', 'landscape']);

/* Limites do registro: espelham o que o sanitizador da política pode emitir
   (profundidade 6, 512 caracteres, 50 itens/chaves) e limitam chaves/avisos. */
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

function isProjectedToken(value) {
  return isSafeToken(value) || value === REDACTED;
}

/* Objeto simples: protótipo Object.prototype ou nulo. Date/Map/Set mudam de
   forma ao serializar e não entram no registro. */
function isPlainObject(value) {
  if (!isObject(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/* Origin normalizada: http(s), sem credenciais/path/query/fragmento. A barra
   final é a forma canônica do sanitizador para URL sem path. */
function isNormalizedOrigin(value) {
  if (typeof value !== 'string' || !value) return false;
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  return parsed.origin === value || parsed.origin + '/' === value;
}

function isRoutePath(value) {
  return typeof value === 'string' && value.startsWith('/')
    && !value.includes('?') && !value.includes('#');
}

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

/* Pedido rejeitado nunca executou: o registro pode não ter os campos
   estruturais do request. Nos demais estados eles existem. */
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

/* Envelope dos payloads de terceiros já sanitizados (performance,
   provenance): null ou objeto simples; a forma interna é definida pela
   capability e pela política de classes, não pelo registro. */
function checkPayload(path, value) {
  if (value === null) return;
  if (!isObject(value)) recordFail('record_shape_invalid', path, 'expected object or null');
  checkSanitized(path, value);
}

/* Fronteira da capability real (cdp-perf-adapter): o produtor emite
   provenance { capabilityId, adapter, protocol, userAgent } e
   performance.meta { capabilityId, reducedMotionActive, reducedMotionForced,
   targetsResolved, truncated, thresholds, ... }. O registro NÃO fecha esses
   objetos (adapters fake têm forma própria legítima), mas tipa e valida os
   campos conhecidos do produtor: chave presente com tipo errado, threshold
   fora da allowlist do request ou relações contraditórias são recusados. */
const PROVENANCE_FIELDS = Object.freeze({ capabilityId: 'string', adapter: 'string', protocol: 'string', userAgent: 'string-or-null' });
const PERFORMANCE_META_FIELDS = Object.freeze({
  capabilityId: 'string',
  reducedMotionActive: 'boolean',
  reducedMotionForced: 'string',
  targetsResolved: 'targets',
  truncated: 'counters',
  sampleIntervalMs: 'number',
});
const THRESHOLD_FIELDS = Object.freeze(['limit', 'observed', 'available', 'exceeded']);

function checkKnownField(path, key, value, kind) {
  if (kind === 'string') {
    if (typeof value !== 'string' || value.length > RECORD_LIMITS.maxString) {
      recordFail('record_shape_invalid', `${path}.${key}`, 'expected a bounded string');
    }
  } else if (kind === 'string-or-null') {
    if (value !== null && (typeof value !== 'string' || value.length > RECORD_LIMITS.maxString)) {
      recordFail('record_shape_invalid', `${path}.${key}`, 'expected a bounded string or null');
    }
  } else if (kind === 'boolean') {
    if (typeof value !== 'boolean') recordFail('record_shape_invalid', `${path}.${key}`, 'expected a boolean');
  } else if (kind === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      recordFail('record_shape_invalid', `${path}.${key}`, 'expected a finite non-negative number');
    }
  } else if (kind === 'targets') {
    /* resolveTabList: null sem alvos pedidos ou array de nomes de abas. */
    if (value === null) return;
    if (!Array.isArray(value) || value.length > RECORD_LIMITS.maxItems) {
      recordFail('record_shape_invalid', `${path}.${key}`, 'expected null or an array of tab names');
    }
    for (const item of value) {
      if (typeof item !== 'string' || item.length === 0 || item.length > RECORD_LIMITS.maxString) {
        recordFail('record_shape_invalid', `${path}.${key}`, 'expected tab names as bounded non-empty strings');
      }
    }
  } else if (kind === 'counters') {
    /* `truncated` é o objeto `dropped` dos buffers: contadores inteiros ≥ 0. */
    if (!isPlainObject(value)) recordFail('record_shape_invalid', `${path}.${key}`, 'expected an object of integer counters');
    const keys = Object.keys(value);
    if (keys.length > RECORD_LIMITS.maxKeys) recordFail('record_shape_invalid', `${path}.${key}`, 'too many counter keys');
    for (const counter of keys) {
      const amount = value[counter];
      if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount < 0) {
        recordFail('record_shape_invalid', `${path}.${key}.${counter}`, 'expected a safe non-negative integer');
      }
    }
  }
}

function checkThresholds(thresholds) {
  if (!isObject(thresholds)) recordFail('record_shape_invalid', 'performance.meta.thresholds', 'expected object');
  for (const [key, entry] of Object.entries(thresholds)) {
    const path = `performance.meta.thresholds.${key}`;
    /* O request só aceita THRESHOLD_KEYS; o record não promove outras chaves. */
    if (!THRESHOLD_KEYS.includes(key)) recordFail('record_shape_invalid', path, 'threshold not allowed by the request contract');
    if (!isObject(entry)) recordFail('record_shape_invalid', path, 'expected a threshold object');
    for (const field of Object.keys(entry)) {
      if (!THRESHOLD_FIELDS.includes(field)) recordFail('record_shape_invalid', `${path}.${field}`, 'unknown threshold field');
    }
    /* evaluateThresholds sempre emite as quatro chaves. */
    for (const field of THRESHOLD_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(entry, field)) {
        recordFail('record_shape_invalid', `${path}.${field}`, 'missing threshold field');
      }
    }
    for (const field of ['limit', 'observed']) {
      const value = entry[field];
      if (value !== null && (typeof value !== 'number' || !Number.isFinite(value))) {
        recordFail('record_shape_invalid', `${path}.${field}`, 'expected a finite number or null');
      }
    }
    if (entry.limit === null) recordFail('record_shape_invalid', `${path}.limit`, 'a declared limit cannot be null');
    if (typeof entry.available !== 'boolean') recordFail('record_shape_invalid', `${path}.available`, 'expected a boolean');
    if (entry.available) {
      if (entry.observed === null) recordFail('record_shape_invalid', `${path}.observed`, 'an available threshold needs an observation');
      if (typeof entry.exceeded !== 'boolean') recordFail('record_shape_invalid', `${path}.exceeded`, 'an available threshold needs a boolean verdict');
      const expected = key === 'minFps' ? entry.observed < entry.limit : entry.observed > entry.limit;
      if (entry.exceeded !== expected) recordFail('record_shape_invalid', `${path}.exceeded`, 'verdict contradicts observed and limit');
    } else {
      if (entry.observed !== null) recordFail('record_shape_invalid', `${path}.observed`, 'an unavailable threshold cannot report an observation');
      if (entry.exceeded !== null) recordFail('record_shape_invalid', `${path}.exceeded`, 'an unavailable threshold cannot report a verdict');
    }
  }
}

function checkPerformance(value) {
  checkPayload('performance', value);
  if (value === null || value.meta === undefined) return;
  if (!isObject(value.meta)) recordFail('record_shape_invalid', 'performance.meta', 'expected object');
  for (const [key, kind] of Object.entries(PERFORMANCE_META_FIELDS)) {
    if (Object.prototype.hasOwnProperty.call(value.meta, key)) {
      checkKnownField('performance.meta', key, value.meta[key], kind);
    }
  }
  if (value.meta.collectedAt !== undefined && !isUtcInstant(value.meta.collectedAt)) {
    recordFail('record_shape_invalid', 'performance.meta.collectedAt', 'expected a UTC instant');
  }
  if (value.meta.thresholds !== undefined) checkThresholds(value.meta.thresholds);
}

function checkProvenance(value) {
  checkPayload('provenance', value);
  if (value === null) return;
  for (const [key, kind] of Object.entries(PROVENANCE_FIELDS)) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      checkKnownField('provenance', key, value[key], kind);
    }
  }
}

function checkOperationError(path, value) {
  if (value === undefined) value = null;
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
  if (value.originalCause !== undefined) checkSanitized(`${path}.originalCause`, value.originalCause);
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
  checkPerformance(record.performance);
  checkProvenance(record.provenance);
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

function serializePerfRecord(record) {
  assertRecordShape(record);
  return JSON.stringify(sanitizeValue(record));
}

function exportPerfRecord(record, gateInput = {}) {
  const sanitized = gateInput.sanitized;
  if (!isSanitizedForDestination(sanitized)) {
    throw new PublicationError('publication_denied', `publication denied: ${sanitized?.reason || 'not_sanitized'}`);
  }
  const artifact = sanitized.value;
  if (!isDeepStrictEqual(record, artifact)) {
    throw new PublicationError('publication_denied', 'publication denied: record_mismatch');
  }
  assertRecordShape(artifact);
  if (gateInput.outputType !== undefined && gateInput.outputType !== 'perf-record') {
    throw new PublicationError('publication_denied', 'publication denied: output_type_mismatch');
  }
  const approval = evaluatePublication({ ...gateInput, artifact });
  if (!isPublicationApproved(approval)) {
    throw new PublicationError('publication_denied', `publication denied: ${approval.reason || 'unknown'}`);
  }
  return JSON.stringify(artifact);
}

module.exports = { toPerfRecord, serializePerfRecord, exportPerfRecord, getMinimizationManifest, assertRecordShape };
