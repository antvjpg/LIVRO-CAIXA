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

/* Classificação sem reprovar por padrão: aponta pontos de atenção. */
function classifyComfort(metrics, thresholds = {}) {
  const m = metrics || {};
  const t = { minFont: 10, maxLineCh: 90, minContent: 0.25, maxWhitespace: 0.85, ...thresholds };
  const issues = [];
  if (m.minFontSize != null && m.minFontSize < t.minFont) issues.push(`fonte mínima ${m.minFontSize}px < ${t.minFont}px`);
  if (m.maxCh != null && m.maxCh > t.maxLineCh) issues.push(`linha longa ~${m.maxCh}ch > ${t.maxLineCh}ch`);
  if (m.contentCoverage != null && m.contentCoverage < t.minContent) issues.push(`densidade ${(m.contentCoverage * 100).toFixed(0)}% < ${(t.minContent * 100).toFixed(0)}%`);
  if (m.whitespace != null && m.whitespace > t.maxWhitespace) issues.push(`espaço livre ${(m.whitespace * 100).toFixed(0)}% > ${(t.maxWhitespace * 100).toFixed(0)}%`);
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

module.exports = { summarizeTypography, coverageRatio, classifyComfort, summarizeTabs };
