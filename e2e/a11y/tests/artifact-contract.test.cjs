'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runCore } = require('../core/core.cjs');
const { createFakeAdapter } = require('../adapters/fake-adapter.cjs');
const { validRequest } = require('./support/valid-request.cjs');
const { toA11yRecord, assertRecordShape } = require('../core/record.cjs');
const {
  OUTPUT_KINDS,
  ArtifactSchemaError,
  assertArtifactOfType,
  assertOutputTypeFor,
} = require('../core/artifact-contract.cjs');

function rejects(fn, code) {
  assert.throws(fn, (error) => error instanceof ArtifactSchemaError && (code === undefined || error.code === code));
}

async function buildRecord() {
  const request = validRequest({ requestId: 'schema-1' });
  const result = await runCore(request, createFakeAdapter({ accessibility: { state: 'unknown' }, provenance: { source: 'fake' } }));
  return toA11yRecord(request, result);
}

const ERROR_SUMMARY = Object.freeze({
  contractVersion: '1.0.0',
  schemaVersion: 'a11y-result/1.0',
  requestId: 'req_0123456789abcdefabcd',
  capability: 'collectAccessibility',
  purpose: 'error-summary',
  destination: 'local-private',
  classification: 'C2',
  executionStatus: 'failed',
  errorCount: 1,
  errors: [{ name: 'OperationError', code: 'collect_failed', message: 'coleta falhou', requestId: 'req_0123456789abcdefabcd' }],
  truncated: false,
});

const MANIFEST = Object.freeze({
  contractVersion: '1.0.0',
  schemaVersion: 'a11y-result/1.0',
  policyVersion: 'b6/1',
  capability: 'collectAccessibility',
  purpose: 'evidence-manifest',
  destination: 'local-private',
  classification: 'C1',
  generatedAt: '2026-12-11T12:00:00Z',
  entries: [{
    artifactId: 'artifact:0123456789abcdef',
    mediaType: 'application/json',
    bytes: 128,
    digest: { algorithm: 'sha256', value: 'a'.repeat(64) },
    classification: 'C1',
    state: 'PRESENTE E VERIFICÁVEL',
    reproducibility: 'REPRODUZIDO',
  }],
  summary: { total: 1, verified: 1, unverified: 0, conflict: 0 },
});

const REPORT = Object.freeze({
  contractVersion: '1.0.0',
  schemaVersion: 'a11y-result/1.0',
  reportId: 'report:0123456789abcdef',
  generatedAt: '2026-12-11T12:00:00Z',
  capability: 'collectAccessibility',
  purpose: 'report',
  destination: 'local-private',
  classification: 'C1',
  sourceManifest: 'artifact:0123456789abcdef',
  executionStatus: 'completed',
  totals: { runs: 2, passed: 1, failed: 1, skipped: 0, blocked: 0 },
  sections: [{ title: 'Resumo', state: 'PRESENTE E VERIFICÁVEL', count: 2 }],
  warnings: [],
});

test('every output type has a closed schema and accepts a valid artifact', async () => {
  const record = await buildRecord();
  assert.deepEqual(OUTPUT_KINDS, ['a11y-record', 'error-summary', 'evidence-manifest', 'derived-report']);
  assert.equal(assertArtifactOfType('a11y-record', record, { assertRecordShape }).ok, true);
  assert.equal(assertArtifactOfType('error-summary', ERROR_SUMMARY).ok, true);
  assert.equal(assertArtifactOfType('evidence-manifest', MANIFEST).ok, true);
  assert.equal(assertArtifactOfType('derived-report', REPORT).ok, true);
});

test('unknown top-level field is rejected for each non-record type', () => {
  rejects(() => assertArtifactOfType('error-summary', { ...ERROR_SUMMARY, extra: 1 }), 'schema_unknown_field');
  rejects(() => assertArtifactOfType('evidence-manifest', { ...MANIFEST, extra: 1 }), 'schema_unknown_field');
  rejects(() => assertArtifactOfType('derived-report', { ...REPORT, extra: 1 }), 'schema_unknown_field');
});

test('nested objects are validated, not only the top level', () => {
  const nested = { ...ERROR_SUMMARY, errors: [{ name: 'OperationError', message: 'x', smuggled: { deep: 'object' } }] };
  rejects(() => assertArtifactOfType('error-summary', nested), 'schema_unknown_field');

  const badDigest = { ...MANIFEST, entries: [{ ...MANIFEST.entries[0], digest: { algorithm: 'md5', value: 'a'.repeat(64) } }] };
  rejects(() => assertArtifactOfType('evidence-manifest', badDigest), 'schema_enum');

  const badSection = { ...REPORT, sections: [{ title: 'x', state: 'PASS', count: 1 }] };
  rejects(() => assertArtifactOfType('derived-report', badSection), 'schema_enum');
});

test('types, enums and limits are enforced', () => {
  rejects(() => assertArtifactOfType('error-summary', { ...ERROR_SUMMARY, errorCount: -1 }), 'schema_type');
  rejects(() => assertArtifactOfType('error-summary', { ...ERROR_SUMMARY, executionStatus: 'PASS' }), 'schema_enum');
  rejects(() => assertArtifactOfType('error-summary', { ...ERROR_SUMMARY, errors: Array.from({ length: 21 }, () => ({ name: 'E', message: 'm' })) }), 'schema_limit');
  rejects(() => assertArtifactOfType('evidence-manifest', { ...MANIFEST, generatedAt: '11/12/2026' }), 'schema_format');
  rejects(() => assertArtifactOfType('derived-report', { ...REPORT, destination: 'public' }), 'schema_enum');
  rejects(() => assertArtifactOfType('error-summary', { ...ERROR_SUMMARY, requestId: 'raw-id' }), 'schema_format');
});

test('required fields and cardinality are enforced per type', () => {
  const { errors: _omitErrors, ...semErros } = ERROR_SUMMARY;
  rejects(() => assertArtifactOfType('error-summary', semErros), 'schema_missing_field');
  const { entries: _omitEntries, ...semEntradas } = MANIFEST;
  rejects(() => assertArtifactOfType('evidence-manifest', semEntradas), 'schema_missing_field');
  const { totals: _omitTotals, ...semTotais } = REPORT;
  rejects(() => assertArtifactOfType('derived-report', semTotais), 'schema_missing_field');
  rejects(() => assertArtifactOfType('derived-report', {
    ...REPORT,
    sections: Array.from({ length: 21 }, () => ({ title: 'x', state: 'INCOMPLETO', count: 1 })),
  }), 'schema_limit');
  rejects(() => assertArtifactOfType('derived-report', { ...REPORT, warnings: Array.from({ length: 21 }, () => 'w') }), 'schema_limit');
});

test('capability/purpose/destination/classification are bound to the central policy', () => {
  rejects(() => assertArtifactOfType('evidence-manifest', { ...MANIFEST, destination: 'ci-cache' }), 'schema_policy');
  rejects(() => assertArtifactOfType('evidence-manifest', { ...MANIFEST, destination: 'public' }), 'schema_policy');
  rejects(() => assertArtifactOfType('evidence-manifest', { ...MANIFEST, purpose: 'export' }), 'schema_policy');
  rejects(() => assertArtifactOfType('evidence-manifest', { ...MANIFEST, classification: 'C3' }), 'schema_policy');
  rejects(() => assertArtifactOfType('derived-report', { ...REPORT, capability: 'otherCapability' }), 'schema_policy');
  rejects(() => assertArtifactOfType('derived-report', { ...REPORT, classification: 'C3' }), 'schema_policy');
  assert.equal(assertArtifactOfType('evidence-manifest', MANIFEST).ok, true);
  assert.equal(assertArtifactOfType('derived-report', REPORT).ok, true);
});

test('unknown output type is refused instead of defaulted', () => {
  rejects(() => assertArtifactOfType('PASS', {}), 'schema_output_type');
  rejects(() => assertArtifactOfType('record', {}), 'schema_output_type');
});

test('output type is bound to capability and purpose', () => {
  assert.equal(assertOutputTypeFor('collectAccessibility', 'record', 'a11y-record'), 'a11y-record');
  assert.equal(assertOutputTypeFor('collectAccessibility', 'report', 'derived-report'), 'derived-report');
  rejects(() => assertOutputTypeFor('collectAccessibility', 'record', 'derived-report'), 'schema_output_type');
  rejects(() => assertOutputTypeFor('collectAccessibility', 'export', 'derived-report'), 'schema_purpose');
  rejects(() => assertOutputTypeFor('unknown', 'record', 'a11y-record'), 'schema_capability');
});

test('a11y-record delegates to the canonical record contract', async () => {
  const record = await buildRecord();
  rejects(() => assertArtifactOfType('a11y-record', { ...record, extra: true }, { assertRecordShape }), 'schema_record');
  rejects(() => assertArtifactOfType('a11y-record', record, {}), 'schema_internal');
});

test('F05: policyVersion do registry e summary reconciliado com as entradas', () => {
  rejects(() => assertArtifactOfType('evidence-manifest', { ...MANIFEST, policyVersion: 'b6/99' }), 'schema_policy');
  rejects(() => assertArtifactOfType('evidence-manifest', { ...MANIFEST, summary: { total: 999, verified: 1, unverified: 0, conflict: 0 } }), 'schema_inconsistent');
  rejects(() => assertArtifactOfType('evidence-manifest', { ...MANIFEST, summary: { total: 1, verified: 0, unverified: 1, conflict: 0 } }), 'schema_inconsistent');
  rejects(() => assertArtifactOfType('error-summary', { ...ERROR_SUMMARY, destination: 'public' }), 'schema_policy');
  assertArtifactOfType('error-summary', ERROR_SUMMARY);
});

test('F05: error-summary sem os campos de política é rejeitado', () => {
  const { purpose, ...semPurpose } = ERROR_SUMMARY;
  rejects(() => assertArtifactOfType('error-summary', semPurpose), 'schema_missing_field');
  rejects(() => assertArtifactOfType('error-summary', { ...ERROR_SUMMARY, purpose: 'export', destination: 'public' }), 'schema_policy');
});

test('F05: cada campo de política do error-summary é obrigatório e a combinação é validada', () => {
  for (const campo of ['capability', 'purpose', 'destination', 'classification']) {
    const incompleto = { ...ERROR_SUMMARY };
    delete incompleto[campo];
    rejects(() => assertArtifactOfType('error-summary', incompleto), 'schema_missing_field');
  }
  rejects(() => assertArtifactOfType('error-summary', { ...ERROR_SUMMARY, capability: 'outraCapability' }), 'schema_policy');
  rejects(() => assertArtifactOfType(
    'error-summary',
    { ...ERROR_SUMMARY, purpose: 'report', destination: 'public', classification: 'C3' }
  ), 'schema_policy');
  assertArtifactOfType('error-summary', ERROR_SUMMARY);
});
