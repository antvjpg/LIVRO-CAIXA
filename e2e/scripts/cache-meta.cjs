'use strict';

/* C.O.D.E. E2E — grava o metadado do cache seletivo ao final de cada run.
 *
 * Sempre reescreve (nunca reaproveita o metadado restaurado) e marca
 * complete=false quando os resultados não são confiáveis. reusable exige
 * execução completa E cleanup ok.
 */

const fs = require('fs');
const path = require('path');
const { countClassifications } = require('../reports/classify-results.cjs');

const SCHEMA = 'coded-e2e/last-run-meta/3.0';

function lerJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/* Usa o MESMO classificador do relatório: um FAIL causado por BLOCKED: ou
   skipped sem anotação não pode virar failed reutilizável pelo cache. */
function resumirPlaywright(resultados) {
  const stats = resultados && resultados.stats;
  if (!stats) return null;
  const classes = countClassifications(resultados);
  return {
    failed: Math.max(Number(stats.unexpected || 0), classes.FAIL),
    blocked: classes.BLOCKED,
    flaky: Math.max(Number(stats.flaky || 0), classes.FLAKY),
    skipped: Math.max(Number(stats.skipped || 0), classes.SKIPPED),
  };
}

function resumirCleanup(summary) {
  if (!summary) return { ok: false, firestore: 'AUSENTE', auth: 'AUSENTE', severity: 'SEM_SUMMARY' };
  const firestore = String(summary.firestoreCleanup || 'AUSENTE');
  const auth = String(summary.authCleanup || 'AUSENTE');
  const severity = summary.severity || null;
  const ok = !severity
    && ['OK', 'PASS', 'SKIP'].includes(firestore)
    && ['OK', 'OK (já excluída)', 'PASS', 'PASS (já excluída)', 'SKIP', 'SKIP-PREEXISTENTE'].includes(auth);
  return { ok, firestore, auth, severity };
}

function montarMeta(env = process.env) {
  const lastRun = lerJson(env.LAST_RUN_FILE || 'e2e/.artifacts/last-run.json');
  const resultados = lerJson(env.RESULTS_FILE || 'e2e/reports/results.json');
  const qa = lerJson(env.QA_SUMMARY_FILE || 'e2e/.state/qa-summary.json');
  const contagens = resumirPlaywright(resultados);
  const cleanup = resumirCleanup(qa);
  const complete = !!lastRun && !!contagens;
  const completeness = {
    lastRunPresent: !!lastRun,
    playwrightResultsPresent: !!resultados,
    playwrightStatsPresent: !!contagens,
    missing: [
      ...(!lastRun ? ['last-run.json'] : []),
      ...(!resultados ? ['results.json'] : []),
      ...(resultados && !contagens ? ['results.json.stats'] : []),
    ],
  };
  return {
    schemaVersion: SCHEMA,
    mode: env.MODE || 'UNKNOWN',
    branch: env.CURRENT_REF || null,
    sha: env.CURRENT_SHA || null,
    lockHash: env.LOCK_HASH || null,
    runId: env.RUN_ID || null,
    runAttempt: Number(env.RUN_ATTEMPT || 0),
    timestamp: new Date().toISOString(),
    failed: contagens ? contagens.failed : null,
    blocked: contagens ? (contagens.blocked || (qa && qa.severity === 'BLOCKED' ? 1 : 0)) : 1,
    flaky: contagens ? contagens.flaky : 1,
    skipped: contagens ? contagens.skipped : 1,
    complete,
    completeness,
    reusable: complete && cleanup.ok,
    cleanup,
  };
}

function main(env = process.env) {
  const arquivo = env.META_FILE || 'e2e/.artifacts/last-run-meta.json';
  const meta = montarMeta(env);
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, JSON.stringify(meta, null, 2));
  console.log(
    `[cache-meta] mode=${meta.mode} complete=${meta.complete} reusable=${meta.reusable} ` +
    `failed=${meta.failed} blocked=${meta.blocked} flaky=${meta.flaky} skipped=${meta.skipped} ` +
    `cleanup=${meta.cleanup.ok}`
  );
  return meta;
}

if (require.main === module) main();

module.exports = { montarMeta, resumirPlaywright, resumirCleanup, SCHEMA };
