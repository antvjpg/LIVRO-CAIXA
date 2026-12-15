'use strict';

/* F03/F10 (13/12/2026) — o --json-out grava o record canônico validado pelo
 * serializer (nunca JSON.stringify direto) e a limpeza ausente (launch falhou,
 * cleanup null por contrato) não é desreferenciada pelo CLI. */

const { test } = require('node:test');
const assert = require('node:assert/strict');

const { parseArgs, cleanupReleased, cleanupDetail, serializeJsonOut } = require('../runtime/run-axe.cjs');
const { toA11yRecord, serializeA11yRecord } = require('../core/record.cjs');
const { validRequest } = require('./support/valid-request.cjs');

function buildRecord() {
  const request = validRequest({ requestId: 'json-out-1' });
  const result = {
    requestId: request.requestId,
    executionStatus: 'completed',
    accessibility: { state: 'unknown' },
    provenance: { source: 'fake' },
    operationError: null,
  };
  return toA11yRecord(request, result);
}

test('cleanup null (runtime não iniciado) é tratado sem desreferência', () => {
  assert.equal(cleanupReleased(null), false);
  assert.equal(cleanupReleased(undefined), false);
  assert.equal(cleanupReleased({ state: 'failed' }), false);
  assert.equal(cleanupReleased({ state: 'released' }), true);
  assert.equal(cleanupDetail(null), 'runtime não iniciado');
  assert.match(cleanupDetail({ state: 'failed' }), /failed/);
});

test('serializeJsonOut usa o serializer canônico e recusa record inválido', () => {
  const record = buildRecord();
  const text = serializeJsonOut(record);
  assert.deepEqual(JSON.parse(text), JSON.parse(serializeA11yRecord(record)));
  assert.ok(text.endsWith('\n'));
  assert.throws(() => serializeJsonOut({ ...record, executionStatus: 'PASS' }), (error) => error.code === 'record_status_invalid');
  assert.throws(() => serializeJsonOut({}), (error) => error.code === 'record_status_invalid');
});

test('parseArgs mantém os argumentos do CLI', () => {
  const args = parseArgs(['--url', 'https://example.test', '--json-out', 'saida.json', '--store']);
  assert.equal(args.url, 'https://example.test');
  assert.equal(args.jsonOut, 'saida.json');
  assert.equal(args.store, true);
  assert.throws(() => parseArgs(['--desconhecido']), /argumento desconhecido/);
});


test('parseArgs rejects missing values and flags consumed as values', () => {
  for (const args of [
    ['--url'], ['--url', '--store'], ['--tags'], ['--tags', '--store'], ['--tags', ',,,'],
    ['--json-out'], ['--json-out', '--store'], ['--md-out'], ['--md-out', '--store'],
  ]) assert.throws(() => parseArgs(args), /argumento exige/);
});
