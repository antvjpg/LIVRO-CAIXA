'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeText, sanitizeValue } = require('../../helpers/sanitize.cjs');
const { DESTINATIONS, DESTINATION_POLICY } = require('../../helpers/policy-vocabulary.cjs');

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

test('sanitizeValue preserves acyclic shared references', () => {
  const shared = { value: 'ok' };
  const out = sanitizeValue({ left: shared, right: shared });
  assert.deepEqual(out, { left: { value: 'ok' }, right: { value: 'ok' } });
  assert.notEqual(out.left, '[circular]');
});

test('sanitizeValue handles cycles, depth and special values without throwing', () => {
  const cyclic = { name: 'x' };
  cyclic.self = cyclic;
  assert.equal(sanitizeValue(cyclic).self, '[circular]');

  const deep = { a: { b: { c: 1 } } };
  assert.equal(sanitizeValue(deep, { maxDepth: 1 }).a, '[depth-limit]');

  assert.deepEqual(sanitizeValue(new Error('boom')), { name: 'Error', message: 'boom' });
  assert.deepEqual(sanitizeValue(Buffer.from('abc')), { type: 'Buffer', bytes: 3 });
  assert.deepEqual(sanitizeValue(new Map([['password', 'x'], ['ok', 'y']])), { password: '[REDACTED]', ok: 'y' });
  assert.deepEqual(sanitizeValue(new Set(['a', 'b'])), ['a', 'b']);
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

test('sanitizeText removes quoted secrets, API keys, controls and emits safe CR/LF handling', () => {
  const input = 'password="simple secret" password=\'simple secret\' X-Api-Key=abc123 Authorization: Bearer simple-secret\u0000\u001b[31m\r\nuser@example.com';
  const output = sanitizeText(input);
  assert.ok(!output.includes('simple secret'));
  assert.ok(!output.includes('simple-secret'));
  assert.ok(!output.includes('abc123'));
  assert.ok(!output.includes('\u0000'));
  assert.ok(!output.includes('\u001b'));
  assert.ok(!output.includes('[31m'));
  assert.ok(!output.includes('user@example.com'));
  assert.ok(!output.includes('\r'));
});

test('sanitizeText removes ANSI OSC and treats standard Base64 as opaque', () => {
  assert.equal(sanitizeText('\u001b]0;titulo\u0007texto'), 'texto');
  const base64 = `${'A'.repeat(20)}+/${'B'.repeat(20)}==`;
  const output = sanitizeText(base64);
  assert.notEqual(output, base64);
  assert.match(output, /\[base64\]$/);
});

test('string truncation respects Unicode code points', () => {
  assert.equal(sanitizeValue('😀a', { maxString: 1 }), '😀…[truncated]');
});

test('sanitizeText keeps its existing contract', () => {
  assert.equal(sanitizeText(null), '');
  assert.equal(typeof sanitizeText('plain'), 'string');
});

const policy = (classification) => ({ purpose: 'record', destination: 'local-private', classification, policyVersion: 'b6/1' });

test('sanitizeForDestination requires the full policy', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  assert.throws(() => sanitizeForDestination({ a: 1 }, {}), /purpose/);
  assert.throws(() => sanitizeForDestination({ a: 1 }, { purpose: 'record', destination: 'local-private', classification: 'C1' }), /policyVersion/);
  assert.throws(() => sanitizeForDestination({ a: 1 }, { purpose: 'unknown', destination: 'local-private', classification: 'C1', policyVersion: 'b6/1' }), /supported purpose/);
  assert.throws(() => sanitizeForDestination({ a: 1 }, { purpose: 'record', destination: 'internal-report', classification: 'C1', policyVersion: 'b6/1' }), /supported destination/);
  assert.throws(() => sanitizeForDestination({ a: 1 }, { purpose: 'record', destination: 'local-private', classification: 'C1', policyVersion: 'b6/999' }), /supported policyVersion/);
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

test('sanitizeForDestination preserves acyclic shared references', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  const shared = { value: 'ok' };
  const result = sanitizeForDestination({ left: shared, right: shared }, policy('C2'));
  assert.equal(result.blocked, false);
  assert.deepEqual(result.value.left, result.value.right);
});

test('sanitizeForDestination blocks destinations denied for the class', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  for (const classification of ['C2', 'C3', 'C4']) {
    const result = sanitizeForDestination({ a: 1 }, { ...policy(classification), destination: 'public' });
    assert.equal(result.blocked, true, classification);
    assert.equal(result.reason, 'destination_not_allowed', classification);
  }
  const c1 = sanitizeForDestination({ a: 1 }, { ...policy('C1'), destination: 'public' });
  assert.equal(c1.blocked, false);
  assert.equal(c1.destinationDecision, 'conditional');
  const c4Memory = sanitizeForDestination({ a: 1 }, { ...policy('C4'), destination: 'memory-only' });
  assert.equal(c4Memory.blocked, false);
  assert.equal(c4Memory.destinationDecision, 'conditional');
});

test('policy results redact sensitive keys and never mutate the source', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  const input = { password: 'x', nested: { ok: 'y' } };
  const result = sanitizeForDestination(input, policy('C3'));
  assert.equal(result.value.password, '[REDACTED]');
  assert.deepEqual(result.value.nested, { ok: 'y' });
  assert.deepEqual(input, { password: 'x', nested: { ok: 'y' } });
});

test('sanitizeText removes private key blocks, auth schemes, cloud tokens and encoded assignments', () => {
  const pem = '-----BEGIN ' + 'RSA PRIVATE KEY-----\nMIIEcanary\n-----END ' + 'RSA PRIVATE KEY-----';
  const awsKey = 'AKIA' + 'IOSFODNN7EXAMPLE';
  const input = `${pem} Authorization: Basic dXNlcjpwYXNz ${awsKey} ghp_${'a'.repeat(36)} token%3Dabc123`;
  const output = sanitizeText(input);
  for (const canary of ['MIIEcanary', 'dXNlcjpwYXNz', awsKey, 'ghp_', 'abc123']) {
    assert.equal(output.includes(canary), false, canary);
  }
  assert.ok(output.includes('[REDACTED:private-key]'));
  assert.ok(output.includes('Authorization: ***'));
});

test('sanitizeValue sanitizes object keys before exposing them', () => {
  const out = sanitizeValue({ 'user@example.com': 'ok', 'token=abc': 'x', ok: 1 });
  const text = JSON.stringify(out);
  assert.equal(text.includes('user@example.com'), false);
  assert.equal(text.includes('abc'), false);
  assert.equal(out.ok, 1);
  assert.equal(Object.keys(out).includes('user@example.com'), false);
  assert.equal(Object.keys(out).includes('token=abc'), false);
});

test('sanitizeForDestination follows the class x destination matrix exhaustively', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  for (const classification of ['C0', 'C1', 'C2', 'C3', 'C4']) {
    for (const destination of DESTINATIONS) {
      const policy = { purpose: 'record', destination, classification, policyVersion: 'b6/1' };
      const result = sanitizeForDestination({ ok: true }, policy);
      const expected = DESTINATION_POLICY[classification][destination];
      if (expected === 'denied') {
        assert.equal(result.blocked, true, `${classification}:${destination}`);
        assert.equal(result.reason, 'destination_not_allowed', `${classification}:${destination}`);
      } else {
        assert.equal(result.blocked, false, `${classification}:${destination}`);
        assert.equal(result.destinationDecision, expected, `${classification}:${destination}`);
      }
    }
  }
});

test('sanitizeText is deterministic and idempotent for fixed adversarial inputs', () => {
  const inputs = [
    'user@example.com Authorization: Bearer abc123',
    '-----BEGIN ' + 'PRIVATE KEY-----\nMIIE\n-----END ' + 'PRIVATE KEY-----',
    'https://example.test/x?token=abc#frag',
    'token%3Dabc123',
  ];
  for (const input of inputs) {
    const once = sanitizeText(input);
    assert.equal(sanitizeText(input), once);
    assert.equal(sanitizeText(once), once, input);
  }
});
