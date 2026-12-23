'use strict';

/* B6/B7 (11/12/2026) — armazenamento de evidências por execução.
 *
 * Decisão do proprietário: diretório próprio isolado por runId, manifesto e
 * resumo axe com referências rastreáveis entre si, artefatos fora do
 * código-fonte. O manifesto fica em `proveniencia/` (retenção de 180 dias,
 * classe PROVENIENCIA); o resumo axe fica na raiz da execução (DERIVADO-LOCAL,
 * 30 dias). Nada sensível é persistido: somente ids de regra, impacto,
 * contagens e as entradas canônicas de minimização (campo/ação/motivo). */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { isObject, isSafeToken } = require('../core/shared.cjs');
const { getMinimizationManifest } = require('../core/record.cjs');
const { POLICY_VERSION } = require('../../helpers/api.cjs').policyVocabulary;

const MANIFEST_SCHEMA = 'a11y-minimization-manifest/1.0';
const SUMMARY_SCHEMA = 'axe-summary/1.0';
const RUN_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const MANIFEST_REL = path.posix.join('proveniencia', 'minimization-manifest.json');
const SUMMARY_REL = 'axe-summary.json';

class ArtifactStoreError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ArtifactStoreError';
    this.code = code;
  }
}

function assertRunId(runId) {
  if (typeof runId !== 'string' || !RUN_ID.test(runId) || runId.includes('..')) {
    throw new ArtifactStoreError('invalid_run_id', 'runId must be a safe path segment');
  }
}

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

/* Ordena chaves recursivamente para saída determinística. */
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (isObject(value)) {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = stable(value[key]);
    return out;
  }
  return value;
}

function serializar(value) {
  return `${JSON.stringify(stable(value), null, 2)}\n`;
}

function regras(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter(isObject)
    .map((item) => ({
      id: isSafeToken(item.id) ? item.id.trim() : 'unknown',
      impact: typeof item.impact === 'string' && /^[a-z-]{1,20}$/.test(item.impact) ? item.impact : null,
      count: Number.isInteger(item.count) && item.count >= 0 ? item.count : 0,
    }))
    .sort((a, b) => (a.id === b.id ? String(a.impact).localeCompare(String(b.impact)) : a.id.localeCompare(b.id)));
}

/* Resumo axe estritamente allowlisted: nenhum nó, HTML, texto ou seletor. */
function buildAxeSummary(result) {
  const a = isObject(result.accessibility) ? result.accessibility : {};
  const counts = isObject(a.counts) ? a.counts : {};
  const inteiro = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
  return {
    schemaVersion: SUMMARY_SCHEMA,
    engine: isSafeToken(a.engine) ? a.engine.trim() : 'unknown',
    engineVersion: isSafeToken(a.engineVersion) ? a.engineVersion.trim() : 'redacted',
    state: isSafeToken(a.state) ? a.state : 'unknown',
    tags: Array.isArray(a.tags) ? a.tags.filter(isSafeToken).map((t) => t.trim()).sort() : [],
    counts: {
      violations: inteiro(counts.violations),
      incomplete: inteiro(counts.incomplete),
      inapplicable: inteiro(counts.inapplicable),
      passes: inteiro(counts.passes),
    },
    violations: regras(a.violations),
    incomplete: regras(a.incomplete),
  };
}

function buildManifest(record, summarySha) {
  const entradas = (getMinimizationManifest(record) || [])
    .map((entry) => ({ field: String(entry.field), action: String(entry.action), reason: String(entry.reason) }))
    .sort((a, b) => (a.field === b.field ? a.action.localeCompare(b.action) : a.field.localeCompare(b.field)));
  const token = (v) => (isSafeToken(v) ? v.trim() : 'unknown');
  return {
    schemaVersion: MANIFEST_SCHEMA,
    policyVersion: POLICY_VERSION,
    contractVersion: record.contractVersion,
    recordSchemaVersion: record.schemaVersion,
    requestId: record.requestId,
    entries: entradas,
    execution: {
      executionStatus: record.executionStatus,
      operationError: record.operationError ? { name: token(record.operationError.name), code: token(record.operationError.code) } : null,
      cleanupError: record.cleanupError ? { name: token(record.cleanupError.name), code: token(record.cleanupError.code) } : null,
      cleanupWarning: (record.warnings || []).some((w) => String(w).includes('CLEANUP_WARNING')) ? 'CLEANUP_WARNING' : null,
    },
    references: { axeSummary: { file: SUMMARY_REL, sha256: summarySha } },
  };
}

/* Grava os dois artefatos e devolve caminhos e hashes (sem valores sensíveis). */
function storeRunArtifacts({ baseDir, runId, record, result } = {}) {
  assertRunId(runId);
  if (!isObject(record) || !isObject(result)) throw new ArtifactStoreError('invalid_input', 'record and result are required');
  const runDir = path.join(baseDir, runId);
  const manifestPath = path.join(runDir, MANIFEST_REL);
  const summaryPath = path.join(runDir, SUMMARY_REL);
  fs.mkdirSync(baseDir, { recursive: true, mode: 0o700 });
  const baseStat = fs.lstatSync(baseDir);
  if (!baseStat.isDirectory() || baseStat.isSymbolicLink()) throw new ArtifactStoreError('invalid_base_dir', 'baseDir must be a real directory');
  try {
    fs.mkdirSync(runDir, { mode: 0o700 });
  } catch (error) {
    if (error && error.code === 'EEXIST') throw new ArtifactStoreError('run_dir_exists', 'runId already has an artifact directory; refusing overwrite');
    throw error;
  }
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true, mode: 0o700 });

  const summary = buildAxeSummary(result);
  summary.references = { manifest: { file: MANIFEST_REL, sha256: null, note: 'hash registrado no manifesto' } };
  const summaryText = serializar(summary);
  const summarySha = sha256(summaryText);

  const manifest = buildManifest(record, summarySha);
  const manifestText = serializar(manifest);

  fs.writeFileSync(summaryPath, summaryText, { mode: 0o600 });
  fs.writeFileSync(manifestPath, manifestText, { mode: 0o600 });

  return Object.freeze({
    runDir,
    manifestPath,
    summaryPath,
    manifestSha: sha256(manifestText),
    summarySha,
  });
}

module.exports = {
  MANIFEST_SCHEMA,
  SUMMARY_SCHEMA,
  MANIFEST_REL,
  SUMMARY_REL,
  ArtifactStoreError,
  assertRunId,
  buildAxeSummary,
  buildManifest,
  storeRunArtifacts,
};
