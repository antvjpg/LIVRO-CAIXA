/* C.O.D.E. — testes do domínio PinProtection (js/domain/pin-protection.js).
   Executam a IMPLEMENTAÇÃO REAL importada em Node. Sem window, sem localStorage:
   o módulo é puro. Execução: node --test e2e/livro-caixa/oracles/pin-protection.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import * as PP from '../../../js/domain/pin-protection.js';

const ADMIN_HASH = 'a'.repeat(64);

test('classifyPinRecord: raw null = ausência confirmada (não erro)', () => {
  const r = PP.classifyPinRecord(null);
  assert.equal(r.exists, false);
  assert.equal(r.valid, false);
  assert.equal(r.error, 'no_record');
});

test('classifyPinRecord: JSON malformado = registro existente inválido', () => {
  const r = PP.classifyPinRecord('{invalid json');
  assert.equal(r.exists, true);
  assert.equal(r.valid, false);
  assert.equal(r.error, 'parse_error');
});

test('classifyPinRecord: JSON null = registro existente inválido', () => {
  const r = PP.classifyPinRecord('null');
  assert.equal(r.exists, true);
  assert.equal(r.valid, false);
  assert.equal(r.error, 'json_null');
});

test('classifyPinRecord: tipo não-objeto = json_type_invalid', () => {
  const r = PP.classifyPinRecord('123');
  assert.equal(r.exists, true);
  assert.equal(r.valid, false);
  assert.equal(r.error, 'json_type_invalid');
});

test('classifyPinRecord: hash ausente ou curto = hash_missing_or_invalid', () => {
  assert.equal(PP.classifyPinRecord('{}').error, 'hash_missing_or_invalid');
  assert.equal(PP.classifyPinRecord('{"hash":"curto"}').error, 'hash_missing_or_invalid');
  assert.equal(PP.classifyPinRecord('{"hash":123}').error, 'hash_missing_or_invalid');
});

test('classifyPinRecord: hash de 64 chars = válido', () => {
  const r = PP.classifyPinRecord(JSON.stringify({ hash: ADMIN_HASH }));
  assert.equal(r.exists, true);
  assert.equal(r.valid, true);
  assert.equal(r.record.hash, ADMIN_HASH);
});

test('evaluateLock: sem registro e lockOnOpen=true → sem bloqueio (não há PIN para exigir)', () => {
  const r = PP.evaluateLock({ recordResult: PP.classifyPinRecord(null), lockOnOpen: true, graceMs: 0, lastPinActivity: 0, now: Date.now() });
  assert.equal(r.locked, false);
  assert.equal(r.pinUnlocked, true);
  assert.equal(r.reason, 'no_record');
});

test('evaluateLock: sem registro e lockOnOpen=false → desbloqueado', () => {
  const r = PP.evaluateLock({ recordResult: PP.classifyPinRecord(null), lockOnOpen: false, graceMs: 0, lastPinActivity: 0, now: Date.now() });
  assert.equal(r.locked, false);
  assert.equal(r.pinUnlocked, true);
});

test('evaluateLock: JSON malformado permanece bloqueado mesmo com lockOnOpen=false', () => {
  const invalid = PP.classifyPinRecord('{invalid json');
  const r = PP.evaluateLock({ recordResult: invalid, lockOnOpen: false, graceMs: 0, lastPinActivity: 0, now: Date.now() });
  assert.equal(r.locked, true);
  assert.equal(r.pinUnlocked, false);
  assert.equal(r.reason, 'invalid_record');
});

test('evaluateLock: registro inválido → fail-closed (bloqueado)', () => {
  const invalid = PP.classifyPinRecord('{"hash":"curto"}');
  const r = PP.evaluateLock({ recordResult: invalid, lockOnOpen: false, graceMs: 0, lastPinActivity: 0, now: Date.now() });
  assert.equal(r.locked, true);
  assert.equal(r.pinUnlocked, false);
  assert.equal(r.reason, 'invalid_record');
});

test('evaluateLock: registro válido, grace zero → bloqueado (needs_unlock)', () => {
  const valid = PP.classifyPinRecord(JSON.stringify({ hash: ADMIN_HASH }));
  const r = PP.evaluateLock({ recordResult: valid, lockOnOpen: true, graceMs: 0, lastPinActivity: 0, now: Date.now() });
  assert.equal(r.locked, true);
  assert.equal(r.reason, 'needs_unlock');
});

test('evaluateLock: dentro do grace period → desbloqueado', () => {
  const valid = PP.classifyPinRecord(JSON.stringify({ hash: ADMIN_HASH }));
  const now = Date.now();
  const r = PP.evaluateLock({ recordResult: valid, lockOnOpen: true, graceMs: 300000, lastPinActivity: now - 1000, now });
  assert.equal(r.locked, false);
  assert.equal(r.reason, 'within_grace_period');
});

test('evaluateLock: fora do grace period → bloqueado', () => {
  const valid = PP.classifyPinRecord(JSON.stringify({ hash: ADMIN_HASH }));
  const now = Date.now();
  const r = PP.evaluateLock({ recordResult: valid, lockOnOpen: true, graceMs: 300000, lastPinActivity: now - 301000, now });
  assert.equal(r.locked, true);
});

test('evaluateLock: timestamp ausente/zero → bloqueado mesmo com grace', () => {
  const valid = PP.classifyPinRecord(JSON.stringify({ hash: ADMIN_HASH }));
  const now = Date.now();
  const r = PP.evaluateLock({ recordResult: valid, lockOnOpen: true, graceMs: 300000, lastPinActivity: 0, now });
  assert.equal(r.locked, true);
});

test('evaluateLock: grace negativo/zero da PIN×correção indevida não aplica', () => {
  const valid = PP.classifyPinRecord(JSON.stringify({ hash: ADMIN_HASH }));
  const now = Date.now();
  const r = PP.evaluateLock({ recordResult: valid, lockOnOpen: true, graceMs: -5, lastPinActivity: now - 1000, now });
  assert.equal(r.locked, true);
});


test('classifyPinRecord: PBKDF2 válido exige versão, salt, hash e iterações', () => {
  const record = { version: 2, algorithm: 'PBKDF2-SHA256', iterations: 600000, salt: 'b'.repeat(32), hash: 'a'.repeat(64) };
  const result = PP.classifyPinRecord(JSON.stringify(record));
  assert.equal(result.valid, true);
  assert.equal(result.format, 'pbkdf2');
  assert.equal(PP.classifyPinRecord(JSON.stringify({ ...record, iterations: 999 })).valid, false);
  assert.equal(PP.classifyPinRecord(JSON.stringify({ ...record, salt: 'curto' })).valid, false);
});

test('createPinRecord: gera salt aleatório e metadados PBKDF2', async () => {
  const first = await PP.createPinRecord('1234', { crypto: webcrypto, iterations: 100000 });
  const second = await PP.createPinRecord('1234', { crypto: webcrypto, iterations: 100000 });
  assert.equal(first.version, 2);
  assert.equal(first.algorithm, 'PBKDF2-SHA256');
  assert.equal(first.iterations, 100000);
  assert.match(first.salt, /^[0-9a-f]{32}$/);
  assert.match(first.hash, /^[0-9a-f]{64}$/);
  assert.notEqual(first.salt, second.salt);
  assert.notEqual(first.hash, second.hash);
});

test('verifyPinRecord: PIN correto valida PBKDF2 e incorreto falha', async () => {
  const record = await PP.createPinRecord('4826', { crypto: webcrypto, iterations: 100000 });
  const valid = await PP.verifyPinRecord('4826', record, { crypto: webcrypto });
  const invalid = await PP.verifyPinRecord('4827', record, { crypto: webcrypto });
  assert.equal(valid.valid, true);
  assert.equal(valid.needsRehash, false);
  assert.equal(invalid.valid, false);
});

test('verifyPinRecord: SHA-256 legado migra somente após PIN correto', async () => {
  const digest = await webcrypto.subtle.digest('SHA-256', new TextEncoder().encode('7391'));
  const legacy = { hash: Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join(''), uid: 'user-1' };
  const wrong = await PP.verifyPinRecord('7392', legacy, { crypto: webcrypto });
  assert.equal(wrong.valid, false);
  assert.equal(wrong.needsRehash, false);
  assert.equal(wrong.upgradedRecord, null);

  const correct = await PP.verifyPinRecord('7391', legacy, { crypto: webcrypto });
  assert.equal(correct.valid, true);
  assert.equal(correct.needsRehash, true);
  assert.equal(correct.upgradedRecord.algorithm, 'PBKDF2-SHA256');
  assert.equal(correct.upgradedRecord.iterations, 600000);
  assert.equal(PP.classifyPinRecord(JSON.stringify(correct.upgradedRecord)).valid, true);
  assert.equal((await PP.verifyPinRecord('7391', correct.upgradedRecord, { crypto: webcrypto })).valid, true);
});
