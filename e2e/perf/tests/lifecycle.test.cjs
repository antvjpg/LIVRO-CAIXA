'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createLifecycle, transition, requestCancellation, confirmCancellation,
  isTerminal, LifecycleError, ALLOWED_TRANSITIONS,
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
