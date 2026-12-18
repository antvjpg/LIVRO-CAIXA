'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CLEANUP_STATES,
  CleanupError,
  createCleanup,
  recordAttempt,
  recordRelease,
  recordFailure,
  markOrphaned,
  combineErrors,
} = require('../core/cleanup.cjs');
const { createOwnership, proposeHandoff } = require('../core/ownership.cjs');

const owner = { type: 'playwright', id: 'fixture-page' };

function owned(resource, ownerValue = owner) {
  return createOwnership({ resource, owner: ownerValue });
}

test('cleanup starts pending or not-required', () => {
  assert.equal(createCleanup({ resource: 'page:main', owner }).state, 'pending');
  assert.equal(createCleanup({ resource: 'page:main', owner, required: false }).state, 'not-required');
  assert.deepEqual(CLEANUP_STATES, ['not-required', 'pending', 'attempted', 'released', 'failed', 'unknown', 'orphaned']);
});

test('calling release is not proof: only attempt then confirmation releases', () => {
  const pending = createCleanup({ resource: 'page:main', owner });
  assert.throws(() => recordRelease(pending, { by: owner, confirmationRef: 'c' }), (e) => e.code === 'invalid_state');

  const attempted = recordAttempt(pending);
  assert.equal(attempted.state, 'attempted');
  assert.equal(attempted.attempts, 1);
  assert.throws(() => recordRelease(attempted, { ownership: owned('page:main') }), (e) => e.code === 'missing_confirmation');
  assert.throws(() => recordRelease(attempted, { ownership: owned('page:main', { type: 'other', id: 'x' }), confirmationRef: 'c' }), (e) => e.code === 'not_owner');
  assert.throws(() => recordRelease(attempted, { ownership: owned('other:resource'), confirmationRef: 'c' }), (e) => e.code === 'resource_mismatch');
  const proposed = proposeHandoff(owned('page:main'), { to: { type: 'c4', id: 'x' }, evidenceRef: 'e' });
  assert.throws(() => recordRelease(attempted, { ownership: proposed, confirmationRef: 'c' }), (e) => e.code === 'invalid_ownership');

  const released = recordRelease(attempted, { ownership: owned('page:main'), confirmationRef: 'c' });
  assert.equal(released.state, 'released');
  assert.equal(released.confirmationRef, 'c');
});

test('unknown result is not released and failed keeps the cleanup error', () => {
  const attempted = recordAttempt(createCleanup({ resource: 'page:main', owner }));
  const unknown = recordFailure(attempted, { error: new Error('timeout'), unknownResult: true });
  const failed = recordFailure(attempted, { error: new Error('boom') });

  assert.equal(unknown.state, 'unknown');
  assert.notEqual(unknown.state, 'released');
  assert.equal(failed.state, 'failed');
  assert.equal(failed.error.message, 'boom');
});

test('orphaned requires a reason and does not authorize removal', () => {
  const attempted = recordAttempt(createCleanup({ resource: 'lock:run', owner }));
  assert.throws(() => markOrphaned(attempted, {}), (e) => e.code === 'missing_reason');

  const orphaned = markOrphaned(attempted, { reason: 'process gone' });
  assert.equal(orphaned.state, 'orphaned');
  assert.equal(orphaned.state === 'released', false);
});

test('attempts are counted and cleanup objects are immutable', () => {
  const first = recordAttempt(createCleanup({ resource: 'page:main', owner }));
  const second = recordAttempt(first);
  assert.equal(second.attempts, 2);
  assert.equal(first.attempts, 1);
  assert.ok(Object.isFrozen(second));
});

test('primary operation error is never replaced by cleanup error', () => {
  const operationError = { name: 'CollectError', message: 'collect failed' };
  const cleanupError = { name: 'CleanupError', message: 'detach failed' };
  const combined = combineErrors({ operationError, cleanupError });

  assert.deepEqual(combined.operationError, operationError);
  assert.deepEqual(combined.cleanupError, cleanupError);
  assert.equal(combined.cleanupWarning, 'CLEANUP_WARNING');
  assert.equal(combined.operationError.message, 'collect failed');
});

test('cleanup error alone yields a warning, not a PASS', () => {
  const combined = combineErrors({ cleanupError: { name: 'CleanupError', message: 'x' } });
  assert.equal(combined.operationError, null);
  assert.equal(combined.cleanupWarning, 'CLEANUP_WARNING');
  assert.notEqual(combined.cleanupWarning, 'PASS');
});

test('no cleanup state is PASS', () => {
  assert.ok(CLEANUP_STATES.every((state) => state !== 'PASS'));
  const released = recordRelease(recordAttempt(createCleanup({ resource: 'r', owner })), { ownership: owned('r'), confirmationRef: 'c' });
  assert.notEqual(released.state, 'PASS');
});

test('invalid inputs are refused', () => {
  assert.throws(() => createCleanup({ resource: '', owner }), (e) => e instanceof CleanupError && e.code === 'invalid_resource');
  assert.throws(() => createCleanup({ resource: 'r', owner: {} }), (e) => e.code === 'invalid_owner');
  assert.throws(() => recordAttempt({ state: 'released', attempts: 1 }), (e) => e.code === 'invalid_state');
});
