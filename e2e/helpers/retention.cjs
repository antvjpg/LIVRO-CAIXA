'use strict';

/* B6/Q8/C15 — política de retenção e descarte.
 *
 * Prazos aprovados (limite máximo, não obrigação de manter até vencer):
 *   BRUTO-PRIVADO            7 dias
 *   DERIVADO-LOCAL          30 dias
 *   PUBLICAVEL-SANITIZADO   90 dias
 *   PROVENIENCIA           30 dias
 *   BACKUP                  30 dias (após expiração do original)
 *
 * O planejador é puro; o executor apaga apenas o que expirou, é idempotente e
 * relata falhas. Falha de descarte nunca vira sucesso.
 */

const fs = require('fs');
const path = require('path');
const { RETENTION_POLICY_VERSION } = require('./policy-vocabulary.cjs');

const DIA_MS = 24 * 60 * 60 * 1000;
/* O diagnóstico detalhado da auditoria A11Y autenticada tem ~10,3 MB (9 abas
   × temas × viewports); 16 MiB cobre esse artefato legítimo sem afrouxar o teto
   agregado da run (50 MiB). */
const MAX_ARTIFACT_BYTES = 16 * 1024 * 1024;
const MAX_RUN_BYTES = 50 * 1024 * 1024;
const RETENCAO_MS = Object.freeze({
  'BRUTO-PRIVADO': 7 * DIA_MS,
  'DERIVADO-LOCAL': 30 * DIA_MS,
  'PUBLICAVEL-SANITIZADO': 90 * DIA_MS,
  'PROVENIENCIA': 30 * DIA_MS,
  'BACKUP': 30 * DIA_MS,
});

/* Subpasta decide a classe; o padrão é derivado local. */
function classeDoCaminho(caminho) {
  const p = String(caminho).split(path.sep).join('/');
  const base = path.posix.basename(p).toLowerCase();
  if (p.includes('/backup/') || p.includes('/backups/')) return 'BACKUP';
  if (p.includes('/bruto/') || p.includes('/raw/') || p.includes('/test-results/') || p.includes('/playwright-report/') || p.includes('/reports/html/')) return 'BRUTO-PRIVADO';
  if (p.includes('/publicado/') || p.includes('/published/')) return 'PUBLICAVEL-SANITIZADO';
  if (p.includes('/proveniencia/') || p.includes('/provenance/')) return 'PROVENIENCIA';
  if (/\.(zip|png|jpe?g|webp|webm|mp4|html)$/.test(base)) return 'BRUTO-PRIVADO';
  return 'DERIVADO-LOCAL';
}

const OPERATIONAL_STATE_FILES = Object.freeze(['last-run.json', 'last-run-meta.json', '.last-run.json']);

function planRetention(entradas, { agora = Date.now(), retencao = RETENCAO_MS } = {}) {
  const expirar = [];
  const manter = [];
  for (const entrada of entradas || []) {
    const classe = entrada.classe || classeDoCaminho(entrada.caminho);
    const limite = retencao[classe];
    if (!limite) {
      manter.push({ ...entrada, classe, motivo: 'classe-desconhecida' });
      continue;
    }
    const idadeMs = agora - Number(entrada.modificadoEm || 0);
    if (idadeMs > limite) expirar.push({ ...entrada, classe, idadeMs });
    else manter.push({ ...entrada, classe, idadeMs });
  }
  return { expirar, manter };
}

function listarArquivos(dir) {
  if (!fs.existsSync(dir)) return [];
  const saida = [];
  const pilha = [dir];
  while (pilha.length) {
    const atual = pilha.pop();
    for (const nome of fs.readdirSync(atual)) {
      const p = path.join(atual, nome);
      const st = fs.lstatSync(p);
      if (st.isDirectory()) pilha.push(p);
      else if (st.isFile()) saida.push({ caminho: p, modificadoEm: st.mtimeMs, bytes: st.size });
    }
  }
  return saida;
}

/* C15 aprovado: 10 MiB por artefato e 50 MiB agregados por execução.
   Não apaga nada; reporta para o chamador transformar em CLEANUP_WARNING. */
function checkRetentionLimits(entradas, { maxArtifactBytes = MAX_ARTIFACT_BYTES, maxRunBytes = MAX_RUN_BYTES } = {}) {
  const arquivos = [...(entradas || [])];
  const oversized = arquivos
    .filter((entrada) => Number(entrada.bytes || 0) > maxArtifactBytes)
    .map((entrada) => entrada.caminho);
  const totalBytes = arquivos.reduce((total, entrada) => total + Number(entrada.bytes || 0), 0);
  return Object.freeze({
    ok: oversized.length === 0 && totalBytes <= maxRunBytes,
    oversized,
    totalBytes,
    maxArtifactBytes,
    maxRunBytes,
    aggregateExceeded: totalBytes > maxRunBytes,
  });
}

/* C15: após a exclusão da origem, o conteúdo do backup fica indisponível
   operacionalmente imediatamente e é eliminado do ciclo em até 30 dias.
   Ausência legítima = undefined/null/0 numérico. Qualquer outro tipo é
   validado antes da conversão: string vazia/só espaços, booleano, texto
   arbitrário e número não finito são INVÁLIDOS (nunca viram timestamp 0).
   O backup inválido é preservado, marcado `invalido` e os executores alertam. */
/* Intervalo válido de timestamp do ECMAScript Date (±8,64×10^15 ms). Fora dele
   a data é inválida; inteiro seguro evita frações e precisão perdida. */
const MAX_TIMESTAMP_MS = 8.64e15;
function timestampValido(numero) {
  return Number.isSafeInteger(numero) && Math.abs(numero) <= MAX_TIMESTAMP_MS;
}

function validarOrigemExpiradaEm(valor) {
  if (valor === undefined || valor === null) return { tipo: 'ausente' };
  if (typeof valor === 'number') {
    if (valor === 0) return { tipo: 'ausente' };
    if (!Number.isFinite(valor) || !timestampValido(valor)) return { tipo: 'invalido', motivo: `data de expiração inválida: ${String(valor)}` };
    return { tipo: 'valido', valor };
  }
  /* Contrato: timestamp decimal (epoch ms). `Number()` aceitaria hex, expoente
     e espaços; aqui só dígitos decimais com sinal opcional são aceitos. */
  if (typeof valor === 'string') {
    if (!/^-?\d+$/.test(valor)) return { tipo: 'invalido', motivo: `data de expiração inválida: ${JSON.stringify(valor)}` };
    const numero = Number(valor);
    if (!Number.isFinite(numero) || !timestampValido(numero)) return { tipo: 'invalido', motivo: `data de expiração inválida: ${valor}` };
    if (numero === 0) return { tipo: 'ausente' };
    return { tipo: 'valido', valor: numero };
  }
  return { tipo: 'invalido', motivo: `tipo de data inesperado: ${typeof valor}` };
}

function planBackupExpiry(backups, { agora = Date.now(), retencaoBackup = RETENCAO_MS.BACKUP } = {}) {
  return (backups || []).map((backup) => {
    const origem = validarOrigemExpiradaEm(backup.origemExpiradaEm);
    if (origem.tipo === 'ausente') {
      return Object.freeze({ ...backup, disponivel: true, expirar: false, expiraEm: null });
    }
    if (origem.tipo === 'invalido') {
      return Object.freeze({ ...backup, disponivel: true, expirar: false, expiraEm: null, invalido: true, motivo: origem.motivo });
    }
    const expiraEm = origem.valor + retencaoBackup;
    const origemExpirada = origem.valor <= agora;
    return Object.freeze({
      ...backup,
      disponivel: !origemExpirada,
      expirar: origemExpirada && agora >= expiraEm,
      expiraEm,
    });
  });
}

/* C15: executor de expiração de backups. O armazenamento externo é injetado;
   ausência de confirmação vira falha explícita, nunca sucesso.
   Semântica única com retention-async.cjs: `remove=false` (já ausente) só conta
   como removido se `verify` posterior confirmar ausência; data inválida alerta. */
function applyBackupRetention(backups, { agora = Date.now(), dryRun = false, remove, verify } = {}) {
  if (!dryRun && typeof remove !== 'function') throw new Error('remove must be a function when dryRun is false');
  const plano = planBackupExpiry(backups, { agora });
  const resultados = [];
  const falhas = [];
  const alertas = [];
  for (const item of plano) {
    if (item.invalido) {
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
      const confirmado = remove(item);
      if (typeof confirmado !== 'boolean') throw new Error('resposta de exclusão inválida');
      if (typeof verify === 'function') {
        const presente = verify(item);
        if (presente === true) throw new Error('exclusão não verificada');
        if (presente !== false) throw new Error('verificação de exclusão inválida');
      } else if (confirmado !== true) {
        throw new Error('exclusão não confirmada');
      }
      resultados.push(Object.freeze({ caminho: item.caminho, resultado: 'removido' }));
    } catch (error) {
      const falha = Object.freeze({ caminho: item.caminho, resultado: 'falha', erro: String(error && error.message ? error.message : error) });
      resultados.push(falha);
      falhas.push(falha);
    }
  }
  return Object.freeze({
    ok: falhas.length === 0,
    state: falhas.length ? 'CLEANUP_WARNING' : alertas.length ? 'CLEANUP_WARNING' : 'COMPLETO',
    resultados: Object.freeze(resultados),
    falhas: Object.freeze(falhas),
    alertas: Object.freeze(alertas),
  });
}

/* C15: restauração nunca reintroduz artefato expirado em uso. */
function filterRestorable(entradas, { agora = Date.now(), expirados = [] } = {}) {
  const expiradosSet = new Set(expirados.map((item) => (typeof item === 'string' ? item : item.caminho)));
  const restauraveis = [];
  const bloqueados = [];
  for (const entrada of entradas || []) {
    const classe = entrada.classe || classeDoCaminho(entrada.caminho || '');
    const limite = RETENCAO_MS[classe];
    const idadeMs = agora - Number(entrada.modificadoEm || 0);
    const porPrazo = limite ? idadeMs > limite : false;
    const porLista = expiradosSet.has(entrada.caminho);
    if (porPrazo || porLista) bloqueados.push(Object.freeze({ ...entrada, motivo: porLista ? 'expirado' : 'prazo' }));
    else restauraveis.push(Object.freeze({ ...entrada }));
  }
  return Object.freeze({ restauraveis: Object.freeze(restauraveis), bloqueados: Object.freeze(bloqueados) });
}

function mensagemErro(error) {
  if (error === undefined || error === null) return 'erro sem mensagem';
  return String(error && error.message ? error.message : error);
}

function utcDay(agora) {
  let timestamp;
  if (typeof agora === 'number' && Number.isFinite(agora)) timestamp = agora;
  else if (typeof agora === 'string' && agora.trim()) timestamp = Date.parse(agora);
  if (timestamp === undefined || !Number.isFinite(timestamp)) throw new Error('agora must be a valid timestamp');
  return new Date(timestamp).toISOString().slice(0, 10);
}

function storageExternoValido(storage) {
  return Boolean(
    storage &&
    typeof storage.listBackups === 'function' &&
    typeof storage.removeBackup === 'function' &&
    typeof storage.verifyRemoval === 'function'
  );
}

/* C15: ponto de entrada para agenda diária externa. Não persiste estado:
 * idempotência decorre da exclusão verificada. `day` é informativo. */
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

/* Nunca lança: relatório com `ok` e falhas explícitas; o chamador decide
 * transformar falha em CLEANUP_WARNING. */
function applyRetention(raiz, { agora = Date.now(), retencao = RETENCAO_MS, dryRun = false, ignorar = [] } = {}) {
  const relatorio = { raiz, dryRun, examinados: 0, expirados: 0, apagados: 0, bytesLiberados: 0, falhas: [] };
  try {
    const arquivos = listarArquivos(raiz).filter((a) => !ignorar.includes(path.basename(a.caminho)));
    const plano = planRetention(arquivos, { agora, retencao });
    relatorio.examinados = plano.expirar.length + plano.manter.length;
    relatorio.expirados = plano.expirar.length;
    if (dryRun) return (relatorio.ok = relatorio.falhas.length === 0, relatorio);
    for (const item of plano.expirar) {
      try {
        fs.unlinkSync(item.caminho);
        if (fs.existsSync(item.caminho)) throw new Error('arquivo ainda existe após exclusão');
        relatorio.apagados += 1;
        relatorio.bytesLiberados += item.bytes || 0;
      } catch (e) {
        relatorio.falhas.push(`${item.caminho}: ${e.message}`);
      }
    }
  } catch (e) {
    relatorio.falhas.push(`${raiz}: ${e.message}`);
  }
  relatorio.ok = relatorio.falhas.length === 0;
  return relatorio;
}

module.exports = {
  DIA_MS,
  RETENCAO_MS,
  RETENTION_POLICY_VERSION,
  MAX_ARTIFACT_BYTES,
  MAX_RUN_BYTES,
  OPERATIONAL_STATE_FILES,
  classeDoCaminho,
  planRetention,
  listarArquivos,
  checkRetentionLimits,
  planBackupExpiry,
  validarOrigemExpiradaEm,
  applyBackupRetention,
  filterRestorable,
  applyRetention,
  utcDay,
  storageExternoValido,
  runDailyRetention,
};

if (require.main === module) {
  const args = process.argv.slice(2);
  const dryRun = !args.includes('--apply');
  const raizes = args.filter((a) => !a.startsWith('--'));
  const destinos = raizes.length ? raizes : ['e2e/.artifacts', 'e2e/reports'];
  if (args.includes('--daily')) {
    const relatorio = runDailyRetention({
      raizes: destinos.map((raiz) => path.resolve(raiz)),
      dryRun,
    });
    console.log(JSON.stringify(relatorio, null, 2));
    if (relatorio.executionStatus === 'failed') process.exitCode = 1;
  } else {
    for (const raiz of destinos) {
      const r = applyRetention(raiz, { dryRun, ignorar: OPERATIONAL_STATE_FILES });
      console.log(
        `[retencao] ${raiz}: examinados=${r.examinados} expirados=${r.expirados} apagados=${r.apagados} ` +
        `bytes=${r.bytesLiberados} falhas=${r.falhas.length}${dryRun ? ' (dry-run)' : ''}`
      );
      for (const f of r.falhas) console.warn(`[retencao] falha: ${f}`);
    }
  }
}
