'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeText, sanitizeValue, isSensitiveKey } = require('../../helpers/sanitize.cjs');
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

const policy = (classification) => ({ capability: 'collectAccessibility', purpose: 'record', destination: 'local-private', classification, policyVersion: 'b6/1' });

test('sanitizeForDestination requires the full policy', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  assert.throws(() => sanitizeForDestination({ a: 1 }, {}), /capability/);
  assert.throws(() => sanitizeForDestination({ a: 1 }, { capability: 'collectAccessibility', purpose: 'record', destination: 'local-private', classification: 'C1' }), /policyVersion/);
  assert.throws(() => sanitizeForDestination({ a: 1 }, { capability: 'collectAccessibility', purpose: 'unknown', destination: 'local-private', classification: 'C1', policyVersion: 'b6/1' }), /supported purpose/);
  assert.throws(() => sanitizeForDestination({ a: 1 }, { capability: 'collectAccessibility', purpose: 'record', destination: 'internal-report', classification: 'C1', policyVersion: 'b6/1' }), /supported destination/);
  assert.throws(() => sanitizeForDestination({ a: 1 }, { capability: 'collectAccessibility', purpose: 'record', destination: 'local-private', classification: 'C1', policyVersion: 'b6/999' }), /supported policyVersion/);
  assert.equal(sanitizeForDestination({ a: 1 }, { ...policy('C1'), capability: 'outra' }).reason, 'capability_not_allowed');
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

test('capability policy blocks before the class x destination matrix', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  const publicC1 = sanitizeForDestination({ a: 1 }, { ...policy('C1'), destination: 'public' });
  assert.equal(publicC1.blocked, true);
  assert.equal(publicC1.reason, 'capability_destination_not_allowed');
  const c4Memory = sanitizeForDestination({ a: 1 }, { ...policy('C4'), destination: 'memory-only' });
  assert.equal(c4Memory.blocked, true);
  assert.equal(c4Memory.reason, 'capability_classification_exceeded');
  const c2Local = sanitizeForDestination({ a: 1 }, { ...policy('C2'), destination: 'local-private' });
  assert.equal(c2Local.blocked, false);
  assert.equal(c2Local.destinationDecision, 'conditional');
});

test('policy results redact sensitive keys and never mutate the source', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  const input = { password: 'x', nested: { ok: 'y' } };
  const result = sanitizeForDestination(input, policy('C1'));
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

test('sanitizeForDestination applies capability scope exhaustively', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  for (const classification of ['C0', 'C1', 'C2']) {
    for (const destination of ['memory-only', 'local-private']) {
      const result = sanitizeForDestination({ ok: true }, { ...policy(classification), destination });
      assert.equal(result.blocked, false, `${classification}:${destination}`);
      assert.equal(result.destinationDecision, DESTINATION_POLICY[classification][destination], `${classification}:${destination}`);
    }
  }
  for (const classification of ['C0', 'C1', 'C2', 'C3', 'C4']) {
    for (const destination of ['ci-cache', 'log', 'attachment', 'export', 'public']) {
      const result = sanitizeForDestination({ ok: true }, { ...policy(classification), destination });
      assert.equal(result.blocked, true, `${classification}:${destination}`);
      assert.equal(result.reason, 'capability_destination_not_allowed', `${classification}:${destination}`);
    }
  }
  for (const classification of ['C3', 'C4']) {
    for (const destination of ['memory-only', 'local-private']) {
      const result = sanitizeForDestination({ ok: true }, { ...policy(classification), destination });
      assert.equal(result.blocked, true, `${classification}:${destination}`);
      assert.equal(result.reason, 'capability_classification_exceeded', `${classification}:${destination}`);
    }
  }
  assert.equal(sanitizeForDestination({ ok: true }, policy('C5')).reason, 'unclassified');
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

test('C07 capability, output type and approved limits are bound to the sealed result', () => {
  const { sanitizeForDestination } = require('../../helpers/sanitize.cjs');
  const sealed = sanitizeForDestination({ requestId: 'req_0123456789abcdefabcd' }, policy('C1'));
  assert.equal(sealed.capability, 'collectAccessibility');
  assert.equal(sealed.outputType, 'a11y-record');

  assert.throws(() => sanitizeForDestination({ a: 1 }, { ...policy('C1'), capability: undefined }), /capability/);
  assert.throws(() => sanitizeForDestination({ a: 1 }, { ...policy('C1'), capability: '' }), /capability/);
  assert.equal(sanitizeForDestination({ a: 1 }, { ...policy('C1'), capability: '*' }).reason, 'capability_not_allowed');
  assert.equal(sanitizeForDestination({ a: 1 }, { ...policy('C1'), capability: 'outra' }).reason, 'capability_not_allowed');
  assert.equal(sanitizeForDestination({ a: 1 }, { ...policy('C1'), purpose: 'export' }).reason, 'purpose_not_allowed');
  assert.equal(sanitizeForDestination({ a: 1 }, { ...policy('C1'), destination: 'export' }).reason, 'capability_destination_not_allowed');
  assert.equal(sanitizeForDestination({ a: 1 }, policy('C3')).reason, 'capability_classification_exceeded');
  assert.equal(sanitizeForDestination({ a: 1 }, { ...policy('C1'), outputType: 'error-summary' }).reason, 'output_type_mismatch');
});

test('C11 sensitive-key contract is centralized and case/format aware', () => {
  for (const key of ['password', 'idToken', 'access_token', 'refreshToken', 'clientSecret', 'apiKey', 'api_key', 'Authorization', 'cookie', 'session', 'private_key', 'credential']) {
    assert.equal(isSensitiveKey(key), true, key);
  }
  for (const key of ['label', 'amount', 'title', 'requestId', 'classification', 'destination']) {
    assert.equal(isSensitiveKey(key), false, key);
  }
  assert.equal(isSensitiveKey('SENHA'), true);
  assert.equal(isSensitiveKey(42), false);
});

test('F13: e-mails mascarados preservam só o domínio para qualquer local', () => {
  for (const local of ['a', 'ab', 'abc', 'abcd', 'abcdefgh']) {
    const output = sanitizeText(`${local}@example.com`);
    assert.equal(output, '***@example.com', `local de ${local.length} caractere(s)`);
    assert.ok(output.startsWith('***@'), 'prefixo do local não pode aparecer');
    assert.ok(output.endsWith('@example.com'), 'domínio preservado');
  }
  assert.equal(sanitizeText('abcdefghijklmnop@example.com'), '***@example.com');
});

test('F13: múltiplos e-mails e e-mails em mensagem, stack e objeto', () => {
  assert.equal(
    sanitizeText('contato ab@example.com e outro usuario@dominio.org'),
    'contato ***@example.com e outro ***@dominio.org'
  );
  const { normalizeOperationError } = require('../core/errors.cjs');
  const normalized = normalizeOperationError(
    { message: 'falhou para ab@example.com', stack: 'Error: ab@example.com\n at x (a.js:1:1)' },
    'n', 'm', 'r'
  );
  assert.equal(normalized.message, 'falhou para ***@example.com');
  assert.ok(!normalized.stack.includes('ab@example.com'));
  assert.equal(sanitizeValue({ note: 'ab@example.com', nested: [{ mail: 'abc@x.io' }] }).note, '***@example.com');
  assert.equal(sanitizeValue({ nested: [{ mail: 'abc@x.io' }] }).nested[0].mail, '***@x.io');
  assert.equal(sanitizeText('sem arroba ou @ solto'), 'sem arroba ou @ solto');
});
