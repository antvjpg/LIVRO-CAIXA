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
 *
 * Protocolo do lock (LCK-01..05):
 *   - aquisição: `mkdir` exclusivo; dono gravado de forma atômica (tmp+rename);
 *   - recuperação de expirado: `rename` do diretório inteiro para quarentena
 *     única (atômico) e conferência da identidade exata (ownerId, criadoEm,
 *     atualizadoEm, expiraEm); se não for o mesmo lock, devolve; só um
 *     processo consegue renomear, então só um recupera;
 *   - diretório sem dono válido: recuperável apenas após `graceMs` desde o
 *     mtime (interrupção comprovada pelo tempo), nunca imediatamente;
 *   - liberação: mesma posse atômica por rename; o dono antigo não remove um
 *     lock substituto;
 *   - TTL: renovado (`renovar`) durante a execução; falha de renovação
 *     interrompe novas exclusões.
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { planBackupExpiry } = require('./retention.cjs');

const DEFAULT_TIMEOUT_MS = 30_000;
const LOCK_TTL_MS = 15 * 60 * 1000;
const LOCK_GRACE_MS = 60 * 1000;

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

/* Lock abandonado com dono válido só pode ser recuperado quando expirou. */
function podeRecuperar(dono, agora = Date.now()) {
  return Boolean(dono && typeof dono === 'object' && Number.isFinite(dono.expiraEm) && dono.expiraEm <= agora);
}

function donoValido(dono) {
  return Boolean(
    dono &&
    typeof dono === 'object' &&
    typeof dono.ownerId === 'string' &&
    Number.isSafeInteger(dono.criadoEm) &&
    Number.isSafeInteger(dono.atualizadoEm) &&
    Number.isSafeInteger(dono.expiraEm)
  );
}

function createFileLock({ dir, ttlMs = LOCK_TTL_MS, graceMs = LOCK_GRACE_MS, agora = Date.now, hooks = {}, ownerId = `${os.hostname()}:${process.pid}:${crypto.randomUUID()}` } = {}) {
  if (typeof dir !== 'string' || !dir) throw new Error('dir do lock é obrigatório');
  for (const [nome, valor] of [['ttlMs', ttlMs], ['graceMs', graceMs]]) {
    if (!Number.isSafeInteger(valor) || valor <= 0) throw new Error(`${nome} deve ser inteiro positivo seguro`);
  }
  if (typeof agora !== 'function') throw new Error('agora deve ser função');
  /* LCK-06: ganchos existem só para testes; fora do executor de testes são ignorados. */
  const ganchosDeTeste = Boolean(process.env.NODE_TEST_CONTEXT) && hooks && typeof hooks === 'object';
  const gancho = (nome, dados) => {
    if (!ganchosDeTeste) return;
    const fn = Object.prototype.hasOwnProperty.call(hooks, nome) ? hooks[nome] : null;
    if (typeof fn !== 'function') return;
    /* Cópias congeladas: o gancho observa, não altera o estado do lock. */
    const congelar = (valor) => (valor && typeof valor === 'object' ? Object.freeze({ ...valor }) : valor);
    fn(Object.freeze({ ...dados, dono: congelar(dados.dono), esperado: congelar(dados.esperado) }));
  };
  let meuDono = null;

  const lerDonoDe = (d) => {
    try {
      return JSON.parse(fs.readFileSync(path.join(d, 'owner.json'), 'utf8'));
    } catch {
      return null;
    }
  };
  const mtimeDe = (d) => {
    try {
      return fs.statSync(d).mtimeMs;
    } catch {
      return null;
    }
  };
  /* LCK-06: pid do dono está vivo nesta máquina? (erro conservador = vivo). */
  const pidVivo = (pid) => {
    if (!Number.isInteger(pid) || pid <= 0) return true;
    try {
      process.kill(pid, 0);
      return true;
    } catch (error) {
      return error.code === 'EPERM';
    }
  };
  /* Gravação atômica: um leitor vê owner.json completo ou o anterior. */
  const escreverDono = (d, dono) => {
    const tmp = path.join(d, `owner.json.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`);
    fs.writeFileSync(tmp, JSON.stringify(dono));
    fs.renameSync(tmp, path.join(d, 'owner.json'));
  };
  const mesmaIdentidade = (a, b) => Boolean(
    donoValido(a) && donoValido(b) &&
    a.ownerId === b.ownerId && a.criadoEm === b.criadoEm && a.atualizadoEm === b.atualizadoEm && a.expiraEm === b.expiraEm
  );

  /* LCK-07: marcador de origem gravado DENTRO de cada quarentena no momento da
     posse. Registra a identidade exata da instância de lock movida; a varredura
     só remove quando o owner.json da quarentena confere com o marcador e o dono
     expirou. Nome compatível, pid no nome ou mtime antigo nunca bastam.
     Limite honesto: sem segredo compartilhado, isso prova consistência entre os
     dois arquivos, não autenticidade contra fabricação deliberada. */
  const MARCADOR = '.quarentena.json';
  const identidadeDe = (dono) => (donoValido(dono)
    ? Object.freeze({ ownerId: dono.ownerId, criadoEm: dono.criadoEm, atualizadoEm: dono.atualizadoEm, expiraEm: dono.expiraEm })
    : null);
  const identidadesIguais = (a, b) => Boolean(
    a && b && a.ownerId === b.ownerId && a.criadoEm === b.criadoEm && a.atualizadoEm === b.atualizadoEm && a.expiraEm === b.expiraEm
  );
  const lerMarcador = (d) => {
    try {
      const m = JSON.parse(fs.readFileSync(path.join(d, MARCADOR), 'utf8'));
      const campos = m && m.v === 1 && typeof m.ownerId === 'string' && Number.isSafeInteger(m.pid) && typeof m.hostname === 'string' && Number.isFinite(m.criadoEm) && 'lock' in m;
      if (!campos) return null;
      if (m.lock === null) return m;
      const l = m.lock;
      const lockValido = l && typeof l === 'object' && typeof l.ownerId === 'string' && Number.isSafeInteger(l.criadoEm) && Number.isSafeInteger(l.atualizadoEm) && Number.isSafeInteger(l.expiraEm);
      return lockValido ? m : null;
    } catch {
      return null;
    }
  };
  const escreverMarcador = (d, dono) => {
    const tmp = path.join(d, `${MARCADOR}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`);
    fs.writeFileSync(tmp, JSON.stringify({ v: 1, ownerId, pid: process.pid, hostname: os.hostname(), criadoEm: Date.now(), lock: identidadeDe(dono) }));
    fs.renameSync(tmp, path.join(d, MARCADOR));
  };

  /* Toma posse atômica do diretório (rename). `esperado` null = esperávamos um
     lock sem dono válido. Se o lock renomeado não for o esperado, devolve.
     LCK-07: se a devolução falhar (caminho ocupado por outro lock), a quarentena
     NÃO é apagada (pode conter lock válido); é registrada para varredura
     posterior, que só remove quarentenas com dono expirado há mais de um TTL. */
  const quarentenasOrfas = [];
  function tomarInstancia(esperado, sufixo) {
    const quarentena = `${dir}.${sufixo}-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
    try {
      fs.renameSync(dir, quarentena);
    } catch {
      return false;
    }
    const dono = lerDonoDe(quarentena);
    try {
      escreverMarcador(quarentena, dono);
    } catch {
      /* Sem marcador a quarentena nunca será varrida: devolve e preserva. */
      try {
        fs.renameSync(quarentena, dir);
      } catch {
        quarentenasOrfas.push(quarentena);
      }
      return false;
    }
    /* LCK-01: gancho de teste na janela entre a posse e a conferência, também
       para a recuperação de instância expirada/sem dono. */
    gancho('antesDaConferencia', { quarentena, dono, esperado });
    const mesmo = esperado === null ? !donoValido(dono) : mesmaIdentidade(dono, esperado);
    if (!mesmo) {
      try {
        fs.renameSync(quarentena, dir);
      } catch {
        quarentenasOrfas.push(quarentena);
      }
      return false;
    }
    fs.rmSync(quarentena, { recursive: true, force: true });
    return true;
  }

  /* LCK-07: varredura limitada. Só remove quarentena cujo dono está expirado há
     mais de um TTL (nunca um lock válido) e que o caminho original já não usa. */
  function varrerQuarentenas() {
    let entradas = [];
    try {
      entradas = fs.readdirSync(path.dirname(dir));
    } catch {
      return;
    }
    const base = path.basename(dir);
    for (const nome of entradas) {
      /* Comparação literal do basename (sem regex dinâmica) + sufixo fixo do
         protocolo: nomes externos/ambíguos nunca são considerados. */
      if (!nome.startsWith(`${base}.`)) continue;
      if (!/^(stale|release|renew)-\d+-[0-9a-f]{8}$/.test(nome.slice(base.length + 1))) continue;
      const alvo = path.join(path.dirname(dir), nome);
      /* LCK-07: sem marcador válido de origem não há prova de que a quarentena
         pertence ao protocolo: preserva (mtime e nome nunca bastam). */
      const marcador = lerMarcador(alvo);
      if (marcador === null) continue;
      const dono = lerDonoDe(alvo);
      const mtime = mtimeDe(alvo);
      /* LCK-07: o marcador precisa descrever exatamente o lock que está na
         quarentena. Dono ausente, corrompido ou divergente = preserva. */
      if (!donoValido(dono) || !identidadesIguais(marcador.lock, identidadeDe(dono))) continue;
      /* LCK-06: quarentena de renovação em andamento só é varrida quando o
         dono está expirado há mais de um TTL, o diretório está parado há mais
         de um TTL E o dono não está vivo (mesma máquina, pid ativo). Assim uma
         renovação pausada/escrevendo nunca perde a quarentena debaixo dela. */
      const emRenovacao = /^renew-/.test(nome.slice(base.length + 1));
      const donoVivo = emRenovacao && dono.hostname === os.hostname() && pidVivo(dono.pid);
      const expirada = dono.expiraEm + ttlMs < agora() && (!emRenovacao || (!donoVivo && mtime !== null && agora() - mtime > ttlMs));
      if (!expirada) continue;
      try {
        fs.rmSync(alvo, { recursive: true, force: true });
      } catch {
        /* Preserva em caso de dúvida. */
      }
    }
  }

  function acquire({ tentativas = 3 } = {}) {
    fs.mkdirSync(path.dirname(dir), { recursive: true });
    varrerQuarentenas();
    /* LCK-04: temporários de escrita atômica abandonados dentro do lock
       (processo morto entre escrever o tmp e renomear). Não são lock; só o
       `owner.json` final vale. Removidos apenas após um TTL parados. */
    try {
      for (const nome of fs.readdirSync(dir)) {
        if (!/^owner\.json\.tmp-\d+-[0-9a-f]+$/.test(nome)) continue;
        const alvo = path.join(dir, nome);
        const mtime = mtimeDe(alvo);
        if (mtime !== null && agora() - mtime > ttlMs) {
          try {
            fs.rmSync(alvo, { force: true });
          } catch {
            /* Preserva em caso de dúvida. */
          }
        }
      }
    } catch {
      /* diretório ainda não existe ou ilegível: nada a limpar */
    }
    for (let tentativa = 0; tentativa < tentativas; tentativa += 1) {
      try {
        fs.mkdirSync(dir);
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        /* LCK-06: caminho ocupado por algo que não é diretório não é lock. */
        let info = null;
        try {
          info = fs.lstatSync(dir);
        } catch {
          info = null;
        }
        if (info && !info.isDirectory()) throw new Error(`caminho do lock ocupado por não-diretório: ${dir}`);
        const dono = lerDonoDe(dir);
        if (donoValido(dono)) {
          if (!podeRecuperar(dono, agora())) return Object.freeze({ adquirido: false, dono });
          if (tomarInstancia(dono, 'stale')) continue;
          continue;
        }
        /* Metadados ausentes/truncados: só após a carência, nunca imediato. */
        const mtime = mtimeDe(dir);
        if (mtime === null || agora() - mtime < graceMs) return Object.freeze({ adquirido: false, dono: dono || null });
        if (tomarInstancia(null, 'stale')) continue;
        continue;
      }
      const instante = agora();
      const dono = Object.freeze({ ownerId, pid: process.pid, hostname: os.hostname(), criadoEm: instante, atualizadoEm: instante, expiraEm: instante + ttlMs });
      escreverDono(dir, dono);
      meuDono = dono;
      return Object.freeze({ adquirido: true, dono });
    }
    return Object.freeze({ adquirido: false, dono: lerDonoDe(dir) });
  }

  /* LCK-06: renovação vinculada à instância física. Toma posse por rename,
     confere a identidade exata no diretório tomado e só então renova; se a
     instância foi substituída, devolve e falha sem tocar no lock novo. */
  function renovar() {
    if (!meuDono) return false;
    const atual = lerDonoDe(dir);
    if (!donoValido(atual) || atual.ownerId !== meuDono.ownerId || atual.criadoEm !== meuDono.criadoEm) {
      meuDono = null;
      return false;
    }
    const quarentena = `${dir}.renew-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
    try {
      fs.renameSync(dir, quarentena);
    } catch {
      meuDono = null;
      return false;
    }
    const dono = lerDonoDe(quarentena);
    try {
      escreverMarcador(quarentena, dono);
    } catch {
      try {
        fs.renameSync(quarentena, dir);
      } catch {
        quarentenasOrfas.push(quarentena);
      }
      meuDono = null;
      return false;
    }
    /* Gancho exclusivo de teste: permite provocar a disputa exata entre a
       leitura da identidade e a posse, sem atrasos arbitrários. Produção não
       passa `hooks` (e ganchos são ignorados fora do executor de testes). */
    gancho('antesDaConferencia', { quarentena, dono, esperado: atual });
    if (!mesmaIdentidade(dono, atual)) {
      try {
        fs.renameSync(quarentena, dir);
      } catch {
        quarentenasOrfas.push(quarentena);
      }
      meuDono = null;
      return false;
    }
    const instante = agora();
    const novo = Object.freeze({ ...dono, atualizadoEm: instante, expiraEm: instante + ttlMs });
    try {
      /* LCK-06: se a quarentena sumir (varredura concorrente), falha sem lançar. */
      escreverDono(quarentena, novo);
      /* LCK-07: o marcador acompanha a identidade renovada para continuar
         conferindo com o owner.json da quarentena. */
      escreverMarcador(quarentena, novo);
    } catch {
      meuDono = null;
      return false;
    }
    try {
      fs.renameSync(quarentena, dir);
    } catch {
      /* Caminho ocupado por um novo dono: nunca o sobrescreve. */
      quarentenasOrfas.push(quarentena);
      meuDono = null;
      return false;
    }
    meuDono = novo;
    return true;
  }

  function release() {
    if (!meuDono) return false;
    const atual = lerDonoDe(dir);
    if (!donoValido(atual) || atual.ownerId !== meuDono.ownerId || atual.criadoEm !== meuDono.criadoEm) return false;
    const quarentena = `${dir}.release-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
    try {
      fs.renameSync(dir, quarentena);
    } catch {
      return false;
    }
    const dono = lerDonoDe(quarentena);
    try {
      escreverMarcador(quarentena, dono);
    } catch {
      try {
        fs.renameSync(quarentena, dir);
      } catch {
        quarentenasOrfas.push(quarentena);
      }
      return false;
    }
    /* LCK-02: mesmo gancho de teste do LCK-06, agora na janela de liberação. */
    gancho('antesDaLiberacao', { quarentena, dono, esperado: atual });
    if (!mesmaIdentidade(dono, atual)) {
      try {
        fs.renameSync(quarentena, dir);
      } catch {
        quarentenasOrfas.push(quarentena);
      }
      return false;
    }
    fs.rmSync(quarentena, { recursive: true, force: true });
    meuDono = null;
    return true;
  }

  return Object.freeze({ ownerId, acquire, renovar, release });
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

module.exports = { DEFAULT_TIMEOUT_MS, LOCK_TTL_MS, LOCK_GRACE_MS, storageValido, withTimeout, podeRecuperar, donoValido, createFileLock, runBackupRetentionAsync };
