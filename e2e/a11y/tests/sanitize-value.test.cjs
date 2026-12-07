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

const policy = (classification) => ({ purpose: 'test', destination: 'internal-report', classification, policyVersion: 'b6/1' });

test('sanitizeForDestination requires the full policy', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  assert.throws(() => sanitizeForDestination({ a: 1 }, {}), /purpose/);
  assert.throws(() => sanitizeForDestination({ a: 1 }, { purpose: 'p', destination: 'd', classification: 'C1' }), /policyVersion/);
});

test('C5 and invalid classifications are blocked, never allowed', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  const c5 = sanitizeForDestination({ a: 1 }, policy('C5'));
  assert.equal(c5.blocked, true);
  assert.equal(c5.reason, 'unclassified');
  assert.equal(c5.value, null);
  assert.equal(sanitizeForDestination({ a: 1 }, policy('C9')).blocked, true);
});

test('cycles, depth and size limits block instead of returning the original', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  const cyclic = { name: 'x' };
  cyclic.self = cyclic;
  const blockedCycle = sanitizeForDestination(cyclic, policy('C2'));
  assert.equal(blockedCycle.blocked, true);
  assert.equal(blockedCycle.value, null);

  const deep = { a: { b: { c: { d: { e: { f: { g: 1 } } } } } } };
  assert.equal(sanitizeForDestination(deep, policy('C2')).blocked, true);
  assert.equal(sanitizeForDestination({ list: new Array(51).fill('x') }, policy('C2')).blocked, true);
});

test('URLs lose userinfo, query and fragment', () => {
  const { sanitizeForDestination, isSanitizedForDestination } = require('../../helpers/sanitize.cjs');
  const result = sanitizeForDestination({ url: 'https://u:p@example.com/x?token=abc#f' }, policy('C2'));
  assert.equal(result.blocked, false);
  assert.equal(result.value.url, 'https://example.com/x');
  assert.equal(isSanitizedForDestination(result), true);
  assert.equal(isSanitizedForDestination({ blocked: false, value: {} }), false);
});

test('policy results redact sensitive keys and never mutate the source', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  const input = { password: 'x', nested: { ok: 'y' } };
  const result = sanitizeForDestination(input, policy('C3'));
  assert.equal(result.value.password, '[REDACTED]');
  assert.deepEqual(result.value.nested, { ok: 'y' });
  assert.deepEqual(input, { password: 'x', nested: { ok: 'y' } });
});
