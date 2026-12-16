'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULT_TAGS, ENGINE_VERSION, countByRule, toAccessibility, contrastDiagnostic, axeContext, createAxeAdapter } = require('../adapters/axe-adapter.cjs');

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
