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

const DIA_MS = 24 * 60 * 60 * 1000;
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

module.exports = { DIA_MS, RETENCAO_MS, OPERATIONAL_STATE_FILES, classeDoCaminho, planRetention, listarArquivos, applyRetention };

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
