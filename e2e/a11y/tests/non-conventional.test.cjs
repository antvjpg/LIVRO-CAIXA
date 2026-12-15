'use strict';

/* C.O.D.E. A11Y — cenários não convencionais:
   entradas hostis, limites, falhas, concorrência, privacidade e integridade.
   Nenhum caso declara PASS contratual. */

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const {
  sanitizeValue,
  sanitizeForDestination,
  isSanitizedForDestination,
} = require('../../helpers/sanitize.cjs');
const { runCore } = require('../core/core.cjs');
const { toA11yRecord, serializeA11yRecord, exportA11yRecord } = require('../core/record.cjs');
const { evaluatePublication, isPublicationApproved } = require('../core/publication-gate.cjs');
const { validRequest } = require('./support/valid-request.cjs');
const { pseudonymizeRequestId, pseudonymizeRequestIds, pseudonymizeRequestIdText } = require('../core/shared.cjs');

const policy = (classification = 'C2') => ({
  capability: 'collectAccessibility',
  purpose: 'record',
  destination: 'local-private',
  classification,
  policyVersion: 'b6/1',
});

/* ---------- A. Entradas hostis e estruturas incomuns ---------- */

test('chave com caractere invisível é tratada como sensível', () => {
  const canary = 'CANARY-invisible';
  const legacy = sanitizeValue({ ['pass\u200Bword']: canary });
  assert.equal(legacy['pass\u200Bword'], '[REDACTED]');

  const result = sanitizeForDestination({ ['pass\u200Bword']: canary }, policy());
  assert.equal(result.blocked, false);
  assert.deepEqual(Object.values(result.value), ['[REDACTED]']);
  assert.ok(!JSON.stringify(result.value).includes(canary));
});

test('chave __proto__ própria não polui o protótipo da saída', () => {
  const input = JSON.parse('{"__proto__":{"polluted":true},"ok":1}');

  const legacy = sanitizeValue(input);
  assert.equal(Object.getPrototypeOf(legacy), Object.prototype);
  assert.equal({}.polluted, undefined);
  assert.deepEqual(legacy, input);

  const result = sanitizeForDestination(input, policy());
  assert.equal(result.blocked, false);
  assert.equal(Object.getPrototypeOf(result.value), Object.prototype);
  assert.equal({}.polluted, undefined);
});

test('getter que lança não derruba a sanitização', () => {
  const hostile = { ok: 1 };
  Object.defineProperty(hostile, 'bad', {
    enumerable: true,
    get() { throw new Error('boom'); },
  });

  assert.deepEqual(sanitizeValue(hostile), { ok: 1, bad: '[unreadable]' });
  assert.equal(sanitizeForDestination(hostile, policy()).blocked, true);
});

test('proxy hostil é contido e bloqueado', () => {
  const hostile = new Proxy({}, {
    ownKeys() { throw new Error('boom'); },
    get() { throw new Error('boom'); },
  });

  assert.equal(sanitizeValue(hostile), '[unreadable]');
  assert.equal(sanitizeForDestination(hostile, policy()).blocked, true);
});

test('chaves símbolo não entram na saída', () => {
  const secret = Symbol('secret');
  const canary = 'CANARY-symbol';
  const out = sanitizeValue({ visible: 1, [secret]: canary });

  assert.deepEqual(out, { visible: 1 });
  assert.ok(!JSON.stringify(out).includes(canary));
});

test('a entrada não é mutada pela sanitização', () => {
  const input = Object.freeze({ a: { b: 'x' }, list: Object.freeze([1, 2]) });
  const snapshot = JSON.stringify(input);

  sanitizeValue(input);
  sanitizeForDestination(input, policy());

  assert.equal(JSON.stringify(input), snapshot);
});

test('toString/valueOf hostis não são invocados', () => {
  let calls = 0;
  const hostile = {
    toString() { calls += 1; return 'CANARY-toString'; },
    valueOf() { calls += 1; return 1; },
  };

  const out = sanitizeValue(hostile);
  assert.equal(calls, 0);
  assert.ok(!JSON.stringify(out).includes('CANARY-toString'));
});

test('números não finitos são preservados no legado e bloqueados na política', () => {
  assert.deepEqual(sanitizeValue({ a: Infinity, b: NaN }), { a: Infinity, b: NaN });
  assert.equal(sanitizeForDestination({ a: Infinity }, policy()).blocked, true);
  assert.equal(sanitizeForDestination({ a: NaN }, policy()).blocked, true);
  assert.equal(sanitizeForDestination({ a: -0, b: Number.MAX_VALUE }, policy()).blocked, false);
});

/* ---------- B. Limites e fronteiras ---------- */

test('limite de itens: 50 passa, 51 bloqueia', () => {
  assert.equal(sanitizeForDestination({ list: new Array(50).fill('x') }, policy()).blocked, false);
  assert.equal(sanitizeForDestination({ list: new Array(51).fill('x') }, policy()).blocked, true);
});

test('limite de profundidade: 5 passa, 6 bloqueia', () => {
  assert.equal(sanitizeForDestination({ a: { b: { c: { d: { e: 1 } } } } }, policy()).blocked, false);
  assert.equal(sanitizeForDestination({ a: { b: { c: { d: { e: { f: 1 } } } } } }, policy()).blocked, true);
});

test('limite de string: 500 passa, acima bloqueia', () => {
  assert.equal(sanitizeForDestination({ s: 'a '.repeat(250) }, policy()).blocked, false);
  assert.equal(sanitizeForDestination({ s: 'palavra '.repeat(64) }, policy()).blocked, true);
});

test('valores vazios e primitivos simples passam', () => {
  for (const value of [{}, [], '', 0, false, null]) {
    const result = sanitizeForDestination(value, policy());
    assert.equal(result.blocked, false, String(value));
  }
});

/* ---------- C. Falhas e concorrência ---------- */

test('collect rejeitando com objeto circular continua serializável', async () => {
  const circular = { name: 'CircularError' };
  circular.self = circular;

  const result = await runCore(validRequest({ requestId: 'nc-circular' }), {
    async collect() { throw circular; },
  });

  assert.equal(result.executionStatus, 'failed');
  assert.doesNotThrow(() => JSON.stringify(result));
  assert.notEqual(result.executionStatus, 'PASS');
});

test('collect rejeitando com string é tratado', async () => {
  const result = await runCore(validRequest({ requestId: 'nc-string' }), {
    async collect() { throw 'falha-simples'; },
  });

  assert.equal(result.executionStatus, 'failed');
  assert.equal(result.operationError.message, 'falha-simples');
});

test('invocações concorrentes não compartilham estado', async () => {
  const results = await Promise.all([
    runCore(validRequest({ requestId: 'nc-c1' }), { async collect() { return { accessibility: { state: 'unknown' } }; } }),
    runCore(validRequest({ requestId: 'nc-c2' }), { async collect() { throw new Error('falha c2'); } }),
    runCore(validRequest({ requestId: 'nc-c3' }), { async collect() { return { accessibility: { state: 'not-applicable' } }; } }),
  ]);

  const requestIds = results.map((r) => r.requestId);
  assert.equal(new Set(requestIds).size, 3);
  assert.ok(requestIds.every((id) => /^req_[0-9a-f]{20}$/.test(id)));
  assert.equal(JSON.stringify(results).includes('nc-c'), false);
  assert.deepEqual(results.map((r) => r.executionStatus), ['completed', 'failed', 'completed']);
  assert.equal(results[0].operationError, null);
  assert.equal(results[2].accessibility.state, 'not-applicable');
});

/* ---------- D. Privacidade e canários ---------- */

test('canários aninhados não saem no registro serializado', async () => {
  const canary = 'CANARY-nonconv-42';
  const request = validRequest({
    requestId: 'nc-priv',
    configuration: { values: { nested: [{ label: canary }, { deep: { value: canary } }] } },
  });
  const result = await runCore(request, {
    async collect() {
      return {
        accessibility: { state: 'unknown', extra: { list: [{ token: canary }] } },
        provenance: { source: 'fake', meta: { authorization: canary } },
      };
    },
  });

  const text = serializeA11yRecord(toA11yRecord(request, result));
  assert.ok(!text.includes(canary));
});

test('mensagem de exceção externa não é copiada pela política', () => {
  const canary = 'CANARY-error-message';
  const result = sanitizeForDestination(new Error(canary), policy());

  assert.equal(result.blocked, false);
  assert.equal(result.value.message, '[REDACTED]');
  assert.ok(!JSON.stringify(result.value).includes(canary));
});

test('resultado de política nunca é o objeto original', () => {
  const input = { ok: 'x' };
  const result = sanitizeForDestination(input, policy());

  assert.notEqual(result.value, input);
  assert.equal(isSanitizedForDestination(result), true);
});

test('chaves não identificadoras viram placeholder na política', () => {
  const result = sanitizeForDestination({ 'chave com espaços e acentos ç': 'x', ok: 1 }, policy());

  assert.equal(result.blocked, false);
  const keys = Object.keys(result.value);
  assert.ok(keys.includes('field_0'));
  assert.ok(keys.includes('ok'));
});

/* ---------- E. Integridade do contrato ---------- */

test('nenhum cenário produz PASS', async () => {
  const scenarios = [
    await runCore(validRequest({ requestId: 'nc-pass-1' }), { async collect() { return { accessibility: { state: 'unknown' } }; } }),
    await runCore(validRequest({ requestId: 'nc-pass-2' }), { async collect() { return { accessibility: { state: 'not-applicable' }, operationError: { name: 'X' } }; } }),
    await runCore(validRequest({ requestId: 'nc-pass-3' }), { async collect() { throw new Error('x'); } }),
    await runCore({ requestId: 'nc-pass-4' }, { collect: async () => ({}) }),
  ];

  for (const result of scenarios) assert.notEqual(result.executionStatus, 'PASS');
});

test('registro é determinístico e não muta as entradas', async () => {
  const request = validRequest({ requestId: 'nc-det' });
  const result = await runCore(request, {
    async collect() { return { accessibility: { state: 'unknown' }, provenance: { source: 'fake' } }; },
  });
  const requestSnapshot = JSON.stringify(request);
  const resultSnapshot = JSON.stringify(result);

  const first = serializeA11yRecord(toA11yRecord(request, result));
  const second = serializeA11yRecord(toA11yRecord(request, result));

  assert.equal(first, second);
  assert.equal(JSON.stringify(request), requestSnapshot);
  assert.equal(JSON.stringify(result), resultSnapshot);
});

test('sanitização de política é idempotente sobre o valor', () => {
  const once = sanitizeForDestination({ a: { b: 'texto' }, list: [1, 2] }, policy());
  const twice = sanitizeForDestination(once.value, policy());

  assert.equal(twice.blocked, false);
  assert.deepEqual(twice.value, once.value);
});

test('aprovação selada não pode ser forjada por cópia', () => {
  const sanitized = sanitizeForDestination({ requestId: 'req_0123456789abcdefabcd' }, {
    capability: 'collectAccessibility',
    purpose: 'record',
    destination: 'local-private',
    classification: 'C1',
    policyVersion: 'b6/1',
  });
  const authorization = {
    policyVersion: 'b6/1',
    destination: 'local-private',
    capability: 'collectAccessibility',
    purpose: 'record',
    classification: 'C1',
    artifactDigest: `sha256:${crypto.createHash('sha256').update(JSON.stringify(sanitized.value)).digest('hex')}`,
    expiresAt: '2099-01-01T00:00:00Z',
    reviewer: { id: 'reviewer-1', role: 'reviewer', opinion: 'approved', reviewedAt: '2026-12-08T12:00:00Z' },
    owner: { id: 'owner-1', role: 'owner', decision: 'approved', decidedAt: '2026-12-08T12:10:00Z' },
  };
  const approval = evaluatePublication({
    artifact: sanitized.value,
    sanitized,
    classification: 'C1',
    destination: 'local-private',
    capability: 'collectAccessibility',
    authorization,
    policyVersion: 'b6/1',
    purpose: 'record',
  });

  assert.equal(isPublicationApproved(approval), true);
  assert.equal(isPublicationApproved({ ...approval }), false);
  assert.equal(isPublicationApproved({ allowed: true, reason: null }), false);
  assert.equal(Object.isFrozen(approval), true);
});

test('autorização emitida para outro destino é recusada', () => {
  const destination = 'local-private';
  const sanitized = sanitizeForDestination({ requestId: 'req_0123456789abcdefabcd' }, {
    capability: 'collectAccessibility',
    purpose: 'record',
    destination,
    classification: 'C1',
    policyVersion: 'b6/1',
  });
  const authorization = {
    policyVersion: 'b6/1',
    destination,
    capability: 'collectAccessibility',
    purpose: 'record',
    classification: 'C1',
    artifactDigest: `sha256:${crypto.createHash('sha256').update(JSON.stringify(sanitized.value)).digest('hex')}`,
    expiresAt: '2099-01-01T00:00:00Z',
    reviewer: { id: 'reviewer-1', role: 'reviewer', opinion: 'approved', reviewedAt: '2026-12-08T12:00:00Z' },
    owner: { id: 'owner-1', role: 'owner', decision: 'approved', decidedAt: '2026-12-08T12:10:00Z' },
  };
  const gate = { sanitized, classification: 'C1', destination, capability: 'collectAccessibility', authorization, policyVersion: 'b6/1', purpose: 'record' };

  assert.equal(isPublicationApproved(evaluatePublication({ ...gate, artifact: sanitized.value })), true);
  const denied = evaluatePublication({
    ...gate,
    artifact: sanitized.value,
    authorization: { ...authorization, destination: 'public' },
  });
  assert.equal(denied.allowed, false);
  assert.equal(denied.reason, 'not_authorized');
});

test('C02 requestId é pseudonimizado e nunca confiado pela aparência', () => {
  const first = pseudonymizeRequestId('raw-request-1');
  assert.match(first, /^req_[0-9a-f]{20}$/);
  assert.equal(pseudonymizeRequestId('raw-request-1'), first);
  assert.equal(pseudonymizeRequestId(first), first);
  const forged = `req_${'0'.repeat(20)}`;
  assert.notEqual(pseudonymizeRequestId(forged), forged);
  const nested = pseudonymizeRequestIds({ requestIds: ['raw-2', 'raw-3'], requestId: 'raw-4' });
  assert.equal(nested.requestIds.every((value) => /^req_/.test(value)), true);
  assert.match(nested.requestId, /^req_/);
});


test('A11Y-04: pseudonymizeRequestIds preserves own __proto__ keys without changing the prototype', () => {
  const input = JSON.parse('{"requestIds":["request-id-12345678"],"__proto__":{"safe":true}}');
  const output = pseudonymizeRequestIds(input);
  assert.equal(Object.getPrototypeOf(output), Object.prototype);
  assert.equal(Object.prototype.hasOwnProperty.call(output, '__proto__'), true);
  assert.deepEqual(output.__proto__, { safe: true });
  assert.equal({}.safe, undefined);
});

test('A11Y-16: textual pseudonymization replaces overlapping request IDs in one pass', () => {
  const shorter = 'overlap-id-12345678';
  const longer = 'prefix-overlap-id-12345678';
  const shortPseudonym = pseudonymizeRequestId(shorter);
  const longPseudonym = pseudonymizeRequestId(longer);
  assert.match(shortPseudonym, /^req_[0-9a-f]{20}$/);
  assert.equal(pseudonymizeRequestIdText(longer), longPseudonym);
  assert.equal(pseudonymizeRequestIdText(`IDs: ${longer} and ${shorter}`), `IDs: ${longPseudonym} and ${shortPseudonym}`);
});


test('A11Y-04: deep textual pseudonymization preserves an own __proto__ key safely', () => {
  const { pseudonymizeRequestIdTextDeep } = require('../core/shared.cjs');
  const input = JSON.parse('{"message":"safe","__proto__":{"polluted":true}}');
  const output = pseudonymizeRequestIdTextDeep(input);
  assert.equal(Object.getPrototypeOf(output), Object.prototype);
  assert.equal(Object.prototype.hasOwnProperty.call(output, '__proto__'), true);
  assert.deepEqual(output.__proto__, { polluted: true });
  assert.equal({}.polluted, undefined);
});
