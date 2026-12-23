'use strict';

/* C.O.D.E. PERF/SIM — regras puras da varredura de interações.
 *
 * Recebe descritores de elementos interativos coletados no navegador,
 * classifica o risco de cada um, monta o plano e agrega os resultados.
 * Não acessa DOM nem navegador (testável com node --test).
 */

const CATEGORIAS = Object.freeze(['IGNORAR', 'TOGGLE', 'PAINEL', 'MUTACAO']);

/* Rótulos/ids que nunca devem ser acionados automaticamente. */
const DENY_PADRAO = Object.freeze([
  /sair|logout|encerrar sess/i,
  /excluir conta|apagar conta|deletar conta|delete account/i,
  /apagar tudo|limpar (dados|tudo)|resetar|reset\b|restaurar padr/i,
  /desconectar|revogar|desvincular/i,
]);

const CAMPOS_PROIBIDOS = Object.freeze(['file', 'password', 'hidden']);

function textoDe(t) {
  return [t && t.id, t && t.label, t && t.classes, t && t.href].filter(Boolean).join(' ');
}

/* Uma única razão de bloqueio, ou null. */
function motivoIgnorar(t, opcoes = {}) {
  if (!t || !t.tag) return 'descritor inválido';
  if (t.disabled) return 'desabilitado';
  const type = String(t.type || '').toLowerCase();
  if (t.tag === 'input' && CAMPOS_PROIBIDOS.includes(type)) return `input ${type}`;
  if (t.tag === 'a' && t.href) {
    if (/^(https?:)?\/\//i.test(t.href) && !(opcoes.mesmaOrigem && t.mesmaOrigem)) return 'link externo';
    if (/\.(pdf|zip|csv|xlsx?|docx?|json|xml)(\?|$)/i.test(t.href)) return 'download';
  }
  if (t.download) return 'download';
  const alvo = textoDe(t);
  const negadas = opcoes.deny || DENY_PADRAO;
  for (const regra of negadas) if (regra.test(alvo)) return 'ação destrutiva/sensível: ' + regra.source.slice(0, 40);
  return null;
}

/* Classifica um descritor: { categoria, motivo }. */
function classifyTarget(t, opcoes = {}) {
  const motivo = motivoIgnorar(t, opcoes);
  if (motivo) return { categoria: 'IGNORAR', motivo };
  const label = String((t && (t.label || t.id)) || '');
  const classes = String((t && t.classes) || '');
  if (t.tag === 'summary' || t.ariaHasPopup || t.ariaControls) {
    return { categoria: 'PAINEL', motivo: 'abre painel/detalhe' };
  }
  if (t.ariaPressed != null || t.ariaExpanded != null) {
    return { categoria: 'TOGGLE', motivo: 'estado aria alternável' };
  }
  if (/abrir|filtrar|detalhe|ver\b|editar|novo|adicionar|criar|configurar|ajustar|conciliar|importar|exportar|compartilhar|menu|drawer|modal/i.test(label + ' ' + classes)) {
    return { categoria: 'PAINEL', motivo: 'rótulo indica abertura de painel' };
  }
  if (/mostrar|ocultar|expandir|recolher|tema|fonte|alternar/i.test(label)) {
    return { categoria: 'TOGGLE', motivo: 'rótulo indica alternância' };
  }
  return { categoria: 'MUTACAO', motivo: 'ação que pode alterar estado/dados' };
}

/* Recebe descritores, aplica classificação, remove duplicatas e limita. */
function buildPlan(targets, opcoes = {}) {
  const maxTargets = Number.isFinite(opcoes.maxTargets) && opcoes.maxTargets > 0 ? Math.floor(opcoes.maxTargets) : 120;
  const vistos = new Set();
  const alvos = [];
  for (const t of Array.isArray(targets) ? targets : []) {
    if (!t || !t.selector) continue;
    const chave = (t.tab || '') + '|' + t.selector;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const { categoria, motivo } = classifyTarget(t, opcoes);
    if (categoria === 'IGNORAR' && !opcoes.incluirIgnorados) continue;
    alvos.push({ ...t, categoria, motivo });
  }
  alvos.sort((a, b) => (a.tab || '').localeCompare(b.tab || '') || CATEGORIAS.indexOf(a.categoria) - CATEGORIAS.indexOf(b.categoria) || (a.selector || '').localeCompare(b.selector || ''));
  const previstos = alvos.slice(0, maxTargets);
  const excedentes = alvos.slice(maxTargets).map((a) => ({ tab: a.tab, selector: a.selector, status: 'NOT RUN' }));
  const porCategoria = {};
  for (const a of alvos) porCategoria[a.categoria] = (porCategoria[a.categoria] || 0) + 1;
  return { alvos: previstos, excedentes, resumo: { total: alvos.length, porCategoria, executaveis: previstos.length } };
}

function percentil(valores, p) {
  const v = (Array.isArray(valores) ? valores : []).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!v.length) return null;
  const idx = Math.min(v.length - 1, Math.max(0, Math.ceil((p / 100) * v.length) - 1));
  return Number(v[idx].toFixed(1));
}

/* Agrega resultados por alvo; sem score único. */
function aggregateResults(results) {
  const lista = (Array.isArray(results) ? results : []).filter(Boolean);
  const executados = lista.filter((r) => r.status === 'MEASURED');
  const naoExecutados = lista.filter((r) => r.status !== 'MEASURED');
  const duracoes = executados.map((r) => Number(r.ms));
  const ofensores = executados
    .slice()
    .sort((a, b) => Number(b.ms) - Number(a.ms))
    .slice(0, 10)
    .map((r) => ({ tab: r.tab, selector: r.selector, categoria: r.categoria, ms: r.ms, renderMs: r.renderMs, longTasks: r.longTasks, layoutShift: r.layoutShift }));
  const comLongTask = executados.filter((r) => Number(r.longTasks) > 0).length;
  const comLayoutShift = executados.filter((r) => Number(r.layoutShift) > 0.01).length;
  return {
    total: lista.length,
    medidos: executados.length,
    naoExecutados: naoExecutados.length,
    p50: percentil(duracoes, 50),
    p95: percentil(duracoes, 95),
    max: percentil(duracoes, 100),
    comLongTask,
    comLayoutShift,
    ofensores,
  };
}

module.exports = { CATEGORIAS, DENY_PADRAO, CAMPOS_PROIBIDOS, motivoIgnorar, classifyTarget, buildPlan, percentil, aggregateResults };
