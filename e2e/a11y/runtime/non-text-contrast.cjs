'use strict';

/* Contraste de componentes não textuais (WCAG 1.4.11, mínimo 3:1).
 * O coletor roda no navegador e devolve apenas cores computadas e seletores;
 * a matemática de cor fica no Node (color-contrast.cjs), onde é testável. */

const { parseColor, contrastRatio } = require('./color-contrast.cjs');

const MIN_RATIO = 3;

/* Executado via page.evaluate(collectRawCandidates, options).
 * Deve permanecer autocontido: sem referências ao escopo do Node. */
function collectRawCandidates(options = {}) {
  const maxPerKind = options.maxPerKind || 40;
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
  const effectiveBg = (el) => {
    let node = el;
    while (node && node !== document.documentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage && style.backgroundImage !== 'none') return { bg: null, image: style.backgroundImage };
      if (opaque(style.backgroundColor)) return { bg: style.backgroundColor, image: 'none' };
      node = node.parentElement;
    }
    return { bg: getComputedStyle(document.body).backgroundColor || 'rgb(255, 255, 255)', image: 'none' };
  };
  const push = (kind, el, fg, bgInfo, extra = {}) => {
    const selector = selectorOf(el);
    const key = [kind, selector, fg, bgInfo.bg, extra.against || ''].join('|');
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ kind, selector, fg, bg: bgInfo.bg, backgroundImage: bgInfo.image || 'none', ...extra });
  };

  for (const el of [...document.querySelectorAll('i.fi, i[class*="fi-"], .nav-icon i')].filter(visible).slice(0, maxPerKind)) {
    const style = getComputedStyle(el);
    const before = getComputedStyle(el, '::before');
    const fg = before.color && before.color !== 'rgba(0, 0, 0, 0)' ? before.color : style.color;
    push('icon-font', el, fg, effectiveBg(el), { glyph: before.content });
  }

  for (const el of [...document.querySelectorAll('.icon-button, .action-btn')].filter(visible).slice(0, maxPerKind)) {
    const style = getComputedStyle(el);
    const after = getComputedStyle(el, '::after');
    if (after.content === 'none' || !after.maskImage || after.maskImage === 'none') continue;
    const own = opaque(style.backgroundColor) ? { bg: style.backgroundColor, image: style.backgroundImage } : effectiveBg(el);
    push('mask-icon', el, style.color, own);
  }

  for (const el of [...document.querySelectorAll('input, select, textarea')].filter(visible).slice(0, maxPerKind)) {
    const style = getComputedStyle(el);
    if (parseFloat(style.borderTopWidth) < 1) continue;
    const inner = opaque(style.backgroundColor) ? { bg: style.backgroundColor, image: style.backgroundImage } : effectiveBg(el);
    push('input-border', el, style.borderTopColor, inner, { against: 'interno' });
    push('input-border', el, style.borderTopColor, effectiveBg(el.parentElement || el), { against: 'externo' });
  }

  for (const el of [...document.querySelectorAll('svg')].filter(visible).slice(0, maxPerKind)) {
    const style = getComputedStyle(el);
    const fg = style.stroke && style.stroke !== 'none' ? style.stroke : style.fill;
    push('svg', el, fg, effectiveBg(el));
  }

  return out;
}

function evaluateRaw(entries) {
  if (!Array.isArray(entries)) throw new TypeError('evaluateRaw: entradas deve ser array');
  return entries.map((entry) => {
    const fg = parseColor(entry.fg);
    const bg = entry.bg ? parseColor(entry.bg) : null;
    if (!fg || !bg) {
      return { ...entry, ratio: null, status: 'INCONCLUSIVO', reason: entry.backgroundImage !== 'none' ? 'fundo com imagem/gradiente' : 'cor não interpretável' };
    }
    const ratio = contrastRatio(fg, bg);
    return { ...entry, ratio: Number(ratio.toFixed(2)), status: ratio >= MIN_RATIO ? 'CONFORME' : 'ACHADO' };
  });
}

function summarizeNonText(results) {
  if (!Array.isArray(results)) throw new TypeError('summarizeNonText: resultados deve ser array');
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
      .map((r) => ({ kind: r.kind, selector: r.selector, ratio: r.ratio, fg: r.fg, bg: r.bg, against: r.against || null })),
  };
}

module.exports = { MIN_RATIO, collectRawCandidates, evaluateRaw, summarizeNonText };
