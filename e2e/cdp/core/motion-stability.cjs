'use strict';

/* C.O.D.E. CDP — estabilidade visual e fadiga por movimento.
 *
 * Funções puras: calculam CLS por janela de sessão e classificam métricas de
 * movimento. Não acessam o DOM nem o navegador.
 */

/* CLS por janela de sessão (definição web-vitals): janelas de no máximo 5s,
 * com no máximo 1s entre deslocamentos; vale a maior soma. */
function sessionWindowCls(entries) {
  const list = (Array.isArray(entries) ? entries : [])
    .filter((e) => e && Number.isFinite(Number(e.startTime)) && Number.isFinite(Number(e.value)) && Number(e.value) >= 0)
    .map((e) => ({ startTime: Number(e.startTime), value: Number(e.value) }))
    .sort((a, b) => a.startTime - b.startTime);
  let max = 0;
  let soma = 0;
  let janelaInicio = null;
  let ultimo = null;
  for (const e of list) {
    if (janelaInicio === null || e.startTime - ultimo > 1000 || e.startTime - janelaInicio > 5000) {
      soma = 0;
      janelaInicio = e.startTime;
    }
    soma += e.value;
    ultimo = e.startTime;
    if (soma > max) max = soma;
  }
  return Number(max.toFixed(4));
}

/* Classifica uma aba: CLS bom até 0,1; ruim acima de 0,25; e redução de
 * movimento respeitada quando nenhuma animação relevante continua rodando. */
function classifyMotion(metrics, thresholds = {}) {
  const m = metrics || {};
  const t = { clsBom: 0.1, clsRuim: 0.25, duracaoRelevante: 200, ...thresholds };
  const issues = [];
  const cls = Number(m.cls) || 0;
  if (cls > t.clsRuim) issues.push(`CLS ${cls} > ${t.clsRuim} (instável)`);
  else if (cls > t.clsBom) issues.push(`CLS ${cls} > ${t.clsBom} (atenção)`);
  const relevantes = Array.isArray(m.animacoesRelevantesReduzidas) ? m.animacoesRelevantesReduzidas : [];
  if (m.reducaoRespeitada === false || relevantes.length) {
    issues.push(`${relevantes.length} animação(ões) relevante(s) continuam com prefers-reduced-motion${relevantes.length ? ': ' + relevantes.join(', ') : ''}`);
  }
  return {
    status: issues.length ? 'ATENCAO' : 'PASS',
    severidade: cls > t.clsRuim ? 'ALTA' : issues.length ? 'MEDIA' : 'NENHUMA',
    issues,
  };
}

function summarizeMotion(tabs) {
  const list = Array.isArray(tabs) ? tabs : [];
  const atencao = list.filter((t) => t && t.status === 'ATENCAO');
  return {
    total: list.length,
    passed: list.length - atencao.length,
    attention: atencao.length,
    status: atencao.length ? 'ATENCAO' : 'PASS',
    attentionTabs: atencao.map((t) => t.tab),
    maiorCls: list.reduce((max, t) => Math.max(max, Number(t && t.cls) || 0), 0),
  };
}

module.exports = { sessionWindowCls, classifyMotion, summarizeMotion };
