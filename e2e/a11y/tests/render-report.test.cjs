'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runCore } = require('../core/core.cjs');
const { createFakeAdapter } = require('../adapters/fake-adapter.cjs');
const { validRequest } = require('./support/valid-request.cjs');
const { renderA11yReport, assertReportSafe, ReportError } = require('../core/render-report.cjs');

async function run(outcome) {
  const request = validRequest({ requestId: 'report-1' });
  const result = await runCore(request, createFakeAdapter(outcome));
  return { request, result };
}

test('B7 report renders only allowlisted operational fields', async () => {
  const { request, result } = await run({ accessibility: { state: 'violations', counts: { violations: 2, incomplete: 1, inapplicable: 3, passes: 4 }, violations: [{ id: 'color-contrast', impact: 'serious', count: 2 }], incomplete: [{ id: 'label', impact: 'moderate', count: 1 }] }, provenance: { source: 'fake' } });
  const { markdown, executionStatus } = renderA11yReport({ request, result });
  assert.equal(executionStatus, 'completed');
  assert.match(markdown, /Status de execução: `completed`/);
  assert.match(markdown, /Estado da acessibilidade: `violations`/);
  assert.match(markdown, /violações 2 \| incompletos 1/);
  assert.match(markdown, /\| `color-contrast` \| serious \| 2 \|/);
  assert.match(markdown, /Correlação: `req_[0-9a-f]{20}`/);
  assert.equal(markdown.includes('report-1'), false, 'requestId original não pode aparecer');
});

test('B7 report never leaks canaries from raw fields', async () => {
  const jwt = `eyJ${'a'.repeat(20)}.${'b'.repeat(20)}.${'c'.repeat(20)}`;
  const email = 'canary@example.test';
  const { request, result } = await run({
    accessibility: { state: jwt, counts: { violations: 'x' }, violations: [{ id: jwt, impact: jwt, count: 1, nodes: [{ html: `<p>${email}</p>` }] }] },
    provenance: { source: jwt, extra: { nested: email } },
  });
  result.operationError = { name: jwt, code: jwt, message: `falhou com ${jwt} e ${email}` };
  const { markdown } = renderA11yReport({ request, result });
  assert.equal(markdown.includes(jwt), false, 'JWT não pode sobreviver ao relatório');
  assert.equal(markdown.includes(email), false, 'e-mail não pode sobreviver ao relatório');
  assert.equal(markdown.includes('<p>'), false, 'HTML de nó não pode ser renderizado');
});

test('B7 report is refused when the final text exceeds the approved ceiling', () => {
  assert.throws(() => assertReportSafe('arquivo em /home/alice/privado.csv'), (error) => error instanceof ReportError && error.code === 'report_classification_exceeded');
  assert.throws(() => assertReportSafe('https://user:senha@example.test/x'), (error) => error.code === 'report_classification_exceeded');
  assert.equal(typeof assertReportSafe('texto operacional simples'), 'string');
});

test('B7 report keeps operational error separate and explicit', async () => {
  const { request, result } = await run({ operationError: { name: 'collectFailed', code: 'collect_failed', message: 'falha controlada' } });
  const { markdown } = renderA11yReport({ request, result });
  assert.match(markdown, /Status de execução: `failed`/);
  assert.match(markdown, /Nome: `collectFailed` \| Código: `collect_failed`/);
  assert.match(markdown, /falha controlada/);
});
