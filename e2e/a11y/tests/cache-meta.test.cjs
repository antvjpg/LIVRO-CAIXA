'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resumirCleanup, montarMeta, resumirPlaywright } = require('../../scripts/cache-meta.cjs');
const { decidirCache, SCHEMA: DECISAO_SCHEMA } = require('../../scripts/cache-decision.cjs');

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

test('cache conta BLOCKED pelo classificador do relatório e não reutiliza run contaminada', () => {
  const resultados = {
    stats: { unexpected: 1, flaky: 0, skipped: 1 },
    suites: [{
      specs: [
        {
          tests: [{
            status: 'unexpected',
            results: [{ status: 'failed', error: { message: 'Error: BLOCKED: cota do Firestore esgotada (HTTP 429)' } }],
          }],
        },
        { tests: [{ status: 'skipped', results: [] }] },
      ],
    }],
  };
  const resumo = resumirPlaywright(resultados);
  assert.equal(resumo.blocked, 2, 'BLOCKED explícito e skip sem anotação são bloqueios');
  assert.equal(resumo.failed, 1, 'stats.unexpected é preservado para reexecução seletiva');
  assert.equal(resumo.skipped, 1, 'stats.skipped é preservado; o bloqueio também é contado em blocked');

  const meta = montarMeta({
    LAST_RUN_FILE: '/caminho/inexistente/last-run.json',
    RESULTS_FILE: '/caminho/inexistente/results.json',
    QA_SUMMARY_FILE: '/caminho/inexistente/qa-summary.json',
  });
  assert.equal(typeof meta.blocked, 'number');
  const decisao = decidirCache({
    meta: {
      ...meta,
      schemaVersion: DECISAO_SCHEMA,
      branch: 'refs/heads/main',
      sha: 'sha-atual',
      lockHash: 'lock',
      complete: true,
      reusable: true,
      cleanup: { ok: true },
      failed: 1,
      flaky: 0,
      skipped: 0,
      blocked: resumo.blocked,
    },
    atual: { ref: 'refs/heads/main', sha: 'sha-atual', lockHash: 'lock' },
    lastRunValido: true,
  });
  assert.equal(decisao.reason, 'blocked');
});
