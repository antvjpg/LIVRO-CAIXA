'use strict';

/* C.O.D.E. — executor assíncrono da retenção de backups (B6/C15).
 * O lock vive em retention-lock.cjs e é reexportado aqui por compatibilidade. */

const fs = require('node:fs');
const path = require('node:path');
const { planBackupExpiry } = require('./retention-policy.cjs');
const lock = require('./retention-lock.cjs');
const { withTimeout } = lock;

const DEFAULT_TIMEOUT_MS = 30_000;

function storageValido(storage) {
  return Boolean(
    storage &&
    typeof storage.listBackups === 'function' &&
    typeof storage.removeBackup === 'function' &&
    typeof storage.verifyRemoval === 'function'
  );
}

function relatar(resultados, falhas, alertas = [], cancelado = false) {
  return Object.freeze({
    ok: falhas.length === 0 && !cancelado,
    state: cancelado && falhas.length === 0 ? 'CANCELADO' : falhas.length || alertas.length ? 'CLEANUP_WARNING' : 'COMPLETO',
    cancelado,
    resultados: Object.freeze(resultados),
    falhas: Object.freeze(falhas),
    alertas: Object.freeze(alertas),
  });
}

async function runBackupRetentionAsync({ storage, agora = Date.now(), dryRun = false, limiteMs = DEFAULT_TIMEOUT_MS, backups, signal, lock } = {}) {
  const resultados = [];
  const falhas = [];
  const alertas = [];
  let cancelado = false;
  const falhar = (caminho, erro) => {
    const falha = Object.freeze({ caminho, resultado: 'falha', erro: String(erro && erro.message ? erro.message : erro) });
    resultados.push(falha);
    falhas.push(falha);
  };

  let claim = null;
  if (lock) {
    claim = lock.acquire();
    if (!claim.adquirido) {
      falhar('lock', `lock em uso${claim.dono && claim.dono.ownerId ? ` por ${claim.dono.ownerId}` : ''}`);
      return relatar(resultados, falhas, alertas);
    }
  }

  try {
    if (!storageValido(storage)) {
      falhar('storage', 'storage externo indisponível (listBackups/removeBackup/verifyRemoval)');
      return relatar(resultados, falhas, alertas);
    }

    let lista = backups;
    if (lista === undefined) {
      try {
        lista = await withTimeout(storage.listBackups(), limiteMs, 'listBackups');
      } catch (error) {
        falhar('listBackups', error);
        return relatar(resultados, falhas, alertas);
      }
    }
    if (!Array.isArray(lista)) {
      falhar('listBackups', 'listagem não retornou uma lista');
      return relatar(resultados, falhas, alertas);
    }

    let parada = null;
    for (const item of planBackupExpiry(lista, { agora })) {
      if (signal && signal.aborted) cancelado = true;
      if (cancelado) parada = 'cancelado';
      if (parada) {
        resultados.push(Object.freeze({ caminho: item.caminho, resultado: 'nao-processado' }));
        continue;
      }
      if (item.invalido) {
        /* Preserva o backup (nunca exclui por data inválida) e alerta: o estado
           não pode ser COMPLETO quando algo relevante não pôde ser avaliado. */
        const alerta = Object.freeze({ caminho: item.caminho, resultado: 'alerta', erro: item.motivo });
        resultados.push(alerta);
        alertas.push(alerta);
        continue;
      }
      if (!item.expirar) {
        resultados.push(Object.freeze({ caminho: item.caminho, resultado: 'preservado' }));
        continue;
      }
      if (dryRun) {
        resultados.push(Object.freeze({ caminho: item.caminho, resultado: 'planejado' }));
        continue;
      }
      try {
        let solicitado;
        try {
          solicitado = await withTimeout(storage.removeBackup(item), limiteMs, 'removeBackup');
        } catch (error) {
          /* Timeout não prova falha nem sucesso: o DELETE pode ter prosseguido.
             Reconsulta o estado real antes de classificar; nunca repete a exclusão. */
          if (String(error && error.message).startsWith('timeout:')) {
            const presenteAgora = await withTimeout(storage.verifyRemoval(item), limiteMs, 'verifyRemoval');
            if (presenteAgora === false) {
              resultados.push(Object.freeze({
                caminho: item.caminho,
                resultado: 'removido',
                requisicao: 'indeterminada',
                estadoFinal: 'ausente',
                motivo: error.message,
              }));
              continue;
            }
            if (presenteAgora !== true) throw new Error(`operação indeterminada após timeout: verificação inválida (${String(presenteAgora)})`);
            throw new Error(`operação indeterminada após timeout e artifact ainda presente: ${error.message}`);
          }
          throw error;
        }
        if (typeof solicitado !== 'boolean') throw new Error('resposta de exclusão inválida');
        const presente = await withTimeout(storage.verifyRemoval(item), limiteMs, 'verifyRemoval');
        /* Só é removido com prova booleana de ausência; qualquer outro valor é falha. */
        if (presente !== false) throw new Error(presente === true ? 'exclusão não verificada' : 'verificação de exclusão inválida');
        resultados.push(Object.freeze({ caminho: item.caminho, resultado: 'removido', requisicao: solicitado ? 'confirmada' : 'ja-ausente', estadoFinal: 'ausente' }));
      } catch (error) {
        falhar(item.caminho, error);
      } finally {
        /* Posse precisa durar a execução inteira: renovação falhou = parar. */
        if (lock && typeof lock.renovar === 'function' && !lock.renovar()) {
          falhar('lock', 'renovação falhou: posse do lock perdida');
          parada = 'lock';
        }
      }
    }
    return relatar(resultados, falhas, alertas, cancelado);
  } finally {
    if (claim) lock.release();
  }
}

module.exports = {
  DEFAULT_TIMEOUT_MS,
  LOCK_TTL_MS: lock.LOCK_TTL_MS,
  LOCK_GRACE_MS: lock.LOCK_GRACE_MS,
  storageValido,
  withTimeout: lock.withTimeout,
  podeRecuperar: lock.podeRecuperar,
  donoValido: lock.donoValido,
  createFileLock: lock.createFileLock,
  runBackupRetentionAsync,
};
