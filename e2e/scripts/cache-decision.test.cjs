'use strict';

/* C.O.D.E. E2E — testes da decisão de cache (sem GitHub, sem navegador). */

const test = require('node:test');
const assert = require('node:assert/strict');
const { decidirCache, SCHEMA } = require('./cache-decision.cjs');

const atual = { ref: 'refs/heads/feat/code-accessibility', sha: 'sha-500', lockHash: 'lock-1' };

function meta(extra = {}) {
  return {
    schemaVersion: SCHEMA,
    branch: atual.ref,
    sha: atual.sha,
    lockHash: atual.lockHash,
    complete: true,
    reusable: true,
    cleanup: { ok: true },
    blocked: 0,
    flaky: 0,
    skipped: 0,
    failed: 5,
    runId: '500',
    ...extra,
  };
}

const decidir = (m, lastRunValido = true, a = atual) => decidirCache({ meta: m, atual: a, lastRunValido });

test('mesmo SHA, lock igual, sem blocked/flaky → LAST-FAILED', () => {
  assert.deepEqual(decidir(meta()), { mode: 'LAST-FAILED', reason: 'mesmo_sha_limpo' });
});

test('SHA diferente → FULL', () => {
  assert.deepEqual(decidir(meta(), true, { ...atual, sha: 'sha-501' }), { mode: 'FULL', reason: 'sha_diferente' });
});

test('branch diferente → FULL', () => {
  assert.equal(decidir(meta(), true, { ...atual, ref: 'refs/heads/outra' }).reason, 'branch_diferente');
});

test('lockfile diferente → FULL', () => {
  assert.equal(decidir(meta(), true, { ...atual, lockHash: 'lock-2' }).reason, 'lockfile_diferente');
});

test('metadado ausente → FULL', () => {
  assert.equal(decidir(null).reason, 'meta_ausente');
});

test('metadado corrompido/incompatível → FULL', () => {
  assert.equal(decidir(meta({ schemaVersion: 'coded-e2e/last-run-meta/2.0' })).reason, 'meta_schema_incompativel');
});

test('last-run.json inválido → FULL', () => {
  assert.equal(decidir(meta(), false).reason, 'last_run_invalido');
});

test('blocked > 0 → FULL', () => {
  assert.equal(decidir(meta({ blocked: 1 })).reason, 'blocked');
});

test('flaky > 0 → FULL', () => {
  assert.equal(decidir(meta({ flaky: 1 })).reason, 'flaky');
});

test('skipped > 0 → FULL', () => {
  assert.equal(decidir(meta({ skipped: 2 })).reason, 'skipped');
});

test('complete=false → FULL', () => {
  assert.equal(decidir(meta({ complete: false })).reason, 'run_incompleta');
});

test('run não reutilizável → FULL', () => {
  assert.equal(decidir(meta({ reusable: false })).reason, 'run_nao_reutilizavel');
});

test('cleanup falhou → FULL', () => {
  assert.equal(decidir(meta({ cleanup: { ok: false } })).reason, 'cleanup_falhou');
});

test('runId diferente com o resto igual → LAST-FAILED', () => {
  assert.equal(decidir(meta({ runId: '501' })).mode, 'LAST-FAILED');
});

test('sem falhas para reexecutar → FULL', () => {
  assert.equal(decidir(meta({ failed: 0 })).reason, 'sem_falhas_para_reexecutar');
});
