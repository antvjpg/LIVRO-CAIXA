'use strict';

/* Presets e normalização de ambiente para consumidores do Sim.
 * O Sim não abre navegador nem aplica o ambiente; apenas descreve o contexto. */

const VIEWPORTS = Object.freeze({
  'mobile-320': { name: 'mobile-320', width: 320, height: 568, mobile: true, hasTouch: true, dpr: 2, orientation: 'portrait-primary' },
  'mobile-390': { name: 'mobile-390', width: 390, height: 844, mobile: true, hasTouch: true, dpr: 3, orientation: 'portrait-primary' },
  'tablet-768': { name: 'tablet-768', width: 768, height: 1024, mobile: true, hasTouch: true, dpr: 2, orientation: 'portrait-primary' },
  'desktop-1280': { name: 'desktop-1280', width: 1280, height: 649, mobile: false, hasTouch: false, dpr: 1, orientation: 'landscape-primary' },
  'mobile-landscape-844': { name: 'mobile-landscape-844', width: 844, height: 390, mobile: true, hasTouch: true, dpr: 3, orientation: 'landscape-primary' },
});

function normalizeViewport(value) {
  const vp = typeof value === 'string' ? VIEWPORTS[value] : value;
  if (!vp || !Number.isInteger(vp.width) || !Number.isInteger(vp.height) || vp.width <= 0 || vp.height <= 0) {
    throw new TypeError('environment: viewport inválido');
  }
  return {
    name: vp.name || `${vp.width}x${vp.height}`,
    width: vp.width,
    height: vp.height,
    mobile: vp.mobile === true,
    hasTouch: vp.hasTouch === true,
    dpr: Number.isFinite(vp.dpr) && vp.dpr > 0 ? vp.dpr : 1,
    orientation: vp.orientation === 'landscape-primary' || vp.orientation === 'landscape' ? 'landscape-primary' : 'portrait-primary',
  };
}

function normalizeEnvironment(input = {}) {
  const viewport = normalizeViewport(input.viewport || VIEWPORTS['desktop-1280']);
  const reducedMotion = input.reducedMotion === 'reduce' ? 'reduce' : 'no-preference';
  const mode = input.theme && input.theme.mode === 'dark' ? 'dark' : 'light';
  const palette = String((input.theme && input.theme.palette) || '1');
  if (!/^[1-5]$/.test(palette)) throw new TypeError('environment: palette deve ser 1..5');
  return { viewport, reducedMotion, theme: { mode, palette } };
}

function mediaFeatures(environment) {
  const env = normalizeEnvironment(environment);
  return [{ name: 'prefers-reduced-motion', value: env.reducedMotion }];
}

module.exports = { VIEWPORTS, normalizeViewport, normalizeEnvironment, mediaFeatures };
