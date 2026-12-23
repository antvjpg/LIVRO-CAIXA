'use strict';

/* B6/C05/C10 (11/12/2026) — schema semântico fechado por outputType.
 *
 * O sanitizador limpa valores, mas não prova que cada tipo de artefato tenha
 * a estrutura e o conteúdo autorizados. Este contrato fecha esse intervalo:
 * por composição, valida o registro A11Y, o resumo de erro, o manifesto de
 * evidências e o relatório derivado. Campo, tipo, limite ou enum fora do
 * contrato são recusados; nunca há correção silenciosa nem preenchimento de
 * default que mude o significado.
 *
 * Reutiliza (não duplica): CAPABILITY_POLICIES/PURPOSES/DESTINATIONS/CLASSES
 * de helpers/policy-vocabulary.cjs; predicados de core/shared.cjs; e o shape do
 * registro de core/record.cjs via assertRecordShape.
 */

const {
  CLASSES, DESTINATIONS, PURPOSES, CAPABILITY_POLICIES, policyRegistryEntry,
} = require('../../helpers/api.cjs').policyVocabulary;
const {
  isObject, isNonEmptyString, isSafeToken, isUtcInstant, valueKind,
  SHA256_HEX, UTC_DAY,
} = require('./shared.cjs');
const { evaluatePurposeDestination } = require('./classification.cjs');

const OUTPUT_KINDS = Object.freeze(['a11y-record', 'error-summary', 'evidence-manifest', 'derived-report']);
const EXECUTION_STATUSES = Object.freeze(['completed', 'incomplete', 'failed', 'rejected']);
const EVIDENCE_STATES = Object.freeze([
  'PRESENTE E VERIFICÁVEL',
  'PRESENTE, INTEGRIDADE NÃO VERIFICADA',
  'DECLARADO, NÃO LOCALIZADO',
  'INCOMPLETO',
  'NÃO VERIFICADO',
  'EM CONFLITO',
]);
const REPRODUCIBILITY_STATES = Object.freeze(['REPRODUZIDO', 'NÃO REPRODUZIDO', 'NÃO TENTADO']);

/* Versões são identificadores opacos (não tokens): semântica numérica/formato. */
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;
const SCHEMA_PATTERN = /^[a-z][a-z0-9-]*\/\d+\.\d+$/;

const LIMITS = Object.freeze({
  maxDepth: 8,
  maxKeys: 64,
  maxItems: 100,
  maxString: 2000,
  maxWarnings: 20,
});

class ArtifactSchemaError extends Error {
  constructor(code, path, message) {
    super(`${path}: ${message}`);
    this.name = 'ArtifactSchemaError';
    this.code = code;
    this.path = path;
  }
}

/* ------------------------------------------------------------------ */
/* Primitivas de validação (não acumulam estado entre chamadas)         */
/* ------------------------------------------------------------------ */

function fail(path, message, code = 'schema_invalid') {
  throw new ArtifactSchemaError(code, path, message);
}

function expectType(path, value, kind) {
  const actual = valueKind(value);
  if (actual !== kind) fail(path, `expected ${kind}, got ${actual}`, 'schema_type');
}

function expectEnum(path, value, allowed) {
  if (!allowed.includes(value)) fail(path, `value not allowed: ${String(value)}`, 'schema_enum');
}

function expectToken(path, value, { nullable = false } = {}) {
  if (value === null && nullable) return;
  if (!isSafeToken(value)) fail(path, 'expected a safe token', 'schema_token');
}

function expectString(path, value, { max = LIMITS.maxString, nullable = false, pattern = null } = {}) {
  if (value === null && nullable) return;
  if (typeof value !== 'string') fail(path, `expected string, got ${valueKind(value)}`, 'schema_type');
  if (value.length > max) fail(path, `string exceeds ${max} characters`, 'schema_limit');
  if (pattern && !pattern.test(value)) fail(path, 'string does not match the required format', 'schema_format');
}

function checkDepth(path, depth) {
  if (depth > LIMITS.maxDepth) fail(path, `exceeds max depth ${LIMITS.maxDepth}`, 'schema_limit');
}

/* Objeto com chaves exatamente iguais a `schema`: obrigatórias presentes e
   nenhuma chave desconhecida. Campos marcados opcionais podem faltar. */
function expectObject(path, value, schema, depth) {
  checkDepth(path, depth);
  expectType(path, value, 'object');
  const keys = Object.keys(value);
  if (keys.length > LIMITS.maxKeys) fail(path, `exceeds ${LIMITS.maxKeys} keys`, 'schema_limit');
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(schema, key)) {
      fail(`${path}.${key}`, 'field not allowed', 'schema_unknown_field');
    }
  }
  for (const [key, spec] of Object.entries(schema)) {
    const present = Object.prototype.hasOwnProperty.call(value, key);
    if (!present) {
      if (spec.optional) continue;
      fail(`${path}.${key}`, 'required field missing', 'schema_missing_field');
    }
    validateSpec(`${path}.${key}`, value[key], spec, depth + 1);
  }
}

function expectArray(path, value, itemSpec, depth, { max = LIMITS.maxItems } = {}) {
  checkDepth(path, depth);
  expectType(path, value, 'array');
  if (value.length > max) fail(path, `exceeds ${max} items`, 'schema_limit');
  value.forEach((item, index) => validateSpec(`${path}[${index}]`, item, itemSpec, depth + 1));
}

/* Especificação declarativa de um campo. */
function validateSpec(path, value, spec, depth) {
  switch (spec.kind) {
    case 'enum': return expectEnum(path, value, spec.values);
    case 'token': return expectToken(path, value, spec);
    case 'string': return expectString(path, value, spec);
    case 'integer':
      if (!Number.isInteger(value) || (spec.min !== undefined && value < spec.min)) {
        fail(path, spec.min !== undefined ? `expected integer >= ${spec.min}` : 'expected integer', 'schema_type');
      }
      return;
    case 'boolean': return expectType(path, value, 'boolean');
    case 'day': return expectString(path, value, { max: 10, pattern: UTC_DAY });
    case 'instant': {
      if (!isUtcInstant(value)) fail(path, 'expected an ISO instant', 'schema_format');
      return;
    }
    case 'object': return expectObject(path, value, spec.fields, depth);
    case 'array': return expectArray(path, value, spec.items, depth, { max: spec.max });
    case 'record': {
      // Delega ao contrato canônico do registro (sem duplicar a lista de campos).
      spec.assert(path, value);
      return;
    }
    case 'any-sanitized':
      // Valor já sanitizado; ainda limitado em profundidade e tamanho textual.
      checkDepth(path, depth);
      if (typeof value === 'string' && value.length > LIMITS.maxString) {
        fail(path, `string exceeds ${LIMITS.maxString} characters`, 'schema_limit');
      }
      return;
    default:
      return fail(path, `unknown spec kind ${String(spec.kind)}`, 'schema_internal');
  }
}

/* ------------------------------------------------------------------ */
/* Especificações por outputType                                       */
/* ------------------------------------------------------------------ */

const ERROR_SUMMARY_FIELDS = Object.freeze({
  contractVersion: { kind: 'string', max: 32, pattern: VERSION_PATTERN },
  schemaVersion: { kind: 'string', max: 64, pattern: SCHEMA_PATTERN },
  requestId: { kind: 'string', max: 80, pattern: /^req_[0-9a-f]{20}$/ },
  capability: { kind: 'token' },
  purpose: { kind: 'enum', values: PURPOSES },
  destination: { kind: 'enum', values: DESTINATIONS },
  classification: { kind: 'enum', values: CLASSES },
  executionStatus: { kind: 'enum', values: EXECUTION_STATUSES },
  errorCount: { kind: 'integer', min: 0 },
  errors: {
    kind: 'array',
    max: 20,
    items: {
      kind: 'object',
      fields: {
        kind: { kind: 'token', optional: true },
        name: { kind: 'token' },
        code: { kind: 'token', optional: true },
        message: { kind: 'string' },
        requestId: { kind: 'string', max: 80, pattern: /^req_[0-9a-f]{20}$/, optional: true },
        operation: { kind: 'token', optional: true },
        stack: { kind: 'string', optional: true },
      },
    },
  },
  truncated: { kind: 'boolean' },
});

const EVIDENCE_STATES_SPEC = { kind: 'enum', values: EVIDENCE_STATES };
const REPRODUCIBILITY_SPEC = { kind: 'enum', values: REPRODUCIBILITY_STATES };

const EVIDENCE_MANIFEST_FIELDS = Object.freeze({
  contractVersion: { kind: 'string', max: 32, pattern: VERSION_PATTERN },
  schemaVersion: { kind: 'string', max: 64, pattern: SCHEMA_PATTERN },
  policyVersion: { kind: 'string', max: 32, pattern: /^b6\/\d+$/ },
  capability: { kind: 'token' },
  purpose: { kind: 'enum', values: PURPOSES },
  destination: { kind: 'enum', values: DESTINATIONS },
  classification: { kind: 'enum', values: CLASSES },
  generatedAt: { kind: 'instant' },
  entries: {
    kind: 'array',
    max: 100,
    items: {
      kind: 'object',
      fields: {
        artifactId: { kind: 'string', max: 80, pattern: /^artifact:(?:[0-9a-f]{16}|[0-9a-f-]{36})$/i },
        mediaType: { kind: 'enum', values: Object.freeze(['application/json']) },
        bytes: { kind: 'integer', min: 0 },
        digest: {
          kind: 'object',
          fields: {
            algorithm: { kind: 'enum', values: Object.freeze(['sha256']) },
            value: { kind: 'string', max: 64, pattern: SHA256_HEX },
          },
        },
        classification: { kind: 'enum', values: CLASSES },
        state: EVIDENCE_STATES_SPEC,
        reproducibility: REPRODUCIBILITY_SPEC,
      },
    },
  },
  summary: {
    kind: 'object',
    fields: {
      total: { kind: 'integer', min: 0 },
      verified: { kind: 'integer', min: 0 },
      unverified: { kind: 'integer', min: 0 },
      conflict: { kind: 'integer', min: 0 },
    },
  },
});

const DERIVED_REPORT_FIELDS = Object.freeze({
  contractVersion: { kind: 'string', max: 32, pattern: VERSION_PATTERN },
  schemaVersion: { kind: 'string', max: 64, pattern: SCHEMA_PATTERN },
  reportId: { kind: 'string', max: 80, pattern: /^report:[0-9a-f]{16}$/ },
  generatedAt: { kind: 'instant' },
  capability: { kind: 'token' },
  purpose: { kind: 'enum', values: Object.freeze(['report']) },
  destination: { kind: 'enum', values: Object.freeze(['local-private']) },
  classification: { kind: 'enum', values: CLASSES },
  sourceManifest: { kind: 'string', max: 80, pattern: /^artifact:(?:[0-9a-f]{16}|[0-9a-f-]{36})$/i },
  executionStatus: { kind: 'enum', values: EXECUTION_STATUSES },
  totals: {
    kind: 'object',
    fields: {
      runs: { kind: 'integer', min: 0 },
      passed: { kind: 'integer', min: 0 },
      failed: { kind: 'integer', min: 0 },
      skipped: { kind: 'integer', min: 0 },
      blocked: { kind: 'integer', min: 0 },
    },
  },
  sections: {
    kind: 'array',
    max: 20,
    items: {
      kind: 'object',
      fields: {
        title: { kind: 'string', max: 120 },
        state: { kind: 'enum', values: Object.freeze(['NÃO VERIFICADO', 'INCOMPLETO', 'EM CONFLITO', 'PRESENTE E VERIFICÁVEL']) },
        count: { kind: 'integer', min: 0 },
      },
    },
  },
  warnings: { kind: 'array', max: LIMITS.maxWarnings, items: { kind: 'string', max: 300 } },
});

/* F05: o manifesto declara a versão da política; ela precisa existir e estar
 * ativa no registry (a mesma fonte que o gate consulta), não apenas casar o
 * regex. O summary precisa fechar com as entradas. */
function checkManifestPolicy(path, value) {
  const entry = policyRegistryEntry(value.policyVersion);
  if (!entry || entry.status !== 'active') {
    fail(`${path}.policyVersion`, 'policyVersion is not active in the registry', 'schema_policy');
  }
  const entries = value.entries;
  const verified = entries.filter((entryItem) => entryItem.state === 'PRESENTE E VERIFICÁVEL').length;
  const conflict = entries.filter((entryItem) => entryItem.state === 'EM CONFLITO').length;
  const expected = { total: entries.length, verified, conflict, unverified: entries.length - verified - conflict };
  for (const key of Object.keys(expected)) {
    if (value.summary[key] !== expected[key]) {
      fail(`${path}.summary.${key}`, `summary.${key} does not match entries (expected ${expected[key]})`, 'schema_inconsistent');
    }
  }
}

function assertPolicyBinding(path, value) {
  if (!isObject(value)) return;
  if (!['capability', 'purpose', 'destination', 'classification'].every((field) => isNonEmptyString(value[field]))) return;
  const decision = evaluatePurposeDestination({
    capability: value.capability,
    purpose: value.purpose,
    destination: value.destination,
    classification: value.classification,
  });
  if (decision.decision === 'denied') {
    fail(path, `capability/purpose/destination denied: ${decision.reason}`, 'schema_policy');
  }
}

function assertA11yRecord(path, value, assertRecordShape) {
  try {
    assertRecordShape(value);
  } catch (error) {
    fail(path, `record contract rejected: ${error.code || error.name || 'invalid'}`, 'schema_record');
  }
}

const SPECS = Object.freeze({
  'a11y-record': (path, value, deps) => assertA11yRecord(path, value, deps.assertRecordShape),
  'error-summary': (path, value) => expectObject(path, value, ERROR_SUMMARY_FIELDS, 0),
  'evidence-manifest': (path, value) => {
    expectObject(path, value, EVIDENCE_MANIFEST_FIELDS, 0);
    checkManifestPolicy(path, value);
  },
  'derived-report': (path, value) => expectObject(path, value, DERIVED_REPORT_FIELDS, 0),
});

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

function assertArtifactOfType(outputType, value, deps = {}) {
  if (!OUTPUT_KINDS.includes(outputType)) fail('$outputType', `unknown outputType: ${String(outputType)}`, 'schema_output_type');
  const spec = SPECS[outputType];
  if (outputType === 'a11y-record' && typeof deps.assertRecordShape !== 'function') {
    fail('$', 'a11y-record validation requires the canonical record contract', 'schema_internal');
  }
  spec('$', value, deps);
  assertPolicyBinding('$', value);
  return Object.freeze({ ok: true, outputType });
}

/* Um artefato só é autorizável se o outputType casar com a capability e a
   finalidade registradas na política aprovada. */
function assertOutputTypeFor(capability, purpose, outputType) {
  const policy = CAPABILITY_POLICIES[capability];
  if (!policy) fail('$capability', 'capability is not registered', 'schema_capability');
  const expected = policy.outputTypes && policy.outputTypes[purpose];
  if (!expected) fail('$purpose', 'purpose has no output type for this capability', 'schema_purpose');
  if (expected !== outputType) fail('$outputType', `expected ${expected} for ${capability}/${purpose}`, 'schema_output_type');
  return expected;
}

module.exports = {
  OUTPUT_KINDS,
  LIMITS,
  ArtifactSchemaError,
  assertArtifactOfType,
  assertOutputTypeFor,
};
