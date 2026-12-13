'use strict';

/* C.O.D.E. PERF Alpha-01 — lifecycle mínimo do Core.
 *
 * Estados e transições são explícitos e congelados; qualquer transição fora da
 * tabela é erro. Cancelamento nunca é apresentado como interrupção verificada
 * (interruption: 'NOT VERIFIED').
 */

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

function isTerminal(lifecycle) {
  return TERMINAL_STATES.includes(lifecycle.state);
}

function createLifecycle() {
  return Object.freeze({ state: 'received', history: Object.freeze([]), cancellation: null });
}

function transition(lifecycle, next, { reason = null } = {}) {
  if (!lifecycle || !ALLOWED_TRANSITIONS[lifecycle.state]) {
    throw new LifecycleError('invalid_lifecycle', 'lifecycle is not a valid state object');
  }
  if (!ALLOWED_TRANSITIONS[lifecycle.state].includes(next)) {
    throw new LifecycleError('invalid_transition', `${lifecycle.state} -> ${next} is not allowed`);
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
  if (!lifecycle.cancellation || lifecycle.cancellation.requested !== true) {
    throw new LifecycleError('not_requested', 'cancellation was not requested');
  }
  if (lifecycle.cancellation.confirmed) {
    throw new LifecycleError('already_confirmed', 'cancellation was already confirmed');
  }
  const cancelled = transition(lifecycle, 'cancelled', { reason: 'cancellation confirmed' });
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
