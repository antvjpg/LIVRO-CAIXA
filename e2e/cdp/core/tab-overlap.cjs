'use strict';

/* C.O.D.E. CDP — regra de sobreposição de abas/páginas.
 *
 * Funções puras: recebem o estado medido no navegador e decidem se mais de uma
 * página está visível ao mesmo tempo (ou se a ativa não está visível).
 */

function overlapArea(a, b) {
  if (!a || !b) return 0;
  const largura = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const altura = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return largura > 0 && altura > 0 ? largura * altura : 0;
}

function isVisible(view) {
  if (!view || !view.rect) return false;
  const { rect } = view;
  if (!(rect.width > 0) || !(rect.height > 0)) return false;
  if (view.display === 'none' || view.visibility === 'hidden') return false;
  if (Number(view.opacity) === 0) return false;
  return true;
}

/* state: { tab, views: [{ id, active, display, visibility, opacity, rect }] } */
function analyzeTabState(state) {
  const views = Array.isArray(state && state.views) ? state.views : [];
  const active = views.filter((v) => v && v.active).map((v) => v.id);
  const visible = views.filter(isVisible).map((v) => v.id);
  const problems = [];

  if (active.length !== 1) problems.push(`aba ativa esperada: 1; encontradas: ${active.length}`);
  if (visible.length !== 1) problems.push(`páginas visíveis esperadas: 1; encontradas: ${visible.length} (${visible.join(', ') || 'nenhuma'})`);
  if (active.length === 1 && visible.length && !visible.includes(active[0])) problems.push(`aba ativa ${active[0]} não está visível`);

  const visiveis = views.filter(isVisible);
  const overlaps = [];
  for (let i = 0; i < visiveis.length; i += 1) {
    for (let j = i + 1; j < visiveis.length; j += 1) {
      const area = overlapArea(visiveis[i].rect, visiveis[j].rect);
      if (area > 0) overlaps.push({ a: visiveis[i].id, b: visiveis[j].id, area: Math.round(area) });
    }
  }
  if (overlaps.length) problems.push(`sobreposição visível: ${overlaps.map((o) => o.a + '×' + o.b).join(', ')}`);

  return {
    tab: state && state.tab ? state.tab : null,
    active,
    visible,
    overlaps,
    problems,
    status: problems.length ? 'FAIL' : 'PASS',
  };
}

function summarizeTabStates(states) {
  const list = Array.isArray(states) ? states : [];
  const failed = list.filter((s) => s && s.status === 'FAIL');
  return {
    total: list.length,
    passed: list.length - failed.length,
    failed: failed.length,
    status: failed.length ? 'FAIL' : 'PASS',
    failedTabs: failed.map((s) => s.tab),
  };
}

module.exports = { overlapArea, isVisible, analyzeTabState, summarizeTabStates };
