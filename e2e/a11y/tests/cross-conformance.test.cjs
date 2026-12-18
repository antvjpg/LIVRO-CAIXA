'use strict';

/* P13: conformidade cruzada A11Y × PERF sem fundir os contratos.
 * Cada módulo mantém regras próprias; aqui só são verificados invariantes
 * realmente comuns entre os dois records e os dois schemas de erro. */

const test = require('node:test');
const assert = require('node:assert/strict');
const { runCore: a11yRunCore } = require('../core/core.cjs');
const { createFakeAdapter: a11yFakeAdapter } = require('../adapters/fake-adapter.cjs');
const { validRequest: a11yValidRequest } = require('./support/valid-request.cjs');
const {
  toA11yRecord: a11yToRecord,
  serializeA11yRecord: a11ySerialize,
  getMinimizationManifest: a11yManifest,
  assertRecordShape: a11yShape,
} = require('../core/record.cjs');
const {
  normalizeOperationError: a11yError,
} = require('../core/errors.cjs');
const {
  toPerfRecord: perfToRecord,
  serializePerfRecord: perfSerialize,
  getMinimizationManifest: perfManifest,
  assertRecordShape: perfShape,
} = require('../perf/core/record.cjs');
const {
  normalizeOperationError: perfError,
} = require('../perf/core/errors.cjs');
const { validRequest: perfValidRequest } = require('../perf/tests/support/valid-request.cjs');
const a11yShared = require('../core/shared.cjs');
const perfShared = require('../perf/core/shared.cjs');

const CANARY = 'CANARY-CROSS-CONFORMANCE';

async function buildRecords() {
  const a11yRequest = a11yValidRequest({ requestId: 'cross-1' });
  const a11yResult = await a11yRunCore(a11yRequest, a11yFakeAdapter({
    accessibility: { state: 'unknown', meta: { token: CANARY } },
    provenance: { source: 'fake', authorization: CANARY },
  }));
  const a11yRecord = a11yToRecord(a11yRequest, a11yResult);

  const perfRequest = perfValidRequest({ requestId: 'cross-1' });
  const perfRecord = perfToRecord(perfRequest, {
    requestId: 'cross-1',
    executionStatus: 'completed',
    performance: { component: { measures: [] }, meta: { token: CANARY } },
    provenance: { capabilityId: 'fake' },
    operationError: null,
  });
  return { a11yRecord, perfRecord };
}

test('both records share identity, minimization and no-PASS invariants', async () => {
  const { a11yRecord, perfRecord } = await buildRecords();

  assert.match(a11yRecord.requestId, /^req_[0-9a-f]{20}$/);
  assert.match(perfRecord.requestId, /^req_[0-9a-f]{20}$/);
  assert.equal(a11yRecord.contractVersion, perfRecord.contractVersion);
  /* Identidade de schema é deliberadamente distinta, não acidental. */
  assert.notEqual(a11yRecord.schemaVersion, perfRecord.schemaVersion);

  for (const [record, manifest] of [[a11yRecord, a11yManifest], [perfRecord, perfManifest]]) {
    assert.equal(record.cleanup, null);
    assert.deepEqual(record.artifacts, []);
    assert.ok(!JSON.stringify(record).includes('PASS'));
    for (const entry of manifest(record)) assert.deepEqual(Object.keys(entry).sort(), ['action', 'field', 'reason']);
  }

  /* Campo de topo desconhecido é recusado com o mesmo código nos dois. */
  for (const [shape, record] of [[a11yShape, a11yRecord], [perfShape, perfRecord]]) {
    assert.throws(() => shape({ ...record, extra: true }), (error) => error.code === 'record_shape_invalid');
    assert.throws(() => shape({ ...record, executionStatus: 'PASS' }), (error) => error.code === 'record_status_invalid');
  }
});

test('both records sanitize nested canaries and keep the same opaque reference format', async () => {
  const { a11yRecord, perfRecord } = await buildRecords();

  assert.ok(!a11ySerialize(a11yRecord).includes(CANARY));
  assert.ok(!perfSerialize(perfRecord).includes(CANARY));
  assert.equal(a11yShared.OPAQUE_REF.source, perfShared.OPAQUE_REF.source);
});

test('both error schemas share the stable shape and drop unknown fields', () => {
  const input = { name: 'crossFailure', requestId: 'raw-request', secret: CANARY, extra: 1 };
  const a11y = a11yError(input, 'fallback', 'fallback message', 'raw-request');
  const perf = perfError(input, 'fallback', 'fallback message', 'raw-request');

  assert.deepEqual(Object.keys(a11y).sort(), Object.keys(perf).sort());
  for (const error of [a11y, perf]) {
    assert.match(error.requestId, /^req_[0-9a-f]{20}$/);
    assert.equal(Object.prototype.hasOwnProperty.call(error, 'extra'), false);
    assert.ok(!JSON.stringify(error).includes(CANARY));
  }
});
