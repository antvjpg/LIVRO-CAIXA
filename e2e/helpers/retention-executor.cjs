'use strict';

/* C.O.D.E. — executor da retenção: apaga apenas o que expirou, de forma
 * idempotente, e relata falhas (falha de descarte nunca vira sucesso). */

const fs = require('fs');
const path = require('path');
const { RETENCAO_MS, planRetention, planBackupExpiry } = require('./retention-policy.cjs');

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
  listarArquivos,
  applyBackupRetention,
  applyRetention,
};
