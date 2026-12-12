'use strict';

/* B6/C15 (11/12/2026) — executor assíncrono de retenção de backups.
 *
 * Camada de compatibilidade: o núcleo de regras continua sendo o planejador
 * existente (`planBackupExpiry` em retention.cjs), reutilizado aqui sem nova
 * interpretação da política Q8. Este executor apenas aguarda operações de
 * storage externo, com limite de tempo por operação e falha fechada:
 *   - API indisponível nunca vira exclusão confirmada;
 *   - só é "removido" após `verifyRemoval` posterior indicar ausência;
 *   - remoção já efetuada (remove=false e ausência confirmada) é idempotente;
 *   - timeout ou incerteza viram falha/CLEANUP_WARNING.
 *
 * Concorrência entre processos (lock/claim) pertence ao adaptador/agendador e
 * não é implementada aqui. O executor síncrono de retention.cjs permanece.
 */

const { planBackupExpiry } = require('./retention.cjs');

const DEFAULT_TIMEOUT_MS = 30_000;

function withTimeout(value, ms, rotulo) {
  if (!Number.isFinite(ms) || ms <= 0) return Promise.resolve(value);
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timeout: ${rotulo}`)), ms);
  });
  return Promise.race([Promise.resolve(value), timeout]).finally(() => clearTimeout(timer));
}

function storageValido(storage) {
  return Boolean(
    storage &&
    typeof storage.listBackups === 'function' &&
    typeof storage.removeBackup === 'function' &&
    typeof storage.verifyRemoval === 'function'
  );
}

function relatar(resultados, falhas, alertas = []) {
  return Object.freeze({
    ok: falhas.length === 0,
    state: falhas.length || alertas.length ? 'CLEANUP_WARNING' : 'COMPLETO',
    resultados: Object.freeze(resultados),
    falhas: Object.freeze(falhas),
    alertas: Object.freeze(alertas),
  });
}

async function runBackupRetentionAsync({ storage, agora = Date.now(), dryRun = false, limiteMs = DEFAULT_TIMEOUT_MS, backups } = {}) {
  const resultados = [];
  const falhas = [];
  const alertas = [];
  const falhar = (caminho, erro) => {
    const falha = Object.freeze({ caminho, resultado: 'falha', erro: String(erro && erro.message ? erro.message : erro) });
    resultados.push(falha);
    falhas.push(falha);
  };

  if (!storageValido(storage)) {
    falhar('storage', 'storage externo indisponível (listBackups/removeBackup/verifyRemoval)');
    return relatar(resultados, falhas);
  }

  let lista = backups;
  if (lista === undefined) {
    try {
      lista = await withTimeout(storage.listBackups(), limiteMs, 'listBackups');
    } catch (error) {
      falhar('listBackups', error);
      return relatar(resultados, falhas);
    }
  }
  if (!Array.isArray(lista)) {
    falhar('listBackups', 'listagem não retornou uma lista');
    return relatar(resultados, falhas);
  }

  for (const item of planBackupExpiry(lista, { agora })) {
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
    }
  }
  return relatar(resultados, falhas, alertas);
}

module.exports = { DEFAULT_TIMEOUT_MS, storageValido, withTimeout, runBackupRetentionAsync };
