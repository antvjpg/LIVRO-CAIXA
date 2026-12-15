'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  LIFECYCLE_STATES,
  LifecycleError,
  createLifecycle,
  transition,
  requestCancellation,
  confirmCancellation,
  isTerminal,
} = require('../core/lifecycle.cjs');

test('happy path reaches completed with an ordered history', () => {
  let lc = createLifecycle();
  for (const next of ['validating', 'ready', 'collecting', 'finishing', 'completed']) {
    lc = transition(lc, next);
  }

  assert.equal(lc.state, 'completed');
  assert.equal(isTerminal(lc), true);
  assert.deepEqual(lc.history.map((e) => e.to), ['validating', 'ready', 'collecting', 'finishing', 'completed']);
  assert.ok(Object.isFrozen(lc));
});

test('partial collection path is explicit', () => {
  let lc = createLifecycle();
  for (const next of ['validating', 'ready', 'collecting', 'collecting-partial', 'finishing', 'incomplete']) {
    lc = transition(lc, next);
  }
  assert.equal(lc.state, 'incomplete');
  assert.equal(isTerminal(lc), true);
});

test('invalid and out-of-order transitions are refused', () => {
  const lc = createLifecycle();
  assert.throws(() => transition(lc, 'completed'), (e) => e instanceof LifecycleError && e.code === 'invalid_transition');
  const ready = transition(transition(lc, 'validating'), 'ready');
  assert.throws(() => transition(ready, 'completed'), (e) => e.code === 'invalid_transition');
});

test('terminal states cannot transition again', () => {
  const rejected = transition(createLifecycle(), 'cancelled');
  assert.throws(() => transition(rejected, 'validating'), (e) => e.code === 'invalid_transition');
});

test('requesting cancellation does not interrupt; confirmation does', () => {
  let lc = transition(transition(createLifecycle(), 'validating'), 'ready');
  lc = transition(lc, 'collecting');
  const requested = requestCancellation(lc);

  assert.equal(requested.state, 'collecting', 'request alone does not change the state');
  assert.deepEqual(requested.cancellation, { requested: true, confirmed: false, interruption: null });

  const confirmed = confirmCancellation(requested);
  assert.equal(confirmed.state, 'cancelled');
  assert.deepEqual(confirmed.cancellation, { requested: true, confirmed: true, interruption: 'NOT VERIFIED' });
  assert.equal(isTerminal(confirmed), true);
});

test('cancellation cannot be confirmed without a request', () => {
  assert.throws(() => confirmCancellation(createLifecycle()), (e) => e.code === 'not_requested');
});

test('cancellation cannot be requested after a terminal state', () => {
  const failed = transition(transition(transition(createLifecycle(), 'validating'), 'ready'), 'collecting');
  const terminal = transition(failed, 'failed');
  assert.throws(() => requestCancellation(terminal), (e) => e.code === 'already_terminal');
});

test('independent invocations do not share lifecycle state', () => {
  const a = transition(createLifecycle(), 'validating');
  const b = createLifecycle();
  assert.equal(a.state, 'validating');
  assert.equal(b.state, 'received');
  assert.equal(b.history.length, 0);
});

test('lifecycle states never include PASS', () => {
  assert.ok(LIFECYCLE_STATES.every((state) => state !== 'PASS'));
  const completed = transition(transition(transition(transition(transition(createLifecycle(), 'validating'), 'ready'), 'collecting'), 'finishing'), 'completed');
  assert.notEqual(completed.state, 'PASS');
});


test('A11Y-09: lifecycle rejects null, primitives and inherited states with invalid_lifecycle', () => {
  for (const value of [null, undefined, false, 0, 'received', [], {}]) {
    assert.throws(() => isTerminal(value), (error) => error instanceof LifecycleError && error.code === 'invalid_lifecycle');
    assert.throws(() => transition(value, 'validating'), (error) => error instanceof LifecycleError && error.code === 'invalid_lifecycle');
    assert.throws(() => requestCancellation(value), (error) => error instanceof LifecycleError && error.code === 'invalid_lifecycle');
    assert.throws(() => confirmCancellation(value), (error) => error instanceof LifecycleError && error.code === 'invalid_lifecycle');
  }
  const inherited = Object.assign(Object.create({ state: 'received' }), { history: [], cancellation: null });
  assert.throws(() => transition(inherited, 'validating'), (error) => error.code === 'invalid_lifecycle');
  assert.throws(() => isTerminal({ state: 'toString', history: [], cancellation: null }), (error) => error.code === 'invalid_lifecycle');
});
