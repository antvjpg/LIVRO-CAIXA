'use strict';

/* B6/Q8/C15 — política de retenção e descarte.
 *
 * Prazos aprovados (limite máximo, não obrigação de manter até vencer):
 *   BRUTO-PRIVADO            7 dias
 *   DERIVADO-LOCAL          30 dias
 *   PUBLICAVEL-SANITIZADO   90 dias
 *   PROVENIENCIA           180 dias
 *   BACKUP                  30 dias (após expiração do original)
 *
 * O planejador é puro; o executor apaga apenas o que expirou, é idempotente e
 * relata falhas. Falha de descarte nunca vira sucesso.
 */

const fs = require('fs');
const path = require('path');
const { RETENTION_POLICY_VERSION } = require('./policy-vocabulary.cjs');

const DIA_MS = 24 * 60 * 60 * 1000;
const MAX_ARTIFACT_BYTES = 10 * 1024 * 1024;
const MAX_RUN_BYTES = 50 * 1024 * 1024;
const RETENCAO_MS = Object.freeze({
  'BRUTO-PRIVADO': 7 * DIA_MS,
  'DERIVADO-LOCAL': 30 * DIA_MS,
  'PUBLICAVEL-SANITIZADO': 90 * DIA_MS,
  'PROVENIENCIA': 180 * DIA_MS,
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
   operacionalmente imediatamente e é eliminado do ciclo em até 30 dias. */
function planBackupExpiry(backups, { agora = Date.now(), retencaoBackup = RETENCAO_MS.BACKUP } = {}) {
  return (backups || []).map((backup) => {
    const origemExpiradaEm = Number(backup.origemExpiradaEm || 0);
    if (!origemExpiradaEm) {
      return Object.freeze({ ...backup, disponivel: true, expirar: false, expiraEm: null });
    }
    const expiraEm = origemExpiradaEm + retencaoBackup;
    return Object.freeze({
      ...backup,
      disponivel: false,
      expirar: agora >= expiraEm,
      expiraEm,
    });
  });
}

/* C15: executor de expiração de backups. O armazenamento externo é injetado;
   ausência de confirmação vira falha explícita, nunca sucesso. */
function applyBackupRetention(backups, { agora = Date.now(), dryRun = false, remove } = {}) {
  if (!dryRun && typeof remove !== 'function') throw new Error('remove must be a function when dryRun is false');
  const plano = planBackupExpiry(backups, { agora });
  const resultados = [];
  const falhas = [];
  for (const item of plano) {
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
      if (confirmado !== true) throw new Error('exclusão não confirmada');
      resultados.push(Object.freeze({ caminho: item.caminho, resultado: 'removido' }));
    } catch (error) {
      const falha = Object.freeze({ caminho: item.caminho, resultado: 'falha', erro: String(error && error.message ? error.message : error) });
      resultados.push(falha);
      falhas.push(falha);
    }
  }
  return Object.freeze({
    ok: falhas.length === 0,
    state: falhas.length ? 'CLEANUP_WARNING' : 'COMPLETO',
    resultados: Object.freeze(resultados),
    falhas: Object.freeze(falhas),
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
  applyBackupRetention,
  filterRestorable,
  applyRetention,
};

if (require.main === module) {
  const args = process.argv.slice(2);
  const dryRun = !args.includes('--apply');
  const raizes = args.filter((a) => !a.startsWith('--'));
  for (const raiz of raizes.length ? raizes : ['e2e/.artifacts', 'e2e/reports']) {
    const r = applyRetention(raiz, { dryRun, ignorar: OPERATIONAL_STATE_FILES });
    console.log(
      `[retencao] ${raiz}: examinados=${r.examinados} expirados=${r.expirados} apagados=${r.apagados} ` +
      `bytes=${r.bytesLiberados} falhas=${r.falhas.length}${dryRun ? ' (dry-run)' : ''}`
    );
    for (const f of r.falhas) console.warn(`[retencao] falha: ${f}`);
  }
}
