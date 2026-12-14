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

function invalidLifecycle(detail) {
  return new LifecycleError('invalid_lifecycle', `lifecycle is not a valid state object: ${detail}`);
}

function isPlainRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function ownValue(record, key) {
  return Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;
}

function assertHistory(history, currentState) {
  if (!Array.isArray(history)) throw invalidLifecycle('history must be an array');
  let expectedFrom = 'received';
  for (const entry of history) {
    if (!isPlainRecord(entry)) throw invalidLifecycle('history entries must be objects');
    for (const field of ['from', 'to', 'reason']) {
      if (!Object.prototype.hasOwnProperty.call(entry, field)) {
        throw invalidLifecycle(`history entry is missing ${field}`);
      }
    }
    if (allowedNext(entry.from) === null || allowedNext(entry.to) === null) {
      throw invalidLifecycle('history entry has an unknown state');
    }
    if (entry.from !== expectedFrom) throw invalidLifecycle('history is not a coherent chain from received');
    if (!allowedNext(entry.from).includes(entry.to)) {
      throw invalidLifecycle(`history transition ${entry.from} -> ${entry.to} is not allowed`);
    }
    expectedFrom = entry.to;
  }
  if (history.length === 0 && currentState !== 'received') {
    throw invalidLifecycle('non-received state requires history');
  }
  if (history.length > 0 && expectedFrom !== currentState) {
    throw invalidLifecycle('history does not end at the current state');
  }
}

function assertCancellation(cancellation, state, history) {
  if (cancellation === null) {
    if (state === 'cancelled') {
      const last = history[history.length - 1];
      if (!last || last.to !== 'cancelled') throw invalidLifecycle('cancelled state requires a cancellation history entry');
    }
    return;
  }
  if (!isPlainRecord(cancellation)) throw invalidLifecycle('cancellation must be null or an object');
  for (const field of ['requested', 'confirmed', 'interruption']) {
    if (!Object.prototype.hasOwnProperty.call(cancellation, field)) {
      throw invalidLifecycle(`cancellation is missing ${field}`);
    }
  }
  if (typeof cancellation.requested !== 'boolean' || typeof cancellation.confirmed !== 'boolean') {
    throw invalidLifecycle('cancellation requested/confirmed must be booleans');
  }
  if (cancellation.confirmed && !cancellation.requested) {
    throw invalidLifecycle('confirmed cancellation requires a prior request');
  }
  if (cancellation.confirmed) {
    if (state !== 'cancelled') throw invalidLifecycle('confirmed cancellation requires cancelled state');
    if (cancellation.interruption !== 'NOT VERIFIED') throw invalidLifecycle('confirmed cancellation interruption must be NOT VERIFIED');
  } else if (cancellation.requested) {
    if (state === 'cancelled') throw invalidLifecycle('pending cancellation cannot be in cancelled state');
    if (cancellation.interruption !== null) throw invalidLifecycle('pending cancellation interruption must be null');
  } else {
    throw invalidLifecycle('cancellation object must represent a requested cancellation');
  }
}

function readState(lifecycle) {
  if (!isPlainRecord(lifecycle)) throw invalidLifecycle('lifecycle must be a plain object');
  const state = ownValue(lifecycle, 'state');
  if (typeof state !== 'string' || allowedNext(state) === null) {
    throw invalidLifecycle('state is missing or unknown');
  }
  return state;
}

/* Validação estrutural centralizada. Lê cada campo uma única vez por meio de
 * propriedades próprias e converte falhas de getters/Proxy em LifecycleError;
 * nenhum consumidor acessa history/cancellation antes desta validação. */
function assertLifecycle(lifecycle) {
  let state;
  let history;
  let cancellation;
  try {
    state = readState(lifecycle);
    history = ownValue(lifecycle, 'history');
    cancellation = ownValue(lifecycle, 'cancellation');
    assertHistory(history, state);
    assertCancellation(cancellation, state, history);
  } catch (error) {
    if (error instanceof LifecycleError) throw error;
    throw invalidLifecycle('fields could not be read safely');
  }
  return { state, history, cancellation };
}

function isTerminal(lifecycle) {
  const { state } = assertLifecycle(lifecycle);
  return TERMINAL_STATES.includes(state);
}

function createLifecycle() {
  return Object.freeze({ state: 'received', history: Object.freeze([]), cancellation: null });
}

function transition(lifecycle, next, { reason = null } = {}) {
  const current = assertLifecycle(lifecycle);
  if (!allowedNext(current.state).includes(next)) {
    throw new LifecycleError('invalid_transition', `${current.state} -> ${next} is not allowed`);
  }
  const entry = Object.freeze({ from: current.state, to: next, reason });
  return Object.freeze({
    state: next,
    history: Object.freeze([...current.history, entry]),
    cancellation: current.cancellation,
  });
}

function requestCancellation(lifecycle) {
  const current = assertLifecycle(lifecycle);
  if (TERMINAL_STATES.includes(current.state)) {
    throw new LifecycleError('already_terminal', 'cannot request cancellation after a terminal state');
  }
  /* Um pedido que nunca poderia ser confirmado (a tabela não permite cancelled
   * a partir deste estado) é recusado em vez de aceito em silêncio. */
  if (!allowedNext(current.state).includes('cancelled')) {
    throw new LifecycleError('cannot_cancel', `cancellation is not allowed from ${current.state}`);
  }
  /* Pedido repetido é idempotente. */
  if (current.cancellation && current.cancellation.requested === true) return lifecycle;
  return Object.freeze({
    state: current.state,
    history: current.history,
    cancellation: Object.freeze({ requested: true, confirmed: false, interruption: null }),
  });
}

function confirmCancellation(lifecycle) {
  const current = assertLifecycle(lifecycle);
  if (TERMINAL_STATES.includes(current.state)) {
    throw new LifecycleError('already_terminal', 'cannot confirm cancellation in a terminal state');
  }
  if (!current.cancellation || current.cancellation.requested !== true) {
    throw new LifecycleError('not_requested', 'cancellation was not requested');
  }
  if (current.cancellation.confirmed) {
    throw new LifecycleError('already_confirmed', 'cancellation was already confirmed');
  }
  const cancelled = transition(lifecycle, 'cancelled', { reason: 'cancellation confirmed' });
  return Object.freeze({
    state: cancelled.state,
    history: cancelled.history,
    cancellation: Object.freeze({ requested: true, confirmed: true, interruption: 'NOT VERIFIED' }),
  });
}

module.exports = {
  LIFECYCLE_STATES,
  TERMINAL_STATES,
  ALLOWED_TRANSITIONS,
  LifecycleError,
  assertLifecycle,
  createLifecycle,
  transition,
  requestCancellation,
  confirmCancellation,
  isTerminal,
};
