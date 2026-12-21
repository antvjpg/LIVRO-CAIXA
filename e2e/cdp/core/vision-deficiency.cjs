'use strict';

/* C.O.D.E. CDP — simulação de deficiência visual de cor.
 *
 * Funções puras: transformam cores (sRGB) em RGB linear, aplicam matrizes de
 * simulação (protanopia, deuteranopia, tritanopia, acromatopsia) e comparam
 * contrastes WCAG antes/depois. Não acessam o DOM.
 */

const MATRICES = {
  protanopia: [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]],
  deuteranopia: [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]],
  tritanopia: [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]],
  achromatopsia: [[0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722]],
};

const TIPOS = Object.freeze(['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia']);

function srgbToLinear(v) {
  const x = Number(v) / 255;
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
}

function linearToSrgb(v) {
  const x = Math.max(0, Math.min(1, v));
  return x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
}

/* rgb: [r,g,b] 0-255. type: ver TIPOS; desconhecido devolve a cor original. */
function simulateColor(rgb, type) {
  if (!Array.isArray(rgb) || rgb.length !== 3) throw new TypeError('simulateColor: rgb inválido');
  const original = rgb.map((v) => Math.round(Number(v)));
  const m = MATRICES[type];
  if (!m) return original;
  const [r, g, b] = rgb.map(srgbToLinear);
  const out = m.map((row) => row[0] * r + row[1] * g + row[2] * b);
  return out.map((v) => Math.round(linearToSrgb(v) * 255));
}

function relativeLuminance(rgb) {
  const [r, g, b] = rgb.map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/* pairs: [{ label, fg:[r,g,b], bg:[r,g,b], kind:'text'|'ui' }]
 * Sinaliza regressões: passava no contraste normal e cai abaixo do limite
 * na simulação. thresholds: { text:4.5, ui:3 }. */
function auditPairs(pairs, thresholds = {}) {
  const t = { text: 4.5, ui: 3, ...thresholds };
  const list = Array.isArray(pairs) ? pairs : [];
  return list.map((pair) => {
    const limite = pair.kind === 'ui' ? t.ui : t.text;
    const base = contrastRatio(pair.fg, pair.bg);
    const simulacoes = {};
    for (const tipo of TIPOS) {
      const fg = simulateColor(pair.fg, tipo);
      const bg = simulateColor(pair.bg, tipo);
      simulacoes[tipo] = Number(contrastRatio(fg, bg).toFixed(2));
    }
    const regressoes = TIPOS.filter((tipo) => base >= limite && simulacoes[tipo] < limite);
    return {
      label: pair.label,
      kind: pair.kind || 'text',
      base: Number(base.toFixed(2)),
      limite,
      simulacoes,
      regressoes,
      status: regressoes.length ? 'ATENCAO' : 'PASS',
    };
  });
}

function summarizeAudit(results) {
  const list = Array.isArray(results) ? results : [];
  const atencao = list.filter((r) => r && r.status === 'ATENCAO');
  return {
    total: list.length,
    passed: list.length - atencao.length,
    attention: atencao.length,
    status: atencao.length ? 'ATENCAO' : 'PASS',
    porTipo: TIPOS.reduce((acc, tipo) => {
      acc[tipo] = atencao.filter((r) => r.regressoes.includes(tipo)).length;
      return acc;
    }, {}),
  };
}

module.exports = { TIPOS, simulateColor, contrastRatio, relativeLuminance, auditPairs, summarizeAudit };
