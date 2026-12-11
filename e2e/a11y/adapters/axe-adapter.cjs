'use strict';

/* B7 (11/12/2026) — adaptador real de acessibilidade com axe-core + Playwright.
 *
 * Fronteiras: o adaptador é dono de Browser/BrowserContext/Page e do seu ciclo
 * de vida (fecha sempre). Não converte ausência de violações em PASS: sem
 * violações o estado continua `unknown`, porque axe cobre apenas as regras
 * executadas no escopo declarado. A saída é minimizada: nenhum HTML, texto de
 * nó ou seletor sai do adaptador. */

const axePath = require.resolve('axe-core/axe.min.js');
const ENGINE_VERSION = require('axe-core/package.json').version;

/* Playwright é carregado apenas no lançamento: no Termux ele aborta na
   importação ("Unsupported platform: android"), mas o mapeamento puro e o
   contrato continuam utilizáveis em qualquer ambiente. */
function browserEngine(browserType) {
  return browserType || require('@playwright/test').chromium;
}

const DEFAULT_TAGS = Object.freeze(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);

function countByRule(items) {
  return (Array.isArray(items) ? items : []).map((item) => Object.freeze({
    id: String(item && item.id ? item.id : 'unknown'),
    impact: item && item.impact ? String(item.impact) : null,
    count: Array.isArray(item && item.nodes) ? item.nodes.length : 0,
  }));
}

/* Mapeamento puro: preserva o achado bruto e nunca produz PASS. */
function toAccessibility(raw, tags = DEFAULT_TAGS) {
  const violations = countByRule(raw && raw.violations);
  const incomplete = countByRule(raw && raw.incomplete);
  return Object.freeze({
    engine: 'axe-core',
    engineVersion: ENGINE_VERSION,
    state: violations.length ? 'violations' : 'unknown',
    tags: Object.freeze([...tags]),
    counts: Object.freeze({
      violations: violations.length,
      incomplete: incomplete.length,
      inapplicable: Array.isArray(raw && raw.inapplicable) ? raw.inapplicable.length : 0,
      passes: Array.isArray(raw && raw.passes) ? raw.passes.length : 0,
    }),
    violations: Object.freeze(violations),
    incomplete: Object.freeze(incomplete),
  });
}

function createAxeAdapter({ browserType = null, launch = {}, tags = DEFAULT_TAGS } = {}) {
  return {
    id: 'collectAccessibility',
    async collect(request) {
      const url = request && request.target ? request.target.url : undefined;
      if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
        throw new Error('axe adapter requires an http(s) target.url');
      }
      const viewport = request && request.viewport
        ? { width: request.viewport.width, height: request.viewport.height }
        : undefined;
      const scopeTags = request && request.accessibilityScope && Array.isArray(request.accessibilityScope.tags)
        && request.accessibilityScope.tags.length
        ? request.accessibilityScope.tags.map(String)
        : [...tags];

      const browser = await browserEngine(browserType).launch({ headless: true, ...launch });
      try {
        const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
        try {
          const page = await context.newPage();
          page.setDefaultTimeout(30000);
          await page.goto(url, { waitUntil: 'load', timeout: 30000 });
          await page.addScriptTag({ path: axePath });
          const raw = await page.evaluate(
            async (runOnly) => window.axe.run(document, { runOnly: { type: 'tag', values: runOnly } }),
            scopeTags
          );
          return { accessibility: toAccessibility(raw, scopeTags), provenance: { source: 'axe-core' } };
        } finally {
          await context.close();
        }
      } finally {
        await browser.close();
      }
    },
  };
}

module.exports = { DEFAULT_TAGS, ENGINE_VERSION, countByRule, toAccessibility, createAxeAdapter };
