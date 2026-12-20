'use strict';

/* B7 (11/12/2026) — adaptador real de acessibilidade com axe-core.
 *
 * Fronteira B3/B7: o Caller/fixture é dono de Browser, BrowserContext, Page,
 * sessão e ciclo de vida. O adaptador recebe uma Page emprestada e apenas
 * executa a coleta: injeta o axe-core e avalia o documento. Não lança nem
 * fecha navegador, contexto ou página.
 *
 * Não converte ausência de violações em PASS: sem violações o estado continua
 * `unknown`, porque axe cobre apenas as regras executadas no escopo declarado.
 * A saída é minimizada: nenhum HTML, texto de nó ou seletor sai do adaptador. */

const axePath = require.resolve('axe-core/axe.min.js');
const ENGINE_VERSION = require('axe-core/package.json').version;

/* Alvo do projeto: WCAG 2.2 nível AA (inclui A e AA de 2.0/2.1/2.2). */
const DEFAULT_TAGS = Object.freeze(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);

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

function assertBorrowedPage(page) {
  if (!page || typeof page.addScriptTag !== 'function' || typeof page.evaluate !== 'function') {
    throw new Error('axe adapter requires a Caller-owned Page (addScriptTag/evaluate)');
  }
}

/* Escopo declarado no request é o escopo executado: inclui accessibilityScope
   include/exclude e target.scope.scopeSelector, sem alargar para o documento. */
function axeContext(accessibilityScope = {}, target = {}) {
  const include = [];
  const exclude = [];
  if (accessibilityScope && Array.isArray(accessibilityScope.include)) include.push(...accessibilityScope.include);
  if (accessibilityScope && Array.isArray(accessibilityScope.exclude)) exclude.push(...accessibilityScope.exclude);
  if (target && target.scope && typeof target.scope.scopeSelector === 'string' && target.scope.scopeSelector.trim() !== '') {
    include.push(target.scope.scopeSelector);
  }
  return Object.freeze({ include: Object.freeze(include), exclude: Object.freeze(exclude) });
}

function diagnosticFindings(raw) {
  const rules = [
    ...(Array.isArray(raw && raw.violations) ? raw.violations.slice(0, 50).map((rule) => ({ ...rule, result: 'violation' })) : []),
    ...(Array.isArray(raw && raw.incomplete) ? raw.incomplete.slice(0, 50).map((rule) => ({ ...rule, result: 'incomplete' })) : []),
    ...(Array.isArray(raw && raw.passes) ? raw.passes.slice(0, 50).map((rule) => ({ ...rule, result: 'pass' })) : []),
  ];
  return rules.filter((rule) => rule && typeof rule.id === 'string').map((rule) => ({
    id: rule.id,
    result: rule.result,
    impact: typeof rule.impact === 'string' ? rule.impact : null,
    help: typeof rule.help === 'string' ? rule.help.slice(0, 240) : null,
    helpUrl: typeof rule.helpUrl === 'string' ? rule.helpUrl.slice(0, 500) : null,
    tags: Array.isArray(rule.tags) ? rule.tags.filter((tag) => typeof tag === 'string').slice(0, 20) : [],
    nodes: (Array.isArray(rule.nodes) ? rule.nodes : []).slice(0, 100).map((node) => ({
      target: (Array.isArray(node && node.target) ? node.target : []).filter((v) => typeof v === 'string').map((v) => v.slice(0, 256)),
      checks: [...(node && Array.isArray(node.any) ? node.any : []), ...(node && Array.isArray(node.all) ? node.all : []), ...(node && Array.isArray(node.none) ? node.none : [])].slice(0, 30).map((check) => ({
        id: typeof check.id === 'string' ? check.id : null,
        data: check.data && typeof check.data === 'object' && rule.id === 'color-contrast'
          ? { fgColor: check.data.fgColor ?? null, bgColor: check.data.bgColor ?? null, contrastRatio: check.data.contrastRatio ?? null, expectedContrastRatio: check.data.expectedContrastRatio ?? null, fontSize: check.data.fontSize ?? null, fontWeight: check.data.fontWeight ?? null }
          : null,
      })),
    })),
  }));
}

function contrastDiagnostic(raw) {
  const rules = [...(Array.isArray(raw && raw.incomplete) ? raw.incomplete : []),
    ...(Array.isArray(raw && raw.violations) ? raw.violations : [])].filter((rule) => rule && rule.id === 'color-contrast');
  return rules.map((rule) => ({
    id: 'color-contrast',
    impact: typeof rule.impact === 'string' ? rule.impact : null,
    nodes: (Array.isArray(rule.nodes) ? rule.nodes : []).map((node) => ({
      target: (Array.isArray(node && node.target) ? node.target : []).filter((v) => typeof v === 'string').map((v) => v.slice(0, 256)),
      checks: [...(node && Array.isArray(node.any) ? node.any : []), ...(node && Array.isArray(node.all) ? node.all : []), ...(node && Array.isArray(node.none) ? node.none : [])].map((check) => ({
        id: typeof check.id === 'string' ? check.id : null,
        data: check.data && typeof check.data === 'object' ? { fgColor: check.data.fgColor ?? null, bgColor: check.data.bgColor ?? null, contrastRatio: check.data.contrastRatio ?? null, expectedContrastRatio: check.data.expectedContrastRatio ?? null } : null,
      })),
    })),
  }));
}

function createAxeAdapter({ page, tags = DEFAULT_TAGS, onDiagnostic = null } = {}) {
  assertBorrowedPage(page);
  return {
    id: 'collectAccessibility',
    async collect(request) {
      const url = request && request.target ? request.target.url : undefined;
      if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
        throw new Error('axe adapter requires an http(s) target.url');
      }
      const scopeTags = request && request.accessibilityScope && Array.isArray(request.accessibilityScope.tags)
        && request.accessibilityScope.tags.length
        ? request.accessibilityScope.tags.map(String)
        : [...tags];
      if (scopeTags.length === 0) throw new Error('axe adapter requires at least one tag');

      await page.addScriptTag({ path: axePath });
      const contexto = axeContext(request.accessibilityScope, request.target);
      const raw = await page.evaluate(
        async ({ runOnly, ctx }) => {
          const alvo = ctx.include.length && ctx.exclude.length
            ? { include: ctx.include, exclude: ctx.exclude }
            : ctx.include.length ? { include: ctx.include }
              : ctx.exclude.length ? { exclude: ctx.exclude }
                : document;
          return window.axe.run(alvo, { runOnly: { type: 'tag', values: runOnly } });
        },
        { runOnly: scopeTags, ctx: contexto }
      );
      if (typeof onDiagnostic === 'function') {
        try { const findings = diagnosticFindings(raw); if (findings.length) onDiagnostic(findings); }
        catch { /* diagnóstico auxiliar nunca interrompe a coleta A11Y */ }
      }
      return { accessibility: toAccessibility(raw, scopeTags), provenance: { source: 'axe-core' } };
    },
  };
}

module.exports = { DEFAULT_TAGS, ENGINE_VERSION, countByRule, toAccessibility, diagnosticFindings, contrastDiagnostic, axeContext, createAxeAdapter };
