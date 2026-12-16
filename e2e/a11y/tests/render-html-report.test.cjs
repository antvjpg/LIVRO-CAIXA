'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { diagnosticFindings } = require('../adapters/axe-adapter.cjs');
const { renderA11yHtmlReport, escapeHtml } = require('../core/render-html-report.cjs');

test('A11Y diagnostic findings include passed rules without node content', () => {
  const findings = diagnosticFindings({
    violations: [],
    incomplete: [],
    passes: [{ id: 'document-title', nodes: [{ target: ['html'] , html: '<body>PRIVATE</body>' }] }],
  });
  assert.equal(findings[0].result, 'pass');
  assert.equal(findings[0].id, 'document-title');
  assert.deepEqual(findings[0].nodes[0].target, ['html']);
  assert.equal(JSON.stringify(findings).includes('PRIVATE'), false);
});

test('HTML A11Y report separates violations, passed rules and incomplete checks', () => {
  const html = renderA11yHtmlReport({
    summaries: {
      'inicio@320': { counts: { violations: 1, passes: 2, incomplete: 1 } },
    },
    diagnostics: {
      'inicio@320': [
        { id: 'color-contrast', result: 'violation', impact: 'serious', nodes: [{ target: ['#main .label'], checks: [{ data: { fgColor: '#777777', bgColor: '#ffffff', contrastRatio: 4.48, expectedContrastRatio: 4.5 } }] }] },
        { id: 'document-title', result: 'pass', nodes: [{ target: ['html'] }] },
        { id: 'label', result: 'incomplete', nodes: [{ target: ['#email'] }] },
      ],
    },
  });
  assert.match(html, /Regras aprovadas/);
  assert.match(html, /Violações/);
  assert.match(html, /Verificações inconclusivas/);
  assert.match(html, /1<\/strong>regras únicas com violações/);
  assert.match(html, /1<\/strong>regras únicas aprovadas/);
  assert.match(html, /1<\/strong>regras únicas inconclusivas/);
  assert.match(html, /ocorrências de violações/);
  assert.match(html, /ocorrências inconclusivas/);
  assert.match(html, /#main \.label/);
  assert.match(html, /não certifica conformidade integral com WCAG/);
});

test('HTML report escapes untrusted selector and rule text', () => {
  const html = renderA11yHtmlReport({
    summaries: { scan: { counts: {} } },
    diagnostics: { scan: [{ id: '<script>alert(1)</script>', result: 'violation', nodes: [{ target: ['<img src=x onerror=alert(1)>'] }] }] },
  });
  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.equal(html.includes('<img src=x onerror=alert(1)>'), false);
  assert.equal(escapeHtml('<tag>'), '&lt;tag&gt;');
});
