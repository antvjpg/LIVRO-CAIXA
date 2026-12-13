'use strict';

/* C.O.D.E. PERF Alpha-01 — versões e classificação de mudanças.
 *
 * contractVersion e schemaVersion são identificadores opacos e distintos.
 * O vocabulário de policy (e2e/helpers/policy-vocabulary.cjs) ainda não possui
 * entrada de performance; por isso o Alpha-01 não depende de POLICY_VERSION.
 * A allowlist de capability do PERF é local ao módulo ('fake', 'cdp'),
 * conforme o contrato C.O.D.E. PERF. Registrar a policy de performance é
 * etapa posterior, com aprovação do proprietário.
 */

const CONTRACT_VERSION = '1.0.0';
const SCHEMA_VERSION = 'perf-result/1.0';

const SUPPORTED_CONTRACT_VERSIONS = new Set([CONTRACT_VERSION]);
const SUPPORTED_SCHEMA_VERSIONS = new Set([SCHEMA_VERSION]);

const CHANGE_CLASSIFICATION = Object.freeze({
  editorial: 'no-new-version',
  optional_field: 'additive',
  required_field: 'incompatible',
  removed_field: 'incompatible',
  renamed_field: 'incompatible',
  type_change: 'incompatible',
  enum_removed: 'incompatible',
  semantics_change: 'incompatible',
  invariant_weakened: 'incompatible',
  new_persisted_schema: 'schema-version',
});

class VersionError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'VersionError';
    this.code = code;
  }
}

function isSupportedContractVersion(value) {
  return typeof value === 'string' && SUPPORTED_CONTRACT_VERSIONS.has(value);
}

function isSupportedSchemaVersion(value) {
  return typeof value === 'string' && SUPPORTED_SCHEMA_VERSIONS.has(value);
}

function assertSupportedContractVersion(value) {
  if (!isSupportedContractVersion(value)) {
    throw new VersionError('contract_version_unsupported', `unsupported contractVersion: ${String(value)}`);
  }
  return value;
}

function assertSupportedSchemaVersion(value) {
  if (!isSupportedSchemaVersion(value)) {
    throw new VersionError('schema_version_unsupported', `unsupported schemaVersion: ${String(value)}`);
  }
  return value;
}

function classifyChange(kind) {
  if (!Object.prototype.hasOwnProperty.call(CHANGE_CLASSIFICATION, kind)) {
    throw new VersionError('unknown_change_kind', `unknown change kind: ${String(kind)}`);
  }
  return CHANGE_CLASSIFICATION[kind];
}

module.exports = {
  CONTRACT_VERSION,
  SCHEMA_VERSION,
  SUPPORTED_CONTRACT_VERSIONS,
  SUPPORTED_SCHEMA_VERSIONS,
  CHANGE_CLASSIFICATION,
  VersionError,
  isSupportedContractVersion,
  isSupportedSchemaVersion,
  assertSupportedContractVersion,
  assertSupportedSchemaVersion,
  classifyChange,
};
