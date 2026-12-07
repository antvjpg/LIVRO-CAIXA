'use strict';

const { isObject, isNonEmptyString } = require('./shared.cjs');
const { composeErrors } = require('./errors.cjs');

const CLEANUP_STATES = Object.freeze([
  'not-required',
  'pending',
  'attempted',
  'released',
  'failed',
  'unknown',
  'orphaned',
]);

class CleanupError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'CleanupError';
    this.code = code;
  }
}

function assertState(cleanup, allowed) {
  if (!isObject(cleanup) || !allowed.includes(cleanup.state)) {
    throw new CleanupError('invalid_state', `cleanup must be in ${allowed.join('|')}`);
  }
}

function createCleanup({ resource, owner, required = true }) {
  if (!isNonEmptyString(resource)) throw new CleanupError('invalid_resource', 'resource must be a non-empty reference');
  if (!isObject(owner) || !isNonEmptyString(owner.type) || !isNonEmptyString(owner.id)) {
    throw new CleanupError('invalid_owner', 'owner must be { type, id }');
  }
  if (typeof required !== 'boolean') throw new CleanupError('invalid_required', 'required must be boolean');
  return Object.freeze({
    resource,
    owner: Object.freeze({ type: owner.type, id: owner.id }),
    state: required ? 'pending' : 'not-required',
    attempts: 0,
    confirmationRef: null,
    error: null,
    reason: null,
  });
}

function recordAttempt(cleanup) {
  assertState(cleanup, ['pending', 'attempted', 'failed']);
  return Object.freeze({ ...cleanup, state: 'attempted', attempts: cleanup.attempts + 1 });
}

function recordRelease(cleanup, { by, confirmationRef }) {
  assertState(cleanup, ['attempted']);
  if (!isObject(by) || !isNonEmptyString(by.type) || !isNonEmptyString(by.id)) {
    throw new CleanupError('invalid_actor', 'release requires the acting owner as { type, id }');
  }
  if (by.type !== cleanup.owner.type || by.id !== cleanup.owner.id) {
    throw new CleanupError('not_owner', 'only the effective owner can release');
  }
  if (!isNonEmptyString(confirmationRef)) {
    throw new CleanupError('missing_confirmation', 'release requires a verifiable confirmationRef');
  }
  return Object.freeze({ ...cleanup, state: 'released', confirmationRef, releasedBy: cleanup.owner });
}

function recordFailure(cleanup, { error, unknownResult = false }) {
  assertState(cleanup, ['attempted']);
  if (typeof unknownResult !== 'boolean') throw new CleanupError('invalid_unknown_flag', 'unknownResult must be boolean');
  return Object.freeze({ ...cleanup, state: unknownResult ? 'unknown' : 'failed', error: error === undefined ? null : error });
}

function markOrphaned(cleanup, { reason }) {
  assertState(cleanup, ['pending', 'attempted', 'failed', 'unknown']);
  if (!isNonEmptyString(reason)) throw new CleanupError('missing_reason', 'orphaned requires a reason');
  return Object.freeze({ ...cleanup, state: 'orphaned', reason });
}

module.exports = {
  CLEANUP_STATES,
  CleanupError,
  createCleanup,
  recordAttempt,
  recordRelease,
  recordFailure,
  markOrphaned,
  combineErrors: composeErrors,
};
