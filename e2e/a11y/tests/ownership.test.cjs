'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  OwnershipError,
  createOwnership,
  proposeHandoff,
  acceptHandoff,
  rejectHandoff,
  release,
} = require('../core/ownership.cjs');

const playwright = { type: 'playwright', id: 'fixture-page' };
const c4 = { type: 'c4', id: 'cdp-lifecycle' };

test('ownership is exclusive and immutable after creation', () => {
  const own = createOwnership({ resource: 'page:main', owner: playwright });
  assert.equal(own.state, 'OWNED');
  assert.deepEqual(own.owner, playwright);
  assert.ok(Object.isFrozen(own));
  assert.throws(() => { own.owner = c4; }, TypeError);
});

test('use does not transfer ownership', () => {
  const own = createOwnership({ resource: 'page:main', owner: playwright });
  const proposed = proposeHandoff(own, { to: c4, evidenceRef: 'ev-1' });

  assert.equal(proposed.state, 'HANDOFF_PROPOSED');
  assert.deepEqual(proposed.owner, playwright, 'current owner remains until acceptance');
  assert.equal(proposed.handoff.state, 'PROPOSED');
  assert.deepEqual(own.owner, playwright, 'original object is not mutated');
});

test('acceptance by the target transfers ownership once', () => {
  const proposed = proposeHandoff(createOwnership({ resource: 'page:main', owner: playwright }), { to: c4, evidenceRef: 'ev-1' });
  const accepted = acceptHandoff(proposed, { by: c4 });

  assert.equal(accepted.state, 'OWNED');
  assert.deepEqual(accepted.owner, c4);
  assert.equal(accepted.handoff.state, 'ACCEPTED');
  assert.throws(() => acceptHandoff(accepted, { by: playwright }), (e) => e instanceof OwnershipError && e.code === 'invalid_state');
});

test('acceptance by a non-target is refused and keeps the original owner', () => {
  const proposed = proposeHandoff(createOwnership({ resource: 'page:main', owner: playwright }), { to: c4, evidenceRef: 'ev-1' });

  assert.throws(() => acceptHandoff(proposed, { by: playwright }), (e) => e.code === 'not_target_owner');
  assert.deepEqual(proposed.owner, playwright);
});

test('rejected handoff returns to the original owner', () => {
  const proposed = proposeHandoff(createOwnership({ resource: 'page:main', owner: playwright }), { to: c4, evidenceRef: 'ev-1' });
  const rejected = rejectHandoff(proposed, { by: c4 });

  assert.equal(rejected.state, 'OWNED');
  assert.deepEqual(rejected.owner, playwright);
  assert.equal(rejected.handoff.state, 'REJECTED');
});

test('only the effective owner releases, and only with confirmation', () => {
  const own = createOwnership({ resource: 'lock:run', owner: playwright });

  assert.throws(() => release(own, { by: c4, confirmationRef: 'c-1' }), (e) => e.code === 'not_owner');
  assert.throws(() => release(own, { by: playwright }), (e) => e.code === 'missing_confirmation');

  const released = release(own, { by: playwright, confirmationRef: 'c-1' });
  assert.equal(released.state, 'RELEASED');
  assert.deepEqual(released.release, { by: playwright, confirmationRef: 'c-1' });
  assert.throws(() => release(released, { by: playwright, confirmationRef: 'c-2' }), (e) => e.code === 'invalid_state');
});

test('invalid references and actors are refused', () => {
  assert.throws(() => createOwnership({ resource: '', owner: playwright }), (e) => e.code === 'invalid_resource');
  assert.throws(() => createOwnership({ resource: 'page:main', owner: { type: 'x' } }), (e) => e.code === 'invalid_actor');
  const own = createOwnership({ resource: 'page:main', owner: playwright });
  assert.throws(() => proposeHandoff(own, { to: c4 }), (e) => e.code === 'missing_evidence');
  assert.throws(() => proposeHandoff(own, { to: playwright, evidenceRef: 'e' }), (e) => e.code === 'same_owner');
});

test('ownership states never produce PASS', () => {
  const states = [];
  let own = createOwnership({ resource: 'r', owner: playwright });
  states.push(own.state);
  own = proposeHandoff(own, { to: c4, evidenceRef: 'e' });
  states.push(own.state);
  own = acceptHandoff(own, { by: c4 });
  states.push(own.state);
  own = release(own, { by: c4, confirmationRef: 'c' });
  states.push(own.state);

  assert.deepEqual(states, ['OWNED', 'HANDOFF_PROPOSED', 'OWNED', 'RELEASED']);
  assert.ok(states.every((state) => state !== 'PASS'));
});
