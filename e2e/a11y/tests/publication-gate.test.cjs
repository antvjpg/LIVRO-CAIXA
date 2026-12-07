'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CLASSES,
  PublicationError,
  evaluatePublication,
} = require('../core/publication-gate.cjs');

const sanitized = { ok: true };
const validated = { ok: true };
const base = { sanitized, validated, approved: true, destination: 'public-report' };

test('only approved C0 content may be published', () => {
  assert.deepEqual(evaluatePublication({ ...base, classification: 'C0' }), {
    allowed: true,
    reason: null,
    destination: 'public-report',
    classification: 'C0',
  });
});

test('C1 to C5 are denied even when sanitized, validated and approved', () => {
  for (const classification of ['C1', 'C2', 'C3', 'C4', 'C5']) {
    const result = evaluatePublication({ ...base, classification });
    assert.equal(result.allowed, false, classification);
    assert.equal(result.reason, 'classification_not_public');
  }
});

test('C0 without sanitization, validation, approval or destination is denied', () => {
  assert.equal(evaluatePublication({ ...base, classification: 'C0', sanitized: { ok: false } }).reason, 'not_sanitized');
  assert.equal(evaluatePublication({ ...base, classification: 'C0', sanitized: null }).reason, 'not_sanitized');
  assert.equal(evaluatePublication({ ...base, classification: 'C0', validated: { ok: false } }).reason, 'not_validated');
  assert.equal(evaluatePublication({ ...base, classification: 'C0', approved: false }).reason, 'not_approved');
  assert.equal(evaluatePublication({ ...base, classification: 'C0', destination: '' }).reason, 'destination_missing');
});

test('unknown classification is refused instead of defaulting', () => {
  assert.throws(() => evaluatePublication({ ...base, classification: 'PUBLIC' }), (e) => e instanceof PublicationError && e.code === 'invalid_classification');
  assert.throws(() => evaluatePublication({ ...base }), (e) => e.code === 'invalid_classification');
});

test('no publication decision is PASS', () => {
  for (const classification of CLASSES) {
    const result = evaluatePublication({ ...base, classification });
    assert.notEqual(result.allowed, 'PASS');
    assert.notEqual(result.reason, 'PASS');
  }
});
