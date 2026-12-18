'use strict';

/* C.O.D.E. CDP — testes da sessão QA sem navegador. */

const test = require('node:test');
const assert = require('node:assert/strict');
const qa = require('../core/qa-session.cjs');

test('generateIdentity gera e-mail QA único e senha não trivial', () => {
  const a = qa.generateIdentity();
  const b = qa.generateIdentity();
  assert.match(a.email, /^code-qa-termux-[a-z0-9]+-[0-9a-f]{6}@livrocaixa\.test$/);
  assert.notEqual(a.email, b.email);
  assert.ok(a.password.length >= 12);
  assert.notEqual(a.password, b.password);
});

test('maskEmail não expõe o local completo', () => {
  assert.equal(qa.maskEmail('code-qa-termux-abc@livrocaixa.test'), 'code-qa-***@livrocaixa.test');
  assert.equal(qa.maskEmail('sem-arroba'), '***');
  assert.equal(qa.maskEmail(''), '***');
});

test('cleanup recusa e-mail que não é QA', async () => {
  const r = await qa.cleanup({ email: 'pessoa@exemplo.com', password: 'x', createdByCode: true });
  assert.equal(r.firestore, 'SKIP');
  assert.equal(r.auth, 'SKIP');
  assert.match(r.notes[0], /não é QA/);
});
