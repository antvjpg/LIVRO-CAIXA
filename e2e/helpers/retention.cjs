'use strict';

/* C.O.D.E. — fachada de retenção (B6/Q8/C15).
 * Implementação dividida em: retention-policy (regras), retention-executor
 * (descarte) e retention-daily (rotina diária). Mantém exatamente a API
 * pública anterior. */

const policy = require('./retention-policy.cjs');
const executor = require('./retention-executor.cjs');
const daily = require('./retention-daily.cjs');

module.exports = {
  DIA_MS: policy.DIA_MS,
  RETENCAO_MS: policy.RETENCAO_MS,
  RETENTION_POLICY_VERSION: policy.RETENTION_POLICY_VERSION,
  MAX_ARTIFACT_BYTES: policy.MAX_ARTIFACT_BYTES,
  MAX_RUN_BYTES: policy.MAX_RUN_BYTES,
  OPERATIONAL_STATE_FILES: policy.OPERATIONAL_STATE_FILES,
  classeDoCaminho: policy.classeDoCaminho,
  planRetention: policy.planRetention,
  checkRetentionLimits: policy.checkRetentionLimits,
  planBackupExpiry: policy.planBackupExpiry,
  validarOrigemExpiradaEm: policy.validarOrigemExpiradaEm,
  filterRestorable: policy.filterRestorable,
  utcDay: policy.utcDay,
  storageExternoValido: policy.storageExternoValido,
  listarArquivos: executor.listarArquivos,
  applyBackupRetention: executor.applyBackupRetention,
  applyRetention: executor.applyRetention,
  runDailyRetention: daily.runDailyRetention,
};
