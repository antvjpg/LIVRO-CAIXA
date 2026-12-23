'use strict';

/* C.O.D.E. — rotina diária de retenção: orquestra política e executor,
 * produz relatório com executionStatus/cleanupState explícitos. */

const fs = require('fs');
const path = require('path');
const { RETENTION_POLICY_VERSION } = require('./policy-vocabulary.cjs');
const { OPERATIONAL_STATE_FILES, checkRetentionLimits, utcDay, storageExternoValido } = require('./retention-policy.cjs');
const { listarArquivos, applyBackupRetention, applyRetention } = require('./retention-executor.cjs');

function mensagemErro(error) {
  if (error === undefined || error === null) return 'erro sem mensagem';
  return String(error && error.message ? error.message : error);
}

function runDailyRetention({
  agora = Date.now(),
  raizes = [],
  storage = null,
  ignorar = OPERATIONAL_STATE_FILES,
  dryRun = false,
  listar = listarArquivos,
} = {}) {
  let day;
  try {
    day = utcDay(agora);
  } catch (error) {
    return Object.freeze({
      policyVersion: RETENTION_POLICY_VERSION,
      day: null,
      executedAt: null,
      executionStatus: 'rejected',
      operationError: mensagemErro(error),
      retention: Object.freeze([]),
      limits: null,
      backupRetention: null,
      warnings: Object.freeze([]),
      cleanupState: 'CLEANUP_WARNING',
    });
  }

  const raizesValidas = Array.isArray(raizes) && raizes.length > 0 &&
    raizes.every((raiz) => typeof raiz === 'string' && raiz.length > 0);
  if (!raizesValidas) {
    return Object.freeze({
      policyVersion: RETENTION_POLICY_VERSION,
      day,
      executedAt: new Date(agora).toISOString(),
      executionStatus: 'rejected',
      operationError: 'raizes-invalidas',
      retention: Object.freeze([]),
      limits: null,
      backupRetention: null,
      warnings: Object.freeze([]),
      cleanupState: 'CLEANUP_WARNING',
    });
  }

  for (const raiz of raizes) {
    let st;
    try {
      st = fs.statSync(raiz);
    } catch {
      st = null;
    }
    if (!st || !st.isDirectory()) {
      return Object.freeze({
        policyVersion: RETENTION_POLICY_VERSION,
        day,
        executedAt: new Date(agora).toISOString(),
        executionStatus: 'rejected',
        operationError: 'raiz-inexistente-ou-nao-diretorio',
        retention: Object.freeze([]),
        limits: null,
        backupRetention: null,
        warnings: Object.freeze([]),
        cleanupState: 'CLEANUP_WARNING',
      });
    }
  }

  const avisos = [];
  const retention = [];
  let falhas = 0;
  for (const raiz of raizes) {
    const r = applyRetention(raiz, { agora, dryRun, ignorar });
    retention.push(Object.freeze({ raiz, ...r }));
    if (!r.ok) {
      falhas += r.falhas.length;
      avisos.push(`retencao: falhas em ${raiz}`);
    }
  }

  let arquivos = [];
  try {
    arquivos = raizes.flatMap((raiz) => listar(raiz));
  } catch (error) {
    falhas += 1;
    avisos.push(`retencao: falha ao listar: ${mensagemErro(error)}`);
  }
  const limites = checkRetentionLimits(arquivos);
  if (!limites.ok) avisos.push('retencao: limite de retenção excedido');

  let backupRetention = null;
  let storageFalhou = false;
  if (!storageExternoValido(storage)) {
    avisos.push('backup: armazenamento externo indisponível');
  } else {
    let backups;
    try {
      backups = storage.listBackups();
    } catch (error) {
      backups = null;
      avisos.push(`backup: listagem falhou: ${mensagemErro(error)}`);
      storageFalhou = true;
    }
    if (!storageFalhou && !Array.isArray(backups)) {
      avisos.push('backup: listagem não retornou uma lista');
      storageFalhou = true;
    }
    if (!storageFalhou) {
      backupRetention = applyBackupRetention(backups, { agora, dryRun, remove: storage.removeBackup, verify: storage.verifyRemoval });
      /* Exclusão solicitada não é exclusão comprovada: confirma no storage.
         O executor é síncrono; um storage assíncrono exigirá mudança própria. */
      if (!dryRun && backupRetention.resultados.some((item) => item.resultado === 'removido')) {
        const resultados = [...backupRetention.resultados];
        const falhas = [...backupRetention.falhas];
        for (let i = 0; i < resultados.length; i += 1) {
          if (resultados[i].resultado !== 'removido') continue;
          let motivo = null;
          try {
            const presente = storage.verifyRemoval({ caminho: resultados[i].caminho });
            /* Só ausência booleana comprova exclusão; qualquer outro valor falha. */
            if (presente === true) motivo = 'exclusão não verificada';
            else if (presente !== false) motivo = 'verificação de exclusão inválida';
          } catch (error) {
            motivo = `verificação falhou: ${mensagemErro(error)}`;
          }
          if (motivo) {
            const falha = Object.freeze({ caminho: resultados[i].caminho, resultado: 'falha', erro: motivo });
            resultados[i] = falha;
            falhas.push(falha);
          }
        }
        backupRetention = Object.freeze({
          ok: falhas.length === 0,
          state: falhas.length ? 'CLEANUP_WARNING' : 'COMPLETO',
          resultados: Object.freeze(resultados),
          falhas: Object.freeze(falhas),
          alertas: backupRetention.alertas,
        });
      }
      if (!backupRetention.ok) {
        falhas += backupRetention.falhas.length;
        avisos.push('backup: falhas no descarte');
      } else if (backupRetention.alertas.length) {
        avisos.push(`backup: ${backupRetention.alertas.length} registro(s) não avaliável(is) por data inválida`);
      }
    }
  }

  const executionStatus = falhas || storageFalhou
    ? 'failed'
    : dryRun || !backupRetention || !limites.ok || backupRetention.alertas.length
      ? 'incomplete'
      : 'completed';

  return Object.freeze({
    policyVersion: RETENTION_POLICY_VERSION,
    day,
    executedAt: new Date(agora).toISOString(),
    executionStatus,
    operationError: null,
    retention: Object.freeze(retention),
    limits: limites,
    backupRetention,
    warnings: Object.freeze(avisos),
    cleanupState: avisos.length ? 'CLEANUP_WARNING' : 'SEM_AVISOS',
  });
}

module.exports = { runDailyRetention };
