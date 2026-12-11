'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULT_TAGS, ENGINE_VERSION, countByRule, toAccessibility, createAxeAdapter } = require('../adapters/axe-adapter.cjs');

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

function fakeEngine({ gotoError = null, axeResult = { violations: [], incomplete: [], inapplicable: [], passes: [] } } = {}) {
  const calls = { launch: 0, browserClose: 0, contextClose: 0 };
  const engine = {
    async launch() {
      calls.launch += 1;
      return {
        async newContext() {
          return {
            async newPage() {
              return {
                setDefaultTimeout() {},
                async goto() { if (gotoError) throw gotoError; },
                async addScriptTag() {},
                async evaluate() { return axeResult; },
              };
            },
            async close() { calls.contextClose += 1; },
          };
        },
        async close() { calls.browserClose += 1; },
      };
    },
  };
  return { engine, calls };
}

test('B7 adapter always closes browser and context, including on failure', async () => {
  const ok = fakeEngine({ axeResult: { violations: [{ id: 'x', impact: 'serious', nodes: [{}] }], incomplete: [], inapplicable: [], passes: [] } });
  const request = { target: { url: 'https://example.test/' }, viewport: { width: 800, height: 600 } };
  const collected = await createAxeAdapter({ browserType: ok.engine }).collect(request);
  assert.equal(collected.accessibility.state, 'violations');
  assert.deepEqual(collected.provenance, { source: 'axe-core' });
  assert.equal(ok.calls.browserClose, 1);
  assert.equal(ok.calls.contextClose, 1);

  const failing = fakeEngine({ gotoError: new Error('navigation failed') });
  await assert.rejects(createAxeAdapter({ browserType: failing.engine }).collect(request), /navigation failed/);
  assert.equal(failing.calls.browserClose, 1, 'browser deve fechar mesmo com falha');
  assert.equal(failing.calls.contextClose, 1, 'contexto deve fechar mesmo com falha');

  const preLaunch = fakeEngine();
  await assert.rejects(createAxeAdapter({ browserType: preLaunch.engine }).collect({ target: { url: 'ftp://x' } }), /http\(s\)/);
  assert.equal(preLaunch.calls.launch, 0, 'URL inválida falha antes de lançar o navegador');
});
