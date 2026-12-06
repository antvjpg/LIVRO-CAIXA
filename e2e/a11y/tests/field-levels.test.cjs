'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { FIELD_LEVELS, EXTENSION_REQUIREMENTS, levelOf, evaluateExtension } = require('../core/field-levels.cjs');
const { validateRequest } = require('../core/request-contract.cjs');
const { validRequest } = require('./support/valid-request.cjs');

test('field levels are disjoint and cover the implemented MUST set', () => {
  const all = [...FIELD_LEVELS.MUST, ...FIELD_LEVELS.SHOULD, ...FIELD_LEVELS.FUTURE];
  assert.equal(new Set(all).size, all.length, 'no field appears in two levels');
  assert.equal(levelOf('contractVersion'), 'MUST');
  assert.equal(levelOf('theme'), 'SHOULD');
  assert.equal(levelOf('executionId'), 'FUTURE');
  assert.equal(levelOf('not-a-field'), null);
});

test('every MUST field is actually validated by the request contract', () => {
  const cases = [
    ['contractVersion', { contractVersion: undefined }],
    ['requestId', { requestId: undefined }],
    ['execution', { execution: undefined }],
    ['target', { target: undefined }],
    ['scenario.id', { scenario: {} }],
    ['viewport.width', { viewport: { width: 0, height: 800 } }],
    ['viewport.height', { viewport: { width: 1280, height: 0 } }],
    ['profile.mode', { profile: {} }],
    ['capability.id', { capability: {} }],
  ];

  for (const [field, override] of cases) {
    assert.equal(levelOf(field), 'MUST', field);
    const result = validateRequest(validRequest(override));
    assert.equal(result.ok, false, `${field} must be validated`);
    assert.ok(result.errors.length > 0, field);
  }
});

test('extension is accepted only with every criterion and no weakened invariant', () => {
  const criteria = Object.fromEntries(EXTENSION_REQUIREMENTS.map((key) => [key, true]));

  assert.equal(evaluateExtension(criteria).accepted, true);

  const incomplete = evaluateExtension({ ...criteria, consumer: false });
  assert.equal(incomplete.accepted, false);
  assert.ok(incomplete.reasons.includes('missing:consumer'));

  const weakening = evaluateExtension({ ...criteria, weakensInvariants: true });
  assert.equal(weakening.accepted, false);
  assert.ok(weakening.reasons.includes('weakens_invariants'));

  assert.equal(evaluateExtension({}).accepted, false);
});
