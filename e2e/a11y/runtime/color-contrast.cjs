'use strict';

/* Conversão e contraste de cores para WCAG.
 * Aceita os formatos que o Chromium devolve em getComputedStyle:
 * hex, rgb()/rgba(), color(srgb ...), oklab() e oklch(). */

const NAMED = { transparent: [0, 0, 0, 0], black: [0, 0, 0, 1], white: [255, 255, 255, 1] };

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function hexToRgba(hex) {
  const value = hex.slice(1);
  const expand = (h) => (h.length === 1 ? h + h : h);
  if (![3, 4, 6, 8].includes(value.length)) return null;
  const parts = value.length <= 4
    ? value.split('').map(expand)
    : value.match(/.{2}/g);
  const [r, g, b, a] = parts.map((p) => parseInt(p, 16));
  return [r, g, b, a === undefined ? 1 : a / 255];
}

function numbers(text) {
  return (text.match(/[-+]?[\d.]+%?/g) || []).map((token) => {
    if (token.endsWith('%')) return { value: parseFloat(token), percent: true };
    return { value: parseFloat(token), percent: false };
  });
}

function channel(token, scale = 255) {
  if (token.percent) return clamp((token.value / 100) * scale, 0, scale);
  return clamp(token.value, 0, scale);
}

function alphaOf(tokens, from) {
  const token = tokens[from];
  if (!token) return 1;
  const value = token.percent ? token.value / 100 : token.value;
  return clamp(value, 0, 1);
}

function gammaToLinear(value) {
  const v = value / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToGamma(value) {
  const v = clamp(value, 0, 1);
  return (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255;
}

function oklabToRgba(L, a, b, alpha) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  return [linearToGamma(r), linearToGamma(g), linearToGamma(bl), alpha].map((v, i) => (i < 3 ? Math.round(v) : v));
}

function parseColor(input) {
  if (typeof input !== 'string') return null;
  const text = input.trim().toLowerCase();
  if (!text) return null;
  if (NAMED[text]) return NAMED[text];
  if (text.startsWith('#')) return hexToRgba(text);

  const fn = text.match(/^(rgba?|color|oklab|oklch)\((.*)\)$/);
  if (!fn) return null;
  const name = fn[1];
  const body = fn[2].replace(/\//g, ' / ');
  if (name === 'rgb' || name === 'rgba') {
    const [main, alpha] = body.split('/');
    const tokens = numbers(main);
    if (tokens.length < 3) return null;
    const a = alpha ? alphaOf(numbers(alpha), 0) : (tokens[3] ? alphaOf(tokens, 3) : 1);
    return [channel(tokens[0]), channel(tokens[1]), channel(tokens[2]), a].map((v, i) => (i < 3 ? Math.round(v) : v));
  }
  if (name === 'color') {
    const [space, rest] = [body.slice(0, body.indexOf(' ')), body.slice(body.indexOf(' ') + 1)];
    if (space.trim() !== 'srgb') return null;
    const [main, alpha] = rest.split('/');
    const tokens = numbers(main);
    if (tokens.length < 3) return null;
    const a = alpha ? alphaOf(numbers(alpha), 0) : 1;
    /* Em color(srgb …) os componentes são frações 0–1 (ou porcentagens). */
    const srgb = (token) => Math.round(clamp(token.percent ? token.value / 100 : token.value, 0, 1) * 255);
    return [srgb(tokens[0]), srgb(tokens[1]), srgb(tokens[2]), a];
  }
  const [main, alpha] = body.split('/');
  const tokens = numbers(main);
  if (tokens.length < 3) return null;
  const a = alpha ? alphaOf(numbers(alpha), 0) : (tokens[3] ? alphaOf(tokens, 3) : 1);
  if (name === 'oklab') return oklabToRgba(tokens[0].value, tokens[1].value, tokens[2].value, a);
  const [L, C, H] = tokens.map((t) => t.value);
  const rad = (H * Math.PI) / 180;
  return oklabToRgba(L, C * Math.cos(rad), C * Math.sin(rad), a);
}

function composite(fg, bg) {
  const a = fg[3];
  return [0, 1, 2].map((i) => Math.round(fg[i] * a + bg[i] * (1 - a)));
}

function luminance(rgb) {
  const [r, g, b] = rgb.slice(0, 3).map(gammaToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const foreground = fg[3] < 1 ? composite(fg, bg) : fg;
  const l1 = luminance(foreground);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

module.exports = { parseColor, composite, luminance, contrastRatio };
