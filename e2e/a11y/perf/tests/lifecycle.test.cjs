'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createLifecycle, transition, requestCancellation, confirmCancellation,
  isTerminal, LifecycleError, ALLOWED_TRANSITIONS, TERMINAL_STATES, LIFECYCLE_STATES,
} = require('../core/lifecycle.cjs');

test('lifecycle starts at received and is frozen', () => {
  const lifecycle = createLifecycle();

  assert.equal(lifecycle.state, 'received');
  assert.deepEqual(lifecycle.history, []);
  assert.equal(Object.isFrozen(lifecycle), true);
});

test('walks the happy path to completed with history', () => {
  let lifecycle = createLifecycle();
  for (const next of ['validating', 'ready', 'collecting', 'finishing', 'completed']) {
    lifecycle = transition(lifecycle, next);
  }

  assert.equal(lifecycle.state, 'completed');
  assert.equal(lifecycle.history.length, 5);
  assert.equal(isTerminal(lifecycle), true);
});

test('rejects transitions outside the table', () => {
  const lifecycle = createLifecycle();

  assert.throws(() => transition(lifecycle, 'completed'), (error) => error instanceof LifecycleError && error.code === 'invalid_transition');
});

test('terminal states have no transitions', () => {
  assert.deepEqual(ALLOWED_TRANSITIONS.completed, []);
  assert.deepEqual(ALLOWED_TRANSITIONS.failed, []);
});

test('cancellation requires request, then confirms with NOT VERIFIED', () => {
  const requested = requestCancellation(createLifecycle());
  const confirmed = confirmCancellation(requested);

  assert.equal(confirmed.state, 'cancelled');
  assert.equal(confirmed.cancellation.confirmed, true);
  assert.equal(confirmed.cancellation.interruption, 'NOT VERIFIED');
});

test('cancellation cannot be confirmed without a request', () => {
  assert.throws(() => confirmCancellation(createLifecycle()), (error) => error instanceof LifecycleError && error.code === 'not_requested');
});

test('cancellation cannot be requested after a terminal state', () => {
  let lifecycle = createLifecycle();
  lifecycle = transition(lifecycle, 'validating');
  lifecycle = transition(lifecycle, 'rejected');

  assert.throws(() => requestCancellation(lifecycle), (error) => error instanceof LifecycleError && error.code === 'already_terminal');
});

test('P05 interno: cancelamento só é pedido quando a tabela permite', () => {
  const finishing = transition(transition(createLifecycle(), 'validating'), 'ready', {});
  const ready = transition(finishing, 'collecting', {});
  const fin = transition(ready, 'finishing', {});
  assert.throws(() => requestCancellation(fin), (e) => e.code === 'cannot_cancel');
  const pedido = requestCancellation(ready);
  assert.equal(pedido.state, 'collecting');
  assert.equal(requestCancellation(pedido), pedido, 'pedido repetido é idempotente');
});

test('P05 interno: confirmação após terminal natural usa already_terminal', () => {
  let lc = transition(createLifecycle(), 'validating');
  lc = requestCancellation(lc);
  lc = transition(lc, 'ready');
  lc = transition(lc, 'collecting');
  lc = transition(lc, 'finishing');
  lc = transition(lc, 'completed');
  assert.throws(() => confirmCancellation(lc), (e) => e.code === 'already_terminal');
});

test('P05 interno: entradas inválidas e estados herdados são recusados com código', () => {
  for (const fn of [transition, requestCancellation, confirmCancellation, isTerminal]) {
    assert.throws(() => fn(null, 'ready'), (e) => e.code === 'invalid_lifecycle');
  }
  for (const state of ['toString', 'constructor', 'hasOwnProperty']) {
    assert.throws(() => transition({ state, history: [], cancellation: null }, 'ready'), (e) => e.code === 'invalid_lifecycle');
  }
});

test('P05 interno: transição direta para cancelled preserva cancellation null (comportamento declarado)', () => {
  const direto = transition(createLifecycle(), 'cancelled');
  assert.equal(direto.state, 'cancelled');
  assert.equal(direto.cancellation, null);
});

test('P05 interno: todos os terminais bloqueiam novas transições e o caminho partial funciona', () => {
  for (const terminal of TERMINAL_STATES) {
    const lc = { state: terminal, history: Object.freeze([]), cancellation: null };
    assert.throws(() => transition(lc, 'received'), (e) => e.code === 'invalid_transition');
  }
  let lc = transition(createLifecycle(), 'validating');
  lc = transition(lc, 'ready');
  lc = transition(lc, 'collecting');
  lc = transition(lc, 'collecting-partial');
  lc = transition(lc, 'finishing');
  lc = transition(lc, 'incomplete');
  assert.equal(lc.history.map((e) => `${e.from}->${e.to}`).join(','), 'received->validating,validating->ready,ready->collecting,collecting->collecting-partial,collecting-partial->finishing,finishing->incomplete');
  assert.ok(!LIFECYCLE_STATES.includes('PASS'));
});
