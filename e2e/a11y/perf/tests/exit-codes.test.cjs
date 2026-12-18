'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EXIT_CODES, exitCodeFor } = require('../tools/exit-codes.cjs');

test('every contract state has a distinct exit code', () => {
  assert.equal(exitCodeFor('completed'), 0);
  assert.equal(exitCodeFor('incomplete'), 2);
  assert.equal(exitCodeFor('rejected'), 3);
  assert.equal(exitCodeFor('failed'), 1);
  assert.equal(new Set(Object.values(EXIT_CODES)).size, Object.keys(EXIT_CODES).length);
});

test('an incomplete collection is never reported as a complete run', () => {
  assert.notEqual(exitCodeFor('incomplete'), exitCodeFor('completed'));
});

test('unknown states fail closed', () => {
  assert.equal(exitCodeFor('PASS'), 1);
  assert.equal(exitCodeFor(undefined), 1);
});
