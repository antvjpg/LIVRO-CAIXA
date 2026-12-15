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

/* Shape estrito (complementar, 13/12/2026): os produtores do módulo emitem
 * objetos literais com protótipo Object.prototype. Protótipo nulo também é
 * aceito porque já é o objeto simples aceito pelo restante do C.O.D.E.; Date,
 * classes e protótipos personalizados não são registros do lifecycle. */
function ownShape(record, allowedKeys, label) {
  let prototype;
  let keys;
  try {
    prototype = Object.getPrototypeOf(record);
    keys = Reflect.ownKeys(record);
  } catch {
    throw invalidLifecycle(`${label} could not be inspected safely`);
  }
  if (prototype !== Object.prototype && prototype !== null) {
    throw invalidLifecycle(`${label} has an incompatible prototype`);
  }
  if (!Array.isArray(keys) || keys.length !== allowedKeys.length) {
    throw invalidLifecycle(`${label} must have exactly the contracted fields`);
  }
  for (const key of keys) {
    if (typeof key !== 'string' || !allowedKeys.includes(key)) {
      throw invalidLifecycle(`${label} has an unauthorized field`);
    }
  }
  const values = {};
  for (const key of allowedKeys) {
    let descriptor;
    try {
      descriptor = Object.getOwnPropertyDescriptor(record, key);
    } catch {
      throw invalidLifecycle(`${label} could not be inspected safely`);
    }
    if (!descriptor || !Object.prototype.hasOwnProperty.call(descriptor, 'value')) {
      throw invalidLifecycle(`${label}.${key} must be a data property`);
    }
    values[key] = descriptor.value;
  }
  return values;
}

function assertHistory(history, currentState) {
  if (!Array.isArray(history)) throw invalidLifecycle('history must be an array');
  let prototype; let keys; let lengthDescriptor;
  try {
    prototype = Object.getPrototypeOf(history);
    keys = Reflect.ownKeys(history);
    lengthDescriptor = Object.getOwnPropertyDescriptor(history, 'length');
  } catch {
    throw invalidLifecycle('history could not be inspected safely');
  }
  if (prototype !== Array.prototype && prototype !== null) {
    throw invalidLifecycle('history has an incompatible prototype');
  }
  if (!lengthDescriptor || !Object.prototype.hasOwnProperty.call(lengthDescriptor, 'value')
    || !Number.isSafeInteger(lengthDescriptor.value) || lengthDescriptor.value < 0) {
    throw invalidLifecycle('history length is invalid');
  }
  const length = lengthDescriptor.value;
  if (!Array.isArray(keys) || keys.length !== length + 1) {
    throw invalidLifecycle('history must have exactly its indexed entries');
  }
  for (const key of keys) {
    if (typeof key !== 'string') throw invalidLifecycle('history has an unauthorized field');
    if (key === 'length') continue;
    const index = Number(key);
    if (!Number.isSafeInteger(index) || String(index) !== key || index < 0 || index >= length) {
      throw invalidLifecycle('history has an unauthorized field');
    }
  }

  const entries = [];
  let expectedFrom = 'received';
  for (let index = 0; index < length; index += 1) {
    let descriptor;
    try {
      descriptor = Object.getOwnPropertyDescriptor(history, String(index));
    } catch {
      throw invalidLifecycle('history could not be inspected safely');
    }
    if (!descriptor || !Object.prototype.hasOwnProperty.call(descriptor, 'value')) {
      throw invalidLifecycle('history entries must be data properties');
    }
    const rawEntry = descriptor.value;
    if (!isPlainRecord(rawEntry)) throw invalidLifecycle('history entries must be objects');
    const entry = ownShape(rawEntry, ['from', 'to', 'reason'], 'history entry');
    if (entry.reason !== null && typeof entry.reason !== 'string') {
      throw invalidLifecycle('history entry reason must be null or a string');
    }
    if (allowedNext(entry.from) === null || allowedNext(entry.to) === null) {
      throw invalidLifecycle('history entry has an unknown state');
    }
    if (entry.from !== expectedFrom) throw invalidLifecycle('history is not a coherent chain from received');
    if (!allowedNext(entry.from).includes(entry.to)) {
      throw invalidLifecycle(`history transition ${entry.from} -> ${entry.to} is not allowed`);
    }
    entries.push(Object.freeze({ from: entry.from, to: entry.to, reason: entry.reason }));
    expectedFrom = entry.to;
  }
  if (length === 0 && currentState !== 'received') {
    throw invalidLifecycle('non-received state requires history');
  }
  if (length > 0 && expectedFrom !== currentState) {
    throw invalidLifecycle('history does not end at the current state');
  }
  return { entries: Object.freeze(entries), lastTo: length > 0 ? expectedFrom : null };
}

function assertCancellation(cancellation, state, lastHistoryTo) {
  if (cancellation === null) {
    if (state === 'cancelled' && lastHistoryTo !== 'cancelled') {
      throw invalidLifecycle('cancelled state requires a cancellation history entry');
    }
    return null;
  }
  if (!isPlainRecord(cancellation)) throw invalidLifecycle('cancellation must be null or an object');
  const value = ownShape(cancellation, ['requested', 'confirmed', 'interruption'], 'cancellation');
  if (typeof value.requested !== 'boolean' || typeof value.confirmed !== 'boolean') {
    throw invalidLifecycle('cancellation requested/confirmed must be booleans');
  }
  if (value.confirmed && !value.requested) {
    throw invalidLifecycle('confirmed cancellation requires a prior request');
  }
  if (value.confirmed) {
    if (state !== 'cancelled') throw invalidLifecycle('confirmed cancellation requires cancelled state');
    if (value.interruption !== 'NOT VERIFIED') throw invalidLifecycle('confirmed cancellation interruption must be NOT VERIFIED');
  } else if (value.requested) {
    if (state === 'cancelled') throw invalidLifecycle('pending cancellation cannot be in cancelled state');
    if (value.interruption !== null) throw invalidLifecycle('pending cancellation interruption must be null');
  } else {
    throw invalidLifecycle('cancellation object must represent a requested cancellation');
  }
  return Object.freeze({
    requested: value.requested,
    confirmed: value.confirmed,
    interruption: value.interruption,
  });
}

/* Validação estrutural centralizada e estrita. Inspeciona protótipo, chaves
 * próprias (inclusive símbolos) e descritores sem invocar accessors; falhas
 * de traps reflexivos viram invalid_lifecycle. Retorna um snapshot imutável
 * (cópias congeladas de history/cancellation) para que mutações posteriores
 * do objeto de entrada não afetem as operações. Um Proxy transparente com a
 * estrutura exata permitida é aceito pelo seu shape observável — JS não tem
 * detecção universal confiável de Proxy e nenhuma garantia falsa é feita. */
function assertLifecycle(lifecycle) {
  let shape;
  let state;
  let history;
  let cancellation;
  try {
    if (!isPlainRecord(lifecycle)) throw invalidLifecycle('lifecycle must be a plain object');
    shape = ownShape(lifecycle, ['state', 'history', 'cancellation'], 'lifecycle');
    state = shape.state;
    if (typeof state !== 'string' || allowedNext(state) === null) {
      throw invalidLifecycle('state is missing or unknown');
    }
    const checkedHistory = assertHistory(shape.history, state);
    history = checkedHistory.entries;
    cancellation = assertCancellation(shape.cancellation, state, checkedHistory.lastTo);
  } catch (error) {
    if (error instanceof LifecycleError) throw error;
    throw invalidLifecycle('fields could not be read safely');
  }
  return Object.freeze({ state, history, cancellation });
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
  if (reason !== null && typeof reason !== 'string') {
    throw new LifecycleError('invalid_lifecycle', 'transition reason must be null or a string');
  }
  if (!allowedNext(current.state).includes(next)) {
    const label = typeof next === 'string' ? next : typeof next;
    throw new LifecycleError('invalid_transition', `${current.state} -> ${label} is not allowed`);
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
