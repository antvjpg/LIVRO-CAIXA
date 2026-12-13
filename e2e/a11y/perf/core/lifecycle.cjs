'use strict';

/* C.O.D.E. PERF Alpha-01 — máquina de estados do PERF.
 *
 * Não integrada ao Core (decisão de 13/12/2026): `core/core.cjs` não a importa;
 * integrá-la mudaria o contrato de resultado e depende de aprovação humana.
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

/* Acesso seguro à tabela: estados que colidem com Object.prototype
 * (toString, constructor, ...) não são estados válidos. */
function allowedNext(state) {
  return typeof state === 'string' && Object.hasOwn(ALLOWED_TRANSITIONS, state)
    ? ALLOWED_TRANSITIONS[state]
    : null;
}

function assertLifecycle(lifecycle) {
  if (!lifecycle || typeof lifecycle !== 'object' || allowedNext(lifecycle.state) === null) {
    throw new LifecycleError('invalid_lifecycle', 'lifecycle is not a valid state object');
  }
}

function isTerminal(lifecycle) {
  assertLifecycle(lifecycle);
  return TERMINAL_STATES.includes(lifecycle.state);
}

function createLifecycle() {
  return Object.freeze({ state: 'received', history: Object.freeze([]), cancellation: null });
}

function transition(lifecycle, next, { reason = null } = {}) {
  assertLifecycle(lifecycle);
  if (!allowedNext(lifecycle.state).includes(next)) {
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
  assertLifecycle(lifecycle);
  if (TERMINAL_STATES.includes(lifecycle.state)) {
    throw new LifecycleError('already_terminal', 'cannot request cancellation after a terminal state');
  }
  /* Um pedido que nunca poderia ser confirmado (a tabela não permite cancelled
   * a partir deste estado) é recusado em vez de aceito em silêncio. */
  if (!allowedNext(lifecycle.state).includes('cancelled')) {
    throw new LifecycleError('cannot_cancel', `cancellation is not allowed from ${lifecycle.state}`);
  }
  /* Pedido repetido é idempotente. */
  if (lifecycle.cancellation && lifecycle.cancellation.requested === true) return lifecycle;
  return Object.freeze({
    ...lifecycle,
    cancellation: Object.freeze({ requested: true, confirmed: false, interruption: null }),
  });
}

function confirmCancellation(lifecycle) {
  assertLifecycle(lifecycle);
  if (TERMINAL_STATES.includes(lifecycle.state)) {
    throw new LifecycleError('already_terminal', 'cannot confirm cancellation in a terminal state');
  }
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
