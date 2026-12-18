'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DEFAULT_TAGS, ENGINE_VERSION, countByRule, toAccessibility, diagnosticFindings, contrastDiagnostic, axeContext, createAxeAdapter } = require('../adapters/axe-adapter.cjs');

function raw({ violations = [], incomplete = [], inapplicable = [], passes = [] } = {}) {
  return { violations, incomplete, inapplicable, passes };
}

test('B7 axe results are preserved as findings and never converted to PASS', () => {
  const result = toAccessibility(raw({
    violations: [{ id: 'color-contrast', impact: 'serious', nodes: [{ html: '<p>SENHA=canary</p>' }, { html: '<a>x</a>' }] }],
    incomplete: [{ id: 'label', impact: 'moderate', nodes: [{}] }],
    inapplicable: [{ id: 'video-caption' }],
    passes: [{ id: 'document-title' }],
  }), DEFAULT_TAGS);
  assert.equal(result.state, 'violations');
  assert.notEqual(result.state, 'PASS');
  assert.deepEqual(result.violations, [{ id: 'color-contrast', impact: 'serious', count: 2 }]);
  assert.deepEqual(result.incomplete, [{ id: 'label', impact: 'moderate', count: 1 }]);
  assert.deepEqual(result.counts, { violations: 1, incomplete: 1, inapplicable: 1, passes: 1 });
  assert.equal(JSON.stringify(result).includes('canary'), false, 'nós (html/texto) não podem sair do adaptador');
  assert.equal(JSON.stringify(result).includes('<p>'), false);
});

test('B7 contrast diagnostics expose selectors and numeric evidence, never node HTML or text', () => {
  const findings = contrastDiagnostic(raw({ incomplete: [{ id: 'color-contrast', impact: 'serious', nodes: [{ target: ['#main .muted-label'], html: '<span>PRIVATE TEXT</span>', any: [{ id: 'color-contrast', data: { fgColor: '#777777', bgColor: '#ffffff', contrastRatio: 4.48, expectedContrastRatio: 4.5 } }] }] }] }));
  assert.deepEqual(findings[0].nodes[0].target, ['#main .muted-label']);
  assert.deepEqual(findings[0].nodes[0].checks[0].data, { fgColor: '#777777', bgColor: '#ffffff', contrastRatio: 4.48, expectedContrastRatio: 4.5 });
  assert.equal(JSON.stringify(findings).includes('PRIVATE TEXT'), false);
});

test('B7 detailed diagnostics retain rule, selector and contrast evidence without node content', () => {
  const findings = diagnosticFindings(raw({
    violations: [{
      id: 'color-contrast',
      impact: 'serious',
      help: 'Elements must have sufficient color contrast',
      helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/color-contrast',
      tags: ['wcag2aa', 'wcag21aa'],
      nodes: [{
        target: ['#invest .muted-label'],
        html: '<span>PRIVATE ACCOUNT CONTENT</span>',
        any: [{ id: 'color-contrast', data: { fgColor: '#777777', bgColor: '#ffffff', contrastRatio: 4.48, expectedContrastRatio: 4.5, fontSize: '12px', fontWeight: '400' } }],
      }],
    }],
  }));
  assert.equal(findings[0].result, 'violation');
  assert.equal(findings[0].id, 'color-contrast');
  assert.deepEqual(findings[0].nodes[0].target, ['#invest .muted-label']);
  assert.deepEqual(findings[0].nodes[0].checks[0].data, {
    fgColor: '#777777', bgColor: '#ffffff', contrastRatio: 4.48,
    expectedContrastRatio: 4.5, fontSize: '12px', fontWeight: '400',
  });
  assert.equal(JSON.stringify(findings).includes('PRIVATE ACCOUNT CONTENT'), false);
});

test('B7 absence of violations remains unknown, not approval', () => {
  const result = toAccessibility(raw({ passes: [{ id: 'document-title' }] }), DEFAULT_TAGS);
  assert.equal(result.state, 'unknown');
  assert.deepEqual(result.violations, []);
  assert.equal(result.engine, 'axe-core');
  assert.equal(result.engineVersion, ENGINE_VERSION);
});

test('B7 malformed axe payload degrades to empty findings without inventing data', () => {
  for (const value of [null, undefined, {}, { violations: 'x', incomplete: 42 }]) {
    const result = toAccessibility(value, DEFAULT_TAGS);
    assert.equal(result.state, 'unknown');
    assert.deepEqual(result.violations, []);
    assert.deepEqual(result.incomplete, []);
    assert.deepEqual(countByRule(value && value.violations), []);
  }
});

test('B7 adapter requires a borrowed Page and never launches a browser', async () => {
  assert.throws(() => createAxeAdapter({}), /Caller-owned Page/);
  const chamadas = [];
  const page = {
    async addScriptTag() { chamadas.push('addScriptTag'); },
    async evaluate() { chamadas.push('evaluate'); return { violations: [], incomplete: [{ id: 'color-contrast', nodes: [{ target: ['#x'], any: [] }] }], inapplicable: [], passes: [] }; },
  };
  let diagnostico = null;
  const adapter = createAxeAdapter({ page, onDiagnostic: (items) => { diagnostico = items; } });
  const coletado = await adapter.collect({ target: { url: 'https://example.test/' } });
  assert.deepEqual(chamadas, ['addScriptTag', 'evaluate']);
  assert.equal(coletado.accessibility.state, 'unknown');
  assert.equal(diagnostico[0].nodes[0].target[0], '#x');
  assert.deepEqual(coletado.provenance, { source: 'axe-core' });
  await assert.rejects(adapter.collect({ target: { url: 'ftp://x' } }), /http\(s\)/);
  const semTags = createAxeAdapter({ page, tags: [] });
  await assert.rejects(semTags.collect({ target: { url: 'https://example.test/' }, accessibilityScope: { tags: [] } }), /at least one tag/);
});

test('B7 declared accessibility scope is the executed scope', () => {
  assert.deepEqual(axeContext({}, {}), { include: [], exclude: [] });
  assert.deepEqual(
    axeContext({ include: ['#main'], exclude: ['.ads'] }, { scope: { scopeSelector: '#inicio' } }),
    { include: ['#main', '#inicio'], exclude: ['.ads'] }
  );
  assert.deepEqual(axeContext({ include: 'not-an-array' }, {}), { include: [], exclude: [] });
});


function luminance(hex) {
  const channels = hex.slice(1).match(/[0-9a-f]{2}/gi).map((part) => parseInt(part, 16) / 255);
  const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function themeHeaderGradients(source) {
  const rules = [];
  const pattern = /(^|\n)\s*((?::root)|(?:body\.dark-mode(?:\[data-dark-theme="\d+"\])?)|(?:body:not\(\.dark-mode\)\[data-light-theme="\d+"\]))\s*\{([^}]*)\}/g;
  for (const match of source.matchAll(pattern)) {
    const selector = match[2];
    const declarations = Object.fromEntries([...match[3].matchAll(/--([\w-]+)\s*:\s*(#[0-9a-f]{3,8})\s*;/gi)].map((entry) => [entry[1], entry[2]]));
    if (!declarations['header-from'] || !declarations['header-to']) continue;
    rules.push({ selector, declarations });
  }
  const darkBase = rules.find((rule) => rule.selector === 'body.dark-mode');
  return rules.map(({ selector, declarations }) => ({
    selector,
    from: declarations['header-from'],
    to: declarations['header-to'],
    foreground: declarations['header-foreground'] || (selector.includes('dark-mode') && darkBase?.declarations['header-foreground']) || null,
  })).filter((theme) => theme.foreground);
}

test('B7 header gradient foreground meets WCAG text contrast across declared themes', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../../../style/themes.css'), 'utf8');
  const themes = themeHeaderGradients(source);
  assert.ok(themes.length >= 8, 'the test must cover the default and all declared theme gradients');
  for (const theme of themes) {
    const foreground = theme.foreground;
    const from = theme.from.slice(1).match(/../g).map((part) => parseInt(part, 16));
    const to = theme.to.slice(1).match(/../g).map((part) => parseInt(part, 16));
    let minimum = Infinity;
    for (let step = 0; step <= 1000; step += 1) {
      const background = '#' + from.map((channel, index) =>
        Math.round(channel + (to[index] - channel) * step / 1000).toString(16).padStart(2, '0')
      ).join('');
      minimum = Math.min(minimum, contrastRatio(foreground, background));
    }
    assert.ok(minimum >= 4.5, theme.selector + ' minimum contrast was ' + minimum.toFixed(2) + ':1');
  }
});
