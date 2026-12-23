'use strict';

/* C.O.D.E. CDP — métricas de conforto visual (tipografia, legibilidade e densidade).
 *
 * Funções puras: recebem amostras coletadas no navegador e calculam métricas.
 * Não acessam o DOM.
 */

/* Amostra de texto: { fontSize, lineHeight|null, width, area, textLength }. */
function summarizeTypography(samples) {
  const list = (Array.isArray(samples) ? samples : [])
    .filter((s) => s && Number.isFinite(Number(s.fontSize)) && Number(s.fontSize) > 0);
  const sizeHistogram = {};
  const lineHeightRatios = {};
  let belowCritical = 0;
  let belowSmall = 0;
  let outsideComfortable = 0;
  let normalLineHeight = 0;
  let maxCh = 0;
  let textArea = 0;
  let totalChars = 0;
  for (const s of list) {
    const size = Math.round(Number(s.fontSize) * 2) / 2;
    sizeHistogram[size] = (sizeHistogram[size] || 0) + 1;
    if (size < 10) belowCritical += 1;
    if (size < 12) belowSmall += 1;
    const lh = Number(s.lineHeight);
    if (Number.isFinite(lh) && lh > 0) {
      const ratio = Math.round((lh / s.fontSize) * 20) / 20;
      lineHeightRatios[ratio] = (lineHeightRatios[ratio] || 0) + 1;
      if (ratio < 1.2 || ratio > 1.6) outsideComfortable += 1;
    } else {
      normalLineHeight += 1;
    }
    const ch = Number(s.width) / (s.fontSize * 0.5);
    if (Number.isFinite(ch)) maxCh = Math.max(maxCh, ch);
    textArea += Number(s.area) || 0;
    totalChars += Number(s.textLength) || 0;
  }
  return {
    count: list.length,
    minFontSize: list.length ? Math.min(...list.map((s) => Number(s.fontSize))) : null,
    maxFontSize: list.length ? Math.max(...list.map((s) => Number(s.fontSize))) : null,
    sizeHistogram,
    lineHeightRatios,
    belowCritical,
    belowSmall,
    outsideComfortable,
    normalLineHeight,
    maxCh: Math.round(maxCh),
    textArea: Math.round(textArea),
    totalChars,
  };
}

/* Cobertura de área por rasterização em grade: proporção do viewport ocupada
 * pelos retângulos informados (união, sem somar sobreposições). */
function coverageRatio(rects, viewport, cell = 8) {
  const width = Math.max(0, Math.floor(Number(viewport && viewport.width) || 0));
  const height = Math.max(0, Math.floor(Number(viewport && viewport.height) || 0));
  if (!width || !height) return 0;
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const grid = new Uint8Array(cols * rows);
  for (const rect of Array.isArray(rects) ? rects : []) {
    if (!rect) continue;
    const [left, top, right, bottom] = rect.map(Number);
    if (![left, top, right, bottom].every(Number.isFinite)) continue;
    const x0 = Math.max(0, Math.floor(left / cell));
    const x1 = Math.min(cols - 1, Math.floor((right - 0.01) / cell));
    const y0 = Math.max(0, Math.floor(top / cell));
    const y1 = Math.min(rows - 1, Math.floor((bottom - 0.01) / cell));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) grid[y * cols + x] = 1;
    }
  }
  let covered = 0;
  for (const v of grid) covered += v;
  return covered / (cols * rows);
}

/* Amostra de espaçamento por elemento: { el, h, w, pt, pr, pb, pl, mt, mr, mb, ml, gap, gapCol }. */
function summarizeSpacing(samples, thresholds = {}) {
  const t = { padding: 40, margin: 40, gap: 32, ...thresholds };
  const list = Array.isArray(samples) ? samples.filter(Boolean) : [];
  const props = {
    padding: ['pt', 'pr', 'pb', 'pl'],
    /* margens horizontais automáticas (alinhamento) resolvem para px no computed style */
    margin: ['mt', 'mb'],
    gap: ['gap', 'gapCol'],
  };
  const acima = [];
  let maxPadding = 0;
  let maxMargin = 0;
  let maxGap = 0;
  for (const s of list) {
    for (const [tipo, chaves] of Object.entries(props)) {
      for (const chave of chaves) {
        const valor = Number(s[chave]) || 0;
        if (tipo === 'padding') maxPadding = Math.max(maxPadding, valor);
        else if (tipo === 'margin') maxMargin = Math.max(maxMargin, valor);
        else maxGap = Math.max(maxGap, valor);
        if (valor > t[tipo]) acima.push({ el: s.el || '', prop: chave, valor: Math.round(valor) });
      }
    }
  }
  const porProp = {};
  for (const a of acima) {
    const k = a.prop + '=' + a.valor;
    if (!porProp[k]) porProp[k] = { valor: k, ocorrencias: 0, exemplo: a.el };
    porProp[k].ocorrencias += 1;
  }
  return {
    elementos: list.length,
    acimaDoLimite: acima.length,
    maxPadding: Math.round(maxPadding),
    maxMargin: Math.round(maxMargin),
    maxGap: Math.round(maxGap),
    principais: Object.values(porProp).sort((a, b) => b.ocorrencias - a.ocorrencias).slice(0, 6),
  };
}

/* Elementos maiores que o viewport (potenciais componentes grandes demais). */
function summarizeOversized(elements, viewport) {
  const vw = Number(viewport && viewport.width) || 0;
  const vh = Number(viewport && viewport.height) || 0;
  const list = Array.isArray(elements) ? elements.filter(Boolean) : [];
  const mapped = list.map((e) => ({ el: e.el || '', h: Math.round(Number(e.h) || 0), w: Math.round(Number(e.w) || 0) }));
  const largos = mapped.filter((e) => vw > 0 && e.w > vw + 0.5).sort((a, b) => b.w - a.w);
  const altos = mapped.filter((e) => vh > 0 && e.h > vh).sort((a, b) => b.h - a.h);
  return { total: largos.length + altos.length, largos: largos.slice(0, 5), maiores: altos.slice(0, 5) };
}

/* Desvio da borda esquerda dos títulos em relação à margem segura.
 * headings: [{ el, tag, text, left }]; tolerancia em px. */
function summarizeHeadings(headings, { safeInline = 14, tolerancia = 48 } = {}) {
  const list = (Array.isArray(headings) ? headings : []).filter((h) => h && Number.isFinite(Number(h.left)));
  const titulos = list.map((h) => {
    const desvio = Math.round(Number(h.left) - Number(safeInline));
    return { el: h.el || h.tag || '', tag: h.tag || '', text: String(h.text || '').slice(0, 40), desvio, status: desvio > tolerancia ? 'ATENCAO' : 'OK' };
  });
  titulos.sort((a, b) => b.desvio - a.desvio);
  return { safeInline: Number(safeInline), tolerancia, total: titulos.length, atencao: titulos.filter((t) => t.status === 'ATENCAO').length, titulos };
}

/* Classificação sem reprovar por padrão: aponta pontos de atenção. */
function classifyComfort(metrics, thresholds = {}) {
  const m = metrics || {};
  const t = { minFont: 10, maxLineCh: 90, minContent: 0.25, maxWhitespace: 0.85, ...thresholds };
  const issues = [];
  if (m.minFontSize != null && m.minFontSize < t.minFont) issues.push(`fonte mínima ${m.minFontSize}px < ${t.minFont}px`);
  if (m.maxCh != null && m.maxCh > t.maxLineCh) issues.push(`linha longa ~${m.maxCh}ch > ${t.maxLineCh}ch`);
  if (m.contentCoverage != null && m.contentCoverage < t.minContent) issues.push(`densidade ${(m.contentCoverage * 100).toFixed(0)}% < ${(t.minContent * 100).toFixed(0)}%`);
  if (m.whitespace != null && m.whitespace > t.maxWhitespace) issues.push(`espaço livre ${(m.whitespace * 100).toFixed(0)}% > ${(t.maxWhitespace * 100).toFixed(0)}%`);
  if (m.spacingAcima) issues.push(`${m.spacingAcima} espaçamento(s) acima do limite`);
  if (m.overflowWidth) issues.push(`${m.overflowWidth} elemento(s) mais largo(s) que o viewport`);
  if (m.headingIndentAtencao) issues.push(`${m.headingIndentAtencao} título(s) recuado(s) além da margem segura`);
  return { status: issues.length ? 'ATENCAO' : 'PASS', issues };
}

function summarizeTabs(tabs) {
  const list = Array.isArray(tabs) ? tabs : [];
  const attention = list.filter((t) => t && t.status === 'ATENCAO');
  return {
    total: list.length,
    passed: list.length - attention.length,
    attention: attention.length,
    status: attention.length ? 'ATENCAO' : 'PASS',
    attentionTabs: attention.map((t) => t.tab),
  };
}

module.exports = { summarizeTypography, summarizeSpacing, summarizeOversized, summarizeHeadings, coverageRatio, classifyComfort, summarizeTabs };
