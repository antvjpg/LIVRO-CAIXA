'use strict';

/* C.O.D.E. E2E — decisão de reuso do cache seletivo (last-failed).
 *
 * Regra central: cache NÃO é aprovação. O modo LAST-FAILED só é seguro no
 * MESMO commit, com metadado íntegro, execução completa, cleanup ok e
 * blocked/flaky/skipped zerados. Qualquer dúvida → FULL.
 *
 * Uso (CLI):
 *   CURRENT_REF=... CURRENT_SHA=... LOCK_HASH=... \
 *   node e2e/scripts/cache-decision.cjs
 */

const fs = require('fs');

const SCHEMA = 'coded-e2e/last-run-meta/3.0';

function full(reason) {
  return { mode: 'FULL', reason };
}

function decidirCache({ meta, atual, lastRunValido } = {}) {
  const agora = atual || {};
  if (!meta || typeof meta !== 'object') return full('meta_ausente');
  if (lastRunValido !== true) return full('last_run_invalido');
  if (meta.schemaVersion !== SCHEMA) return full('meta_schema_incompativel');
  if (meta.branch !== agora.ref) return full('branch_diferente');
  if (meta.sha !== agora.sha) return full('sha_diferente');
  if (meta.lockHash !== agora.lockHash) return full('lockfile_diferente');
  if (meta.complete !== true) return full('run_incompleta');
  if (meta.reusable !== true) return full('run_nao_reutilizavel');
  if (!meta.cleanup || meta.cleanup.ok !== true) return full('cleanup_falhou');
  if (Number(meta.blocked) > 0) return full('blocked');
  if (Number(meta.flaky) > 0) return full('flaky');
  if (Number(meta.skipped) > 0) return full('skipped');
  if (!(Number(meta.failed) > 0)) return full('sem_falhas_para_reexecutar');
  return { mode: 'LAST-FAILED', reason: 'mesmo_sha_limpo' };
}

function lerJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function main(env = process.env) {
  const meta = lerJson(env.CACHE_META_FILE || 'e2e/.artifacts/last-run-meta.json');
  const lastRun = lerJson(env.LAST_RUN_FILE || 'e2e/.artifacts/last-run.json');
  const atual = {
    ref: env.CURRENT_REF || '',
    sha: env.CURRENT_SHA || '',
    lockHash: env.LOCK_HASH || '',
  };
  const decisao = decidirCache({ meta, atual, lastRunValido: !!lastRun });

  console.log(`CACHE MODE: ${decisao.mode}`);
  console.log(`REASON: ${decisao.reason}`);
  console.log(`CACHED SHA: ${meta && meta.sha ? meta.sha : '(nenhum)'}`);
  console.log(`CURRENT SHA: ${atual.sha || '(desconhecido)'}`);

  if (env.GITHUB_OUTPUT) {
    fs.appendFileSync(
      env.GITHUB_OUTPUT,
      `mode=${decisao.mode === 'LAST-FAILED' ? 'last-failed' : 'full'}\nreason=${decisao.reason}\n`
    );
  }
  if (env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(
      env.GITHUB_STEP_SUMMARY,
      [
        '### Cache do C.O.D.E. E2E',
        '',
        `- MODE: ${decisao.mode}`,
        `- REASON: ${decisao.reason}`,
        `- CACHED SHA: ${meta && meta.sha ? meta.sha : '(nenhum)'}`,
        `- CURRENT SHA: ${atual.sha || '(desconhecido)'}`,
        '',
        decisao.mode === 'LAST-FAILED'
          ? 'LAST-FAILED: apenas os testes que falharam serão reexecutados. Isso não significa que a suíte inteira passou.'
          : 'FULL: a suíte completa será executada.',
        '',
      ].join('\n')
    );
  }
  return decisao;
}

if (require.main === module) main();

module.exports = { decidirCache, SCHEMA };
