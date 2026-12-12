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
 *   - timeout ou incerteza viram falha/CLEANUP_WARNING;
 *   - cancelamento (`signal`) nunca inicia novas exclusões e é relatado como
 *     `CANCELADO`, preservando os backups não processados.
 *
 * Lock (12/12/2026): o proprietário decidiu manter SOMENTE o lock local entre
 * processos da mesma máquina (`createFileLock`). O GitHub Artifacts não tem CAS
 * atômico de arquivo, então um lock entre ambientes exigiria serviço adicional,
 * não aprovado. O lock é opcional e injetado; o CLI o usa com diretório local.
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { planBackupExpiry } = require('./retention.cjs');

const DEFAULT_TIMEOUT_MS = 30_000;
const LOCK_TTL_MS = 15 * 60 * 1000;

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

/* Lock abandonado só pode ser recuperado quando a expiração registrada passou. */
function podeRecuperar(dono, agora = Date.now()) {
  return Boolean(dono && typeof dono === 'object' && Number.isFinite(dono.expiraEm) && dono.expiraEm <= agora);
}

function createFileLock({ dir, ttlMs = LOCK_TTL_MS, agora = Date.now, ownerId = `${os.hostname()}:${process.pid}:${crypto.randomUUID()}` } = {}) {
  if (typeof dir !== 'string' || !dir) throw new Error('dir do lock é obrigatório');
  const ownerFile = path.join(dir, 'owner.json');
  const lerDono = () => {
    try {
      return JSON.parse(fs.readFileSync(ownerFile, 'utf8'));
    } catch {
      return null;
    }
  };
  function acquire() {
    fs.mkdirSync(path.dirname(dir), { recursive: true });
    try {
      fs.mkdirSync(dir);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const dono = lerDono();
      if (!podeRecuperar(dono, agora())) return Object.freeze({ adquirido: false, dono });
      /* Recuperação comprovada por expiração; uma única nova tentativa. */
      fs.rmSync(dir, { recursive: true, force: true });
      try {
        fs.mkdirSync(dir);
      } catch {
        return Object.freeze({ adquirido: false, dono: lerDono() });
      }
    }
    const instante = agora();
    const dono = Object.freeze({ ownerId, pid: process.pid, hostname: os.hostname(), criadoEm: instante, expiraEm: instante + ttlMs });
    fs.writeFileSync(ownerFile, JSON.stringify(dono));
    return Object.freeze({ adquirido: true, dono });
  }
  function release() {
    const dono = lerDono();
    if (!dono || dono.ownerId !== ownerId) return false;
    fs.rmSync(dir, { recursive: true, force: true });
    return true;
  }
  return Object.freeze({ ownerId, acquire, release });
}

function relatar(resultados, falhas, alertas = [], cancelado = false) {
  return Object.freeze({
    ok: falhas.length === 0 && !cancelado,
    state: cancelado ? 'CANCELADO' : falhas.length || alertas.length ? 'CLEANUP_WARNING' : 'COMPLETO',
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

    for (const item of planBackupExpiry(lista, { agora })) {
      if (signal && signal.aborted) cancelado = true;
      if (cancelado) {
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
      }
    }
    return relatar(resultados, falhas, alertas, cancelado);
  } finally {
    if (claim) lock.release();
  }
}

module.exports = { DEFAULT_TIMEOUT_MS, LOCK_TTL_MS, storageValido, withTimeout, podeRecuperar, createFileLock, runBackupRetentionAsync };
