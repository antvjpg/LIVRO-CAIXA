'use strict';

const LIFECYCLE_STATES = Object.freeze([
  'received',
  'validating',
  'ready',
  'collecting',
  'collecting-partial',
  'finishing',
  'completed',
  'incomplete',
  'rejected',
  'failed',
  'cancelled',
]);

const TERMINAL_STATES = Object.freeze(['completed', 'incomplete', 'rejected', 'failed', 'cancelled']);

const ALLOWED_TRANSITIONS = Object.freeze({
  received: Object.freeze(['validating', 'cancelled']),
  validating: Object.freeze(['ready', 'rejected', 'cancelled']),
  ready: Object.freeze(['collecting', 'cancelled']),
  collecting: Object.freeze(['collecting-partial', 'finishing', 'failed', 'cancelled']),
  'collecting-partial': Object.freeze(['finishing', 'failed', 'cancelled']),
  finishing: Object.freeze(['completed', 'incomplete']),
  completed: Object.freeze([]),
  incomplete: Object.freeze([]),
  rejected: Object.freeze([]),
  failed: Object.freeze([]),
  cancelled: Object.freeze([]),
});

class LifecycleError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'LifecycleError';
    this.code = code;
  }
}

function assertLifecycle(lifecycle) {
  if (lifecycle === null || typeof lifecycle !== 'object' || Array.isArray(lifecycle)
    || !Object.hasOwn(lifecycle, 'state') || typeof lifecycle.state !== 'string'
    || !Object.hasOwn(ALLOWED_TRANSITIONS, lifecycle.state)
    || !Object.hasOwn(lifecycle, 'history') || !Array.isArray(lifecycle.history)) {
    throw new LifecycleError('invalid_lifecycle', 'lifecycle is not a valid state object');
  }
  return lifecycle;
}

function isTerminal(lifecycle) {
  const current = assertLifecycle(lifecycle);
  return TERMINAL_STATES.includes(current.state);
}

function createLifecycle() {
  return Object.freeze({ state: 'received', history: Object.freeze([]), cancellation: null });
}

function transition(lifecycle, next, { reason = null } = {}) {
  const current = assertLifecycle(lifecycle);
  if (!ALLOWED_TRANSITIONS[current.state].includes(next)) {
    throw new LifecycleError('invalid_transition', `${current.state} -> ${next} is not allowed`);
  }
  const entry = Object.freeze({ from: lifecycle.state, to: next, reason });
  return Object.freeze({
    ...lifecycle,
    state: next,
    history: Object.freeze([...lifecycle.history, entry]),
  });
}

function requestCancellation(lifecycle) {
  if (isTerminal(lifecycle)) {
    throw new LifecycleError('already_terminal', 'cannot request cancellation after a terminal state');
  }
  return Object.freeze({
    ...lifecycle,
    cancellation: Object.freeze({ requested: true, confirmed: false, interruption: null }),
  });
}

function confirmCancellation(lifecycle) {
  const current = assertLifecycle(lifecycle);
  if (!current.cancellation || current.cancellation.requested !== true) {
    throw new LifecycleError('not_requested', 'cancellation was not requested');
  }
  if (current.cancellation.confirmed) {
    throw new LifecycleError('already_confirmed', 'cancellation was already confirmed');
  }
  const cancelled = transition(current, 'cancelled', { reason: 'cancellation confirmed' });
  return Object.freeze({
    ...cancelled,
    cancellation: Object.freeze({ requested: true, confirmed: true, interruption: 'NOT VERIFIED' }),
  });
}

module.exports = {
  LIFECYCLE_STATES,
  TERMINAL_STATES,
  ALLOWED_TRANSITIONS,
  LifecycleError,
  createLifecycle,
  transition,
  requestCancellation,
  confirmCancellation,
  isTerminal,
};
