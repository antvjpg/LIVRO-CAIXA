'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { runCore } = require('../core/core.cjs');
const { createFakeAdapter } = require('../adapters/fake-adapter.cjs');
const { validRequest } = require('./support/valid-request.cjs');
const { toA11yRecord } = require('../core/record.cjs');
const { classeDoCaminho } = require('../../helpers/retention.cjs');
const {
  MANIFEST_SCHEMA,
  SUMMARY_SCHEMA,
  MANIFEST_REL,
  SUMMARY_REL,
  ArtifactStoreError,
  storeRunArtifacts,
} = require('../runtime/artifact-store.cjs');

const RUN_ID = 'local-00000000-0000-4000-8000-000000000000';

async function build() {
  const request = validRequest({ requestId: 'store-1' });
  const canary = 'CANARY-STORE-SECRET';
  const result = await runCore(request, createFakeAdapter({
    accessibility: {
      engine: 'axe-core',
      engineVersion: '4.14.1',
      state: 'violations',
      tags: ['wcag2aa', 'wcag2a'],
      counts: { violations: 1, incomplete: 0, inapplicable: 2, passes: 3 },
      violations: [{ id: 'color-contrast', impact: 'serious', count: 1, nodes: [{ html: `<p>${canary}</p>` }] }],
      incomplete: [],
    },
    provenance: { source: canary },
  }));
  return { request, result, record: toA11yRecord(request, result), canary };
}

function tmpBase() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'a11y-store-'));
}

test('B7 run artifacts are stored per runId outside the source tree', async () => {
  const base = tmpBase();
  try {
    const { record, result } = await build();
    const out = storeRunArtifacts({ baseDir: base, runId: RUN_ID, record, result });
    assert.equal(out.runDir, path.join(base, RUN_ID));
    assert.equal(out.manifestPath, path.join(base, RUN_ID, MANIFEST_REL));
    assert.equal(out.summaryPath, path.join(base, RUN_ID, SUMMARY_REL));
    assert.equal(fs.existsSync(out.manifestPath), true);
    assert.equal(fs.existsSync(out.summaryPath), true);
    assert.equal(fs.statSync(out.manifestPath).mode & 0o777, 0o600);
    assert.equal(fs.statSync(out.summaryPath).mode & 0o777, 0o600);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('B7 manifest and summary are cross-referenced and retention-classed', async () => {
  const base = tmpBase();
  try {
    const { record, result } = await build();
    const out = storeRunArtifacts({ baseDir: base, runId: RUN_ID, record, result });
    const manifest = JSON.parse(fs.readFileSync(out.manifestPath, 'utf8'));
    const summary = JSON.parse(fs.readFileSync(out.summaryPath, 'utf8'));
    const summarySha = crypto.createHash('sha256').update(fs.readFileSync(out.summaryPath, 'utf8')).digest('hex');

    assert.equal(manifest.schemaVersion, MANIFEST_SCHEMA);
    assert.equal(summary.schemaVersion, SUMMARY_SCHEMA);
    assert.equal(manifest.references.axeSummary.file, SUMMARY_REL);
    assert.equal(manifest.references.axeSummary.sha256, summarySha);
    assert.equal(summary.references.manifest.file, MANIFEST_REL);

    assert.equal(classeDoCaminho(out.manifestPath), 'PROVENIENCIA');
    assert.equal(classeDoCaminho(out.summaryPath), 'DERIVADO-LOCAL');

    assert.deepEqual(Object.keys(manifest.entries[0]).sort(), ['action', 'field', 'reason']);
    const fields = manifest.entries.map((e) => e.field);
    assert.deepEqual(fields, [...fields].sort(), 'entradas devem ser determinísticas');
    for (const field of ['requestId', 'execution', 'target.route']) {
      assert.ok(fields.includes(field), `manifesto deve registrar a minimização de ${field}`);
    }
    assert.equal(manifest.policyVersion, 'b6/1');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('B7 stored artifacts never carry raw node content or canaries', async () => {
  const base = tmpBase();
  try {
    const { record, result, canary } = await build();
    const out = storeRunArtifacts({ baseDir: base, runId: RUN_ID, record, result });
    for (const file of [out.manifestPath, out.summaryPath]) {
      const text = fs.readFileSync(file, 'utf8');
      assert.equal(text.includes(canary), false, `${file} não pode conter canário`);
      assert.equal(text.includes('<p>'), false);
    }
    const summary = JSON.parse(fs.readFileSync(out.summaryPath, 'utf8'));
    assert.deepEqual(summary.violations, [{ id: 'color-contrast', impact: 'serious', count: 1 }]);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('B7 storage refuses runId reuse and unsafe runIds without overwriting evidence', async () => {
  const base = tmpBase();
  try {
    const { record, result } = await build();
    const first = storeRunArtifacts({ baseDir: base, runId: RUN_ID, record, result });
    const manifest1 = fs.readFileSync(first.manifestPath, 'utf8');
    const summary1 = fs.readFileSync(first.summaryPath, 'utf8');
    assert.throws(() => storeRunArtifacts({ baseDir: base, runId: RUN_ID, record, result }), (e) => e instanceof ArtifactStoreError && e.code === 'run_dir_exists');
    assert.equal(fs.readFileSync(first.manifestPath, 'utf8'), manifest1);
    assert.equal(fs.readFileSync(first.summaryPath, 'utf8'), summary1);
    for (const runId of ['../x', 'a/b', '', '.hidden', 'x'.repeat(65)]) {
      assert.throws(() => storeRunArtifacts({ baseDir: base, runId, record, result }), (e) => e instanceof ArtifactStoreError && e.code === 'invalid_run_id', runId);
    }
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
});

test('B7 summary redacts unsafe engineVersion values', async () => {
  const base = tmpBase();
  try {
    const { record, result, canary } = await build();
    result.accessibility.engineVersion = `4.14.1 ${canary}\\r\\nforged=true`;
    const out = storeRunArtifacts({ baseDir: base, runId: RUN_ID, record, result });
    const summary = JSON.parse(fs.readFileSync(out.summaryPath, 'utf8'));
    assert.equal(summary.engineVersion, 'redacted');
    assert.equal(fs.readFileSync(out.summaryPath, 'utf8').includes(canary), false);
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
});

test('B7 stored manifest keeps the execution state', async () => {
  const base = tmpBase();
  try {
    const request = validRequest({ requestId: 'store-fail' });
    const result = await runCore(request, createFakeAdapter({ accessibility: null, operationError: { name: 'collectFailed', code: 'collect_failed', message: 'x' } }));
    result.cleanupWarning = 'CLEANUP_WARNING';
    result.cleanupError = { name: 'CleanupError', code: 'close_failed', message: 'close' };
    const record = toA11yRecord(request, result);
    const out = storeRunArtifacts({ baseDir: base, runId: RUN_ID, record, result });
    const manifest = JSON.parse(fs.readFileSync(out.manifestPath, 'utf8'));
    assert.equal(manifest.execution.executionStatus, 'failed');
    assert.deepEqual(manifest.execution.operationError, { name: 'collectFailed', code: 'collect_failed' });
    assert.equal(manifest.execution.cleanupWarning, 'CLEANUP_WARNING');
    assert.equal(manifest.execution.cleanupError.code, 'close_failed');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
