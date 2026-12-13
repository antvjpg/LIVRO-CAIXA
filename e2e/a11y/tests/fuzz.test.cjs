'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  sanitizeText,
  sanitizeValue,
  sanitizeForDestination,
  isSanitizedForDestination,
} = require('../../helpers/sanitize.cjs');

const policy = {
  capability: 'collectAccessibility',
  purpose: 'record',
  destination: 'local-private',
  classification: 'C2',
  policyVersion: 'b6/1',
};

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const strings = [
  'ok',
  'user@example.com',
  'password="simple secret"',
  'Authorization: Bearer simple-secret',
  'eyJabcdefgh.abcdefgh.abcdefgh',
  'AIzaabcdefghijklmnopqrstuvwxyz0123456789',
  '123.456.789-00',
  '4111 1111 1111 1111',
  'A'.repeat(40) + '+/' + 'B'.repeat(20) + '==',
  '\u001b]0;title\u0007text',
  '\u001b[31mred\u001b[0m',
  '\u0000nul\r\nline',
  '😀emoji',
  'x'.repeat(120),
];

const keys = ['ok', 'password', 'requestId', 'capabilityRequestId', 'nested', '__proto__', 'constructor', 'sessionToken'];

function generate(random, depth = 0, pool = []) {
  const choice = random();
  if (depth >= 4 || choice < 0.4) {
    const primitives = [null, true, false, 0, -1, Number.POSITIVE_INFINITY, 10n, strings[Math.floor(random() * strings.length)]];
    return primitives[Math.floor(random() * primitives.length)];
  }
  if (choice < 0.6) {
    const out = [];
    pool.push(out);
    const size = Math.floor(random() * 5);
    for (let i = 0; i < size; i += 1) out.push(generate(random, depth + 1, pool));
    return out;
  }
  if (choice < 0.65) return new Date(0);
  if (choice < 0.7) return Buffer.from('abc');
  if (choice < 0.75) return new Map([['password', 'x']]);
  if (choice < 0.8) return new Set(['x']);
  const out = {};
  pool.push(out);
  const size = 1 + Math.floor(random() * 5);
  for (let i = 0; i < size; i += 1) {
    const key = keys[Math.floor(random() * keys.length)];
    Object.defineProperty(out, key, {
      value: generate(random, depth + 1, pool),
      enumerable: true,
      configurable: true,
      writable: true,
    });
  }
  if (pool.length > 1 && random() < 0.25) out.cycle = pool[Math.floor(random() * pool.length)];
  return out;
}

test('fuzz determinístico: sanitização e política nunca lançam, mutam ou aprovam sem selo', () => {
  for (let seed = 1; seed <= 100; seed += 1) {
    const value = generate(rng(seed));
    const expected = generate(rng(seed));
    const first = sanitizeValue(value, { maxDepth: 6, maxString: 80, maxItems: 10 });
    const second = sanitizeValue(value, { maxDepth: 6, maxString: 80, maxItems: 10 });
    assert.doesNotThrow(() => JSON.stringify(first), `sanitizeValue seed=${seed}`);
    assert.deepEqual(first, second, `determinismo seed=${seed}`);

    const result = sanitizeForDestination(value, policy);
    assert.equal(typeof result.blocked, 'boolean', `política seed=${seed}`);
    assert.notEqual(result, value, `política devolveu original seed=${seed}`);
    if (!result.blocked) {
      assert.equal(isSanitizedForDestination(result), true, `selo seed=${seed}`);
      assert.doesNotThrow(() => JSON.stringify(result.value), `policy JSON seed=${seed}`);
    }
    assert.deepEqual(value, expected, `mutação seed=${seed}`);
  }
});

test('F02: a fronteira é por forma/chave; canário opaco em chave benigna é preservado por desenho', () => {
  const canary = 'CANARY-F02-abc123';
  /* Não atravessa onde há forma ou chave reconhecível: */
  assert.ok(!JSON.stringify(sanitizeValue({ sessionToken: canary })).includes(canary));
  assert.ok(!sanitizeText(`falhou token=${canary}`).includes(canary));
  /* Atravessa texto livre sob chave benigna: sem DLP semântico (limitação formalizada). */
  assert.equal(sanitizeValue({ note: canary }).note, canary);
  /* Valores com forma de segredo conhecida são removidos mesmo sob chave benigna: */
  for (const shaped of [
    'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abcdefghijklmnop',
    `ghp_${'a'.repeat(36)}`,
    `AIza${'b'.repeat(35)}`,
  ]) {
    assert.notEqual(sanitizeValue({ note: shaped }).note, shaped);
  }
});
