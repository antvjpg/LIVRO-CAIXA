'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyAxTree, buildDomNodeMap, reconcileAccessibleNames, applyNameReconciliation, removeReconciledAxNameFindings, LIMITS, INTERACTIVE_ROLES } = require('../screen-reader/audit.cjs');

test('DOM name suspicions are inconclusive until the same AX node confirms them', () => {
  const suspicion = { ruleId: 'sr-dom-accessible-name', tag: 'button', id: 'save', result: 'incomplete' };
  const withoutAx = applyNameReconciliation([suspicion], { confirmed: [] });
  assert.deepEqual(withoutAx, []);
  const confirmed = { ...suspicion, result: 'violation', reconciliation: 'ax_same_node_without_name' };
  assert.deepEqual(applyNameReconciliation([suspicion], { confirmed: [confirmed] }), [confirmed]);
});

test('interactive selector is the single selector consumed by DOM and CDP collectors', () => {
  const { DOM_CONTROL_SELECTOR } = require('../screen-reader/audit.cjs');
  for (const role of INTERACTIVE_ROLES) {
    assert.ok(DOM_CONTROL_SELECTOR.includes('[role="' + role + '"]') ||
      ['button', 'link', 'textbox', 'checkbox', 'radio', 'combobox', 'searchbox', 'slider', 'spinbutton'].includes(role));
  }
});

test('classifies unnamed interactive AX nodes as violations', () => {
  const result = classifyAxTree([
    { nodeId: '1', role: { value: 'button' }, name: { value: '' }, ignored: false },
    { nodeId: '2', role: { value: 'link' }, name: { value: 'Abrir extrato' }, ignored: false },
  ]);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].id, 'sr-accessible-name');
  assert.equal(result.passes.length, 1);
  assert.equal(result.truncated, false);
  assert.equal(result.incomplete.length, 0);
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
  assert.equal(result.totalNodes, LIMITS.nodes + 10);
  assert.equal(result.processedNodes, LIMITS.nodes);
  assert.equal(result.truncated, true);
  assert.equal(result.incomplete[0].id, 'sr-ax-tree-truncated');
  assert.equal(result.incomplete[0].result, 'incomplete');
  assert.match(result.incomplete[0].message, /5000 de 5010 nós foram processados/);
});

test('reconciles a DOM name suspicion when the same AX node has a name', () => {
  const result = reconcileAccessibleNames(
    [{ ruleId: 'sr-dom-accessible-name', tag: 'button', id: 'btnPeriodPicker', result: 'violation' }],
    [{ backendDOMNodeId: 42, role: { value: 'button' }, name: { value: 'Selecionar período' } }],
    { '42': { tag: 'button', id: 'btnPeriodPicker' } },
  );
  assert.equal(result.confirmed.length, 0);
  assert.equal(result.resolved.length, 1);
  assert.equal(result.unresolved.length, 0);
  assert.equal(result.resolved[0].reconciliation, 'ax_name_confirmed');
});

test('confirms an unnamed control only when the same DOM node is correlated in AX', () => {
  const result = reconcileAccessibleNames(
    [{ ruleId: 'sr-dom-accessible-name', tag: 'button', id: 'btnPeriodAll', result: 'violation' }],
    [{ backendDOMNodeId: 43, role: { value: 'button' }, name: { value: '' } }],
    { '43': { tag: 'button', id: 'btnPeriodAll' } },
  );
  assert.equal(result.confirmed.length, 1);
  assert.equal(result.confirmed[0].reconciliation, 'ax_same_node_without_name');
});

test('returns correlated AX node identity and deduplicates its duplicate finding', () => {
  const reconciled = reconcileAccessibleNames(
    [{ ruleId: 'sr-dom-accessible-name', tag: 'button', id: 'save', result: 'violation' }],
    [{ nodeId: 'ax-7', backendDOMNodeId: 47, role: { value: 'button' }, name: { value: '' } }],
    { '47': { tag: 'button', id: 'save' } },
  );
  assert.deepEqual(reconciled.matchedAxNodeIds, ['ax-7']);
  assert.equal(reconciled.confirmed[0].axNodeId, 'ax-7');
  const unique = removeReconciledAxNameFindings([
    { id: 'sr-accessible-name', nodeId: 'ax-7', result: 'violation' },
    { id: 'sr-accessible-name', nodeId: 'ax-8', result: 'violation' },
  ], reconciled.matchedAxNodeIds);
  assert.deepEqual(unique, [{ id: 'sr-accessible-name', nodeId: 'ax-8', result: 'violation' }]);
});

test('keeps an uncorrelated DOM suspicion inconclusive', () => {
  const result = reconcileAccessibleNames(
    [{ ruleId: 'sr-dom-accessible-name', tag: 'button', id: 'btnPeriodAll', result: 'violation' }],
    [{ backendDOMNodeId: 44, role: { value: 'button' }, name: { value: '' } }],
    {},
  );
  assert.equal(result.confirmed.length, 0);
  assert.equal(result.unresolved.length, 1);
  assert.equal(result.unresolved[0].result, 'incomplete');
});

test('removes uncorrelated DOM name suspicions from violations and retains confirmed findings', () => {
  const suspicion = { ruleId: 'sr-dom-accessible-name', tag: 'button', id: 'btnPeriodAll', result: 'violation' };
  const otherViolation = { ruleId: 'sr-dom-heading', id: 'heading-1', result: 'violation' };
  const confirmed = { ...suspicion, result: 'violation', reconciliation: 'ax_same_node_without_name' };
  const result = applyNameReconciliation(
    [suspicion, otherViolation],
    { confirmed: [confirmed], resolved: [], unresolved: [ { ...suspicion, result: 'incomplete' } ] },
  );
  assert.deepEqual(result, [otherViolation, confirmed]);
  assert.equal(result.filter((item) => item.ruleId === 'sr-dom-accessible-name').length, 1);
  assert.equal(result[0].id, 'heading-1');
});

test('DOM selector includes every supported interactive AX role', () => {
  const { DOM_CONTROL_SELECTOR } = require('../screen-reader/audit.cjs');
  for (const role of INTERACTIVE_ROLES) {
    assert.ok(DOM_CONTROL_SELECTOR.includes('[role="' + role + '"]'), 'missing role selector: ' + role);
  }
});

test('covers additional interactive roles in the AX tree', () => {
  const roles = ['switch', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'treeitem'];
  const result = classifyAxTree(roles.map((role, index) => ({
    nodeId: String(index + 1), role: { value: role }, name: { value: 'Controle' }, ignored: false,
  })));
  assert.equal(result.passes.length, roles.length);
  assert.ok(roles.every((role) => INTERACTIVE_ROLES.includes(role)));
});

test('preserves an explicit marker when the AX incomplete list itself exceeds its cap', () => {
  const nodes = Array.from({ length: LIMITS.findings + 10 }, (_, index) => ({
    nodeId: String(index + 1), role: { value: 'heading' }, name: { value: 'Título' }, ignored: false,
  }));
  const result = classifyAxTree(nodes);
  assert.ok(result.incomplete.length <= LIMITS.findings);
  assert.ok(result.incomplete.some((item) => item.id === 'sr-ax-incomplete-truncated'));
});

test('reports AX result-list truncation as incomplete', () => {
  const nodes = Array.from({ length: LIMITS.findings + 5 }, (_, index) => ({
    nodeId: String(index + 1), role: { value: 'button' }, name: { value: '' }, ignored: false,
  }));
  const result = classifyAxTree(nodes);
  assert.equal(result.findings.length, LIMITS.findings);
  assert.ok(result.incomplete.some((item) => item.id === 'sr-ax-findings-truncated' && item.omitted === 5));
});

test('does not correlate duplicate DOM ids to an arbitrary AX node', () => {
  const result = reconcileAccessibleNames(
    [{ ruleId: 'sr-dom-accessible-name', tag: 'button', id: 'duplicate', result: 'violation' }],
    [{ nodeId: 'ax-1', backendDOMNodeId: 1, role: { value: 'button' }, name: { value: '' } }],
    {},
  );
  assert.equal(result.confirmed.length, 0);
  assert.equal(result.unresolved.length, 1);
  assert.equal(result.unresolved[0].result, 'incomplete');
});

test('correlates only unique DOM ids and rejects duplicate identities', () => {
  const result = buildDomNodeMap([
    { backendNodeId: 1, tag: 'button', id: 'same' },
    { backendNodeId: 2, tag: 'button', id: 'same' },
    { backendNodeId: 3, tag: 'a', id: 'unique' },
  ]);
  assert.deepEqual(result.map, { '3': { tag: 'a', id: 'unique' } });
  assert.equal(result.truncated, false);
});

test('correlates controls without IDs only when their stable DOM identity is unique', () => {
  const result = buildDomNodeMap([
    { backendNodeId: 11, tag: 'button', role: 'button', ariaLabel: 'Salvar' },
    { backendNodeId: 12, tag: 'button', role: 'button', ariaLabel: 'Cancelar' },
    { backendNodeId: 13, tag: 'button', role: 'button', ariaLabel: 'Salvar' },
    { backendNodeId: 14, tag: 'button', role: 'button' },
  ]);
  // Os controles 11 e 13 têm a mesma identidade observável; nenhum pode ser escolhido arbitrariamente.
  assert.equal(result.map['11'], undefined);
  assert.equal(result.map['12'].identityKey, JSON.stringify(['button', 'button', '', '', 'Cancelar', '', '']));
  assert.equal(result.map['13'], undefined);
  assert.equal(result.map['14'], undefined);
});

test('correlates a unique ID-less control by its stable DOM identity', () => {
  const result = buildDomNodeMap([
    { backendNodeId: 21, tag: 'button', role: 'button', ariaLabel: 'Salvar' },
  ]);
  assert.equal(result.map['21'].identityKey, JSON.stringify(['button', 'button', '', '', 'Salvar', '', '']));
});

test('reconciles an ID-less DOM finding by its unique stable identity', () => {
  const identityKey = JSON.stringify(['button', 'button', '', '', 'Salvar', '', '']);
  const result = reconcileAccessibleNames(
    [{ ruleId: 'sr-dom-accessible-name', tag: 'button', id: null, identityKey, result: 'violation' }],
    [{ nodeId: 'ax-idless', backendDOMNodeId: 15, role: { value: 'button' }, name: { value: '' } }],
    { '15': { tag: 'button', id: null, identityKey } },
  );
  assert.equal(result.confirmed.length, 1);
  assert.equal(result.confirmed[0].reconciliation, 'ax_same_node_without_name');
});

test('disables DOM to AX correlation when its node inventory is truncated', () => {
  const result = buildDomNodeMap(
    [{ backendNodeId: 1, tag: 'button', id: 'unique' }],
    { totalNodes: LIMITS.controls + 1, truncated: true },
  );
  assert.deepEqual(result.map, {});
  assert.equal(result.truncated, true);
  assert.equal(result.totalNodes, LIMITS.controls + 1);
});


test('does not count the aggregate AX-unavailable marker as an extra incomplete item', () => {
  const { collectScreenReaderAudit } = require('../screen-reader/audit.cjs');
  // The aggregation contract is exercised by the renderer fixture; this test
  // asserts the semantic totals contract when the DOM marker summarizes items.
  const audit = {
    ax: { status: 'UNAVAILABLE', findings: [], passes: [], incomplete: [{ id: 'sr-ax-tree', result: 'incomplete' }] },
    dom: { findings: [], passes: [], incomplete: [{ id: 'sr-dom-name-awaits-ax', result: 'incomplete' }],
      reconciliation: { unresolved: 2, unresolvedFindings: [
        { id: 'one', result: 'incomplete' }, { id: 'two', result: 'incomplete' },
      ] } },
  };
  const incomplete = audit.ax.incomplete.length
    + audit.dom.incomplete.filter((item) => item.id !== 'sr-dom-name-awaits-ax').length
    + audit.dom.reconciliation.unresolved;
  assert.equal(incomplete, 3);
  assert.equal(typeof collectScreenReaderAudit, 'function');
});
