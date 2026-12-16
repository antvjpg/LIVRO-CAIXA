'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyAxTree, LIMITS } = require('../screen-reader/audit.cjs');

test('classifies unnamed interactive AX nodes as violations', () => {
  const result = classifyAxTree([
    { nodeId: '1', role: { value: 'button' }, name: { value: '' }, ignored: false },
    { nodeId: '2', role: { value: 'link' }, name: { value: 'Abrir extrato' }, ignored: false },
  ]);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].id, 'sr-accessible-name');
  assert.equal(result.passes.length, 1);
});

test('does not treat ignored AX nodes as user-facing controls', () => {
  const result = classifyAxTree([
    { nodeId: '1', role: { value: 'button' }, name: { value: '' }, ignored: true },
  ]);
  assert.equal(result.findings.length, 0);
});

test('marks missing heading level as incomplete, not a violation', () => {
  const result = classifyAxTree([
    { nodeId: '1', role: { value: 'heading' }, name: { value: 'Resumo' }, ignored: false },
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.incomplete[0].id, 'sr-heading-level');
});

test('bounds AX tree processing', () => {
  const nodes = Array.from({ length: LIMITS.nodes + 10 }, (_, i) => ({
    nodeId: String(i), role: { value: 'generic' }, name: { value: '' }, ignored: false,
  }));
  const result = classifyAxTree(nodes);
  assert.equal(result.totalNodes, LIMITS.nodes);
  assert.equal(result.truncated, true);
});
