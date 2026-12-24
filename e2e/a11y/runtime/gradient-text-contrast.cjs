'use strict';

/* Contraste de texto sobre fundo em gradiente (WCAG 1.4.3).
 * O axe-core classifica texto sobre gradiente/imagem como incompleto porque
 * só sabe calcular contraste sobre cor sólida; este módulo resolve o fundo
 * amostrando a interpolação do gradiente e usando o PIOR caso.
 * O coletor roda no navegador e devolve apenas cores computadas e seletores;
 * a matemática de cor fica no Node (color-contrast.cjs), onde é testável.
 * Limitação conhecida: a interpolação entre stops é feita no espaço sRGB;
 * semântica moderna do CSS interpola em Oklab — a diferença não muda o pior
 * caso quando ele cai num stop, mas margens pequenas devem ser lidas com
 * cautela. Stops translúcidos são INCONCLUSIVO (sem fundo de composição). */

const { parseColor, contrastRatio } = require('./color-contrast.cjs');

const MIN_RATIO_TEXT = 4.5;
const MIN_RATIO_LARGE = 3;

/* Divide o corpo do gradiente respeitando parênteses (rgb(), color-mix()). */
function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of text) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current);
  return parts.map((p) => p.trim()).filter(Boolean);
}

/* Extrai a cor inicial de um stop ("#fff 50%", "rgb(1, 2, 3) 50%", nome). */
function splitStop(part) {
  const fn = part.match(/^([a-z]+\([^)]*\)|#[0-9a-fA-F]+|[a-z]+)([\s\S]*)$/);
  if (!fn) return null;
  return { colorText: fn[1], rest: fn[2].trim() };
}

/* Interpreta um linear-gradient() computado/devovlido pelo Chromium.
 * Retorna [{ pos (0-1), color [r,g,b,a] }] ordenado, ou null quando o fundo
 * não é um linear-gradient com >= 2 stops interpretáveis. A direção é
 * irrelevante para o pior caso: amostramos o intervalo inteiro de stops. */
function parseLinearGradient(cssText) {
  if (typeof cssText !== 'string') return null;
  const match = cssText.trim().match(/^linear-gradient\(([\s\S]*)\)$/i);
  if (!match) return null;
  const parts = splitTopLevel(match[1]);
  if (parts.length < 2) return null;
  const first = parts[0].toLowerCase();
  const isDirection = first.startsWith('to ') || /^-?[\d.]+(deg|rad|grad|turn)$/.test(first.replace(/\s+/g, ''));
  const stopParts = isDirection ? parts.slice(1) : parts;
  if (stopParts.length < 2) return null;

  const stops = [];
  for (const part of stopParts) {
    const split = splitStop(part);
    if (!split) return null;
    const color = parseColor(split.colorText);
    if (!color) return null;
    let pos = null;
    if (split.rest) {
      const posMatch = split.rest.match(/^(-?[\d.]+)%$/);
      if (!posMatch) return null;
      pos = parseFloat(posMatch[1]) / 100;
    }
    stops.push({ pos, color });
  }
  /* Posições ausentes: primeira 0, última 1, intermediárias distribuídas. */
  if (stops[0].pos === null) stops[0].pos = 0;
  if (stops[stops.length - 1].pos === null) stops[stops.length - 1].pos = 1;
  for (let i = 1; i < stops.length - 1; i += 1) {
    if (stops[i].pos !== null) continue;
    let next = i + 1;
    while (stops[next].pos === null) next += 1;
    const from = stops[i - 1].pos;
    const to = stops[next].pos;
    const span = next - (i - 1);
    for (let j = i; j < next; j += 1) stops[j].pos = from + ((to - from) * (j - (i - 1))) / span;
    i = next - 1;
  }
  return stops
    .map((s) => ({ ...s, pos: Math.min(1, Math.max(0, s.pos)) }))
    .sort((a, b) => a.pos - b.pos);
}

function sampleAt(stops, t) {
  if (t <= stops[0].pos) return stops[0].color;
  const last = stops[stops.length - 1];
  if (t >= last.pos) return last.color;
  for (let i = 1; i < stops.length; i += 1) {
    if (t > stops[i].pos) continue;
    const a = stops[i - 1];
    const b = stops[i];
    const span = b.pos - a.pos;
    const f = span === 0 ? 0 : (t - a.pos) / span;
    return [0, 1, 2].map((c) => Math.round(a.color[c] + (b.color[c] - a.color[c]) * f)).concat(1);
  }
  return last.color;
}

/* Pior caso de contraste do texto ao longo do gradiente inteiro.
 * Amostra os stops exatos mais uma grade uniforme de `samples` pontos. */
function worstCaseContrast(fg, stops, samples = 21) {
  if (!fg || !Array.isArray(stops) || stops.length < 2) return null;
  const points = new Set(stops.map((s) => s.pos));
  const steps = Math.max(2, samples);
  for (let i = 0; i < steps; i += 1) points.add(i / (steps - 1));
  let worst = null;
  for (const pos of points) {
    const bg = sampleAt(stops, pos);
    const ratio = contrastRatio(fg, bg);
    if (!worst || ratio < worst.ratio) worst = { ratio, at: pos, bg };
  }
  return worst;
}

function isLargeText(entry) {
  const size = Number(entry.fontSizePx);
  const weight = Number(entry.fontWeight) || 400;
  if (!Number.isFinite(size)) return false;
  return size >= 24 || (size >= 18.66 && weight >= 700);
}

/* Executado via page.evaluate(collectGradientTextCandidates, options).
 * Deve permanecer autocontido: sem referências ao escopo do Node.
 * Coleta apenas texto cujo fundo efetivo é um linear-gradient — o fundo
 * sólido continua coberto pelo axe-core. */
function collectGradientTextCandidates(options = {}) {
  const maxPerKind = options.maxPerKind || 200;
  const out = [];
  const seen = new Set();
  const visible = (el) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return rect.width > 1 && rect.height > 1 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  };
  const selectorOf = (el) => {
    if (el.id) return '#' + el.id;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return el.tagName.toLowerCase() + (cls ? '.' + cls : '');
  };
  const opaque = (color) => {
    if (!color || color === 'transparent' || color === 'rgba(0, 0, 0, 0)') return false;
    const match = color.match(/rgba?\(([^)]+)\)/);
    if (!match) return true;
    const parts = match[1].split(',');
    return parts.length < 4 || parseFloat(parts[3]) > 0.99;
  };
  const gradientOf = (el) => {
    let node = el;
    while (node && node !== document.documentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage && style.backgroundImage.includes('linear-gradient(')) return style.backgroundImage;
      if (opaque(style.backgroundColor)) return null;
      node = node.parentElement;
    }
    return null;
  };
  const hasOwnText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);

  for (const el of [...document.querySelectorAll('*')].filter(visible)) {
    if (!hasOwnText(el)) continue;
    const gradient = gradientOf(el);
    if (!gradient) continue;
    const style = getComputedStyle(el);
    const key = [selectorOf(el), style.color, gradient].join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      selector: selectorOf(el),
      fg: style.color,
      backgroundImage: gradient,
      fontSizePx: parseFloat(style.fontSize) || null,
      fontWeight: parseInt(style.fontWeight, 10) || 400,
    });
    if (out.length >= maxPerKind) break;
  }
  return out;
}

function evaluateGradientEntries(entries, options = {}) {
  if (!Array.isArray(entries)) throw new TypeError('evaluateGradientEntries: entradas deve ser array');
  const samples = options.samples || 21;
  return entries.map((entry) => {
    const fg = parseColor(entry.fg);
    if (!fg) return { ...entry, ratio: null, status: 'INCONCLUSIVO', reason: 'cor de texto não interpretável' };
    const stops = parseLinearGradient(entry.backgroundImage);
    if (!stops) return { ...entry, ratio: null, status: 'INCONCLUSIVO', reason: 'fundo não é linear-gradient interpretável' };
    if (stops.some((s) => s.color[3] < 1)) return { ...entry, ratio: null, status: 'INCONCLUSIVO', reason: 'stop translúcido no gradiente' };
    const worst = worstCaseContrast(fg, stops, samples);
    const large = isLargeText(entry);
    const min = large ? MIN_RATIO_LARGE : MIN_RATIO_TEXT;
    const ratio = Number(worst.ratio.toFixed(2));
    return {
      ...entry,
      ratio,
      worstAt: worst.at,
      largeText: large,
      minRatio: min,
      status: ratio >= min ? 'CONFORME' : 'ACHADO',
    };
  });
}

function summarizeGradient(results) {
  if (!Array.isArray(results)) throw new TypeError('summarizeGradient: resultados deve ser array');
  const count = (status) => results.filter((r) => r.status === status).length;
  return {
    total: results.length,
    conforme: count('CONFORME'),
    achado: count('ACHADO'),
    inconclusivo: count('INCONCLUSIVO'),
    minRatio: results.filter((r) => r.ratio !== null).reduce((min, r) => Math.min(min, r.ratio), Infinity),
    findings: results.filter((r) => r.status === 'ACHADO')
      .sort((a, b) => a.ratio - b.ratio)
      .slice(0, 30)
      .map((r) => ({ selector: r.selector, ratio: r.ratio, fg: r.fg, backgroundImage: r.backgroundImage, worstAt: r.worstAt })),
  };
}

module.exports = {
  MIN_RATIO_TEXT,
  MIN_RATIO_LARGE,
  parseLinearGradient,
  sampleAt,
  worstCaseContrast,
  isLargeText,
  collectGradientTextCandidates,
  evaluateGradientEntries,
  summarizeGradient,
};
