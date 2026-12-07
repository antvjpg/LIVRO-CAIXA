'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeText, sanitizeValue } = require('../../helpers/sanitize.cjs');

test('sanitizeValue redacts sensitive keys and keeps benign structure', () => {
  const input = { ok: true, password: 'secret', nested: { idToken: 'abc', label: 'keep' } };
  const out = sanitizeValue(input);

  assert.deepEqual(out, { ok: true, password: '[REDACTED]', nested: { idToken: '[REDACTED]', label: 'keep' } });
});

test('sanitizeValue sanitizes free text and truncates long strings', () => {
  const email = sanitizeValue('user@example.com');
  assert.notEqual(email, 'user@example.com');

  const long = sanitizeValue('palavra '.repeat(200));
  assert.ok(long.length <= 500 + '…[truncated]'.length);
  assert.ok(long.endsWith('…[truncated]'));
});

test('sanitizeValue preserves arrays in order and applies limits', () => {
  const out = sanitizeValue(['a', 'b', 'c']);
  assert.deepEqual(out, ['a', 'b', 'c']);

  const limited = sanitizeValue([1, 2, 3, 4, 5], { maxItems: 2 });
  assert.deepEqual(limited, [1, 2]);
});

test('sanitizeValue handles cycles, depth and special values without throwing', () => {
  const cyclic = { name: 'x' };
  cyclic.self = cyclic;
  assert.equal(sanitizeValue(cyclic).self, '[circular]');

  const deep = { a: { b: { c: 1 } } };
  assert.equal(sanitizeValue(deep, { maxDepth: 1 }).a, '[depth-limit]');

  assert.deepEqual(sanitizeValue(new Error('boom')), { name: 'Error', message: 'boom' });
  assert.deepEqual(sanitizeValue(Buffer.from('abc')), { type: 'Buffer', bytes: 3 });
  assert.equal(sanitizeValue(() => 1), '[omitted]');
  assert.equal(sanitizeValue(null), null);
  assert.equal(sanitizeValue(undefined), undefined);
});

test('sanitizeValue does not mutate the input', () => {
  const input = { password: 'x', nested: { token: 'y' } };
  const before = JSON.parse(JSON.stringify(input));
  sanitizeValue(input);
  assert.deepEqual(input, before);
});

test('sanitizeValue never turns content into PASS', () => {
  const out = sanitizeValue({ state: 'unknown', other: 'not-applicable' });
  assert.deepEqual(out, { state: 'unknown', other: 'not-applicable' });
  assert.notEqual(JSON.stringify(out).includes('PASS'), true);
});

test('sanitizeText keeps its existing contract', () => {
  assert.equal(sanitizeText(null), '');
  assert.equal(typeof sanitizeText('plain'), 'string');
});
