'use strict';

/* C.O.D.E. — política de retenção e descarte (B6/Q8/C15).
 *
 * Prazos aprovados (limite máximo, não obrigação de manter até vencer):
 *   BRUTO-PRIVADO 7 dias · DERIVADO-LOCAL 30 · PUBLICAVEL-SANITIZADO 90
 *   PROVENIENCIA 30 · BACKUP 30 (após expiração do original)
 *
 * Somente regras e planejadores puros: nada aqui apaga arquivos. */

const path = require('path');
const { RETENTION_POLICY_VERSION } = require('./policy-vocabulary.cjs');

const DIA_MS = 24 * 60 * 60 * 1000;

const MAX_ARTIFACT_BYTES = 16 * 1024 * 1024;

const MAX_RUN_BYTES = 50 * 1024 * 1024;

const RETENCAO_MS = Object.freeze({
  'BRUTO-PRIVADO': 7 * DIA_MS,
  'DERIVADO-LOCAL': 30 * DIA_MS,
  'PUBLICAVEL-SANITIZADO': 90 * DIA_MS,
  'PROVENIENCIA': 30 * DIA_MS,
  'BACKUP': 30 * DIA_MS,
});

const OPERATIONAL_STATE_FILES = Object.freeze(['last-run.json', 'last-run-meta.json', '.last-run.json']);

const MAX_TIMESTAMP_MS = 8.64e15;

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

module.exports = {
  RETENTION_POLICY_VERSION,
  DIA_MS,
  MAX_ARTIFACT_BYTES,
  MAX_RUN_BYTES,
  RETENCAO_MS,
  OPERATIONAL_STATE_FILES,
  MAX_TIMESTAMP_MS,
  classeDoCaminho,
  planRetention,
  checkRetentionLimits,
  timestampValido,
  validarOrigemExpiradaEm,
  planBackupExpiry,
  filterRestorable,
  utcDay,
  storageExternoValido,
};
