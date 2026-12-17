'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resumirCleanup, montarMeta } = require('../../scripts/cache-meta.cjs');

test('cache reconhece os estados reais de cleanup emitidos pelo teardown', () => {
  assert.equal(resumirCleanup({ firestoreCleanup: 'OK', authCleanup: 'OK', severity: null }).ok, true);
  assert.equal(resumirCleanup({ firestoreCleanup: 'OK', authCleanup: 'OK (já excluída)', severity: null }).ok, true);
  assert.equal(resumirCleanup({ firestoreCleanup: 'OK', authCleanup: 'SKIP-PREEXISTENTE', severity: null }).ok, true);
  assert.equal(resumirCleanup({ firestoreCleanup: 'FAIL', authCleanup: 'OK', severity: null }).ok, false);
  assert.equal(resumirCleanup({ firestoreCleanup: 'OK', authCleanup: 'FAIL', severity: 'CLEANUP_WARNING' }).ok, false);
});

test('metadado explica separadamente por que a execução está incompleta', () => {
  const meta = montarMeta({
    LAST_RUN_FILE: '/caminho/inexistente/last-run.json',
    RESULTS_FILE: '/caminho/inexistente/results.json',
    QA_SUMMARY_FILE: '/caminho/inexistente/qa-summary.json',
  });
  assert.equal(meta.complete, false);
  assert.deepEqual(meta.completeness.missing.sort(), ['last-run.json', 'results.json']);
  assert.equal(meta.cleanup.ok, false);
  assert.equal(meta.reusable, false);
});
