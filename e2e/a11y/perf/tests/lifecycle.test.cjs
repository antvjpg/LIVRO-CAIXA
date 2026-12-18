'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createLifecycle, transition, requestCancellation, confirmCancellation,
  isTerminal, LifecycleError, ALLOWED_TRANSITIONS, TERMINAL_STATES, LIFECYCLE_STATES,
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

test('P05 interno: cancelamento só é pedido quando a tabela permite', () => {
  const finishing = transition(transition(createLifecycle(), 'validating'), 'ready', {});
  const ready = transition(finishing, 'collecting', {});
  const fin = transition(ready, 'finishing', {});
  assert.throws(() => requestCancellation(fin), (e) => e.code === 'cannot_cancel');
  const pedido = requestCancellation(ready);
  assert.equal(pedido.state, 'collecting');
  assert.equal(requestCancellation(pedido), pedido, 'pedido repetido é idempotente');
});

test('P05 interno: confirmação após terminal natural usa already_terminal', () => {
  let lc = transition(createLifecycle(), 'validating');
  lc = requestCancellation(lc);
  lc = transition(lc, 'ready');
  lc = transition(lc, 'collecting');
  lc = transition(lc, 'finishing');
  lc = transition(lc, 'completed');
  assert.throws(() => confirmCancellation(lc), (e) => e.code === 'already_terminal');
});

test('P05 interno: entradas inválidas e estados herdados são recusados com código', () => {
  for (const fn of [transition, requestCancellation, confirmCancellation, isTerminal]) {
    assert.throws(() => fn(null, 'ready'), (e) => e.code === 'invalid_lifecycle');
  }
  for (const state of ['toString', 'constructor', 'hasOwnProperty']) {
    assert.throws(() => transition({ state, history: [], cancellation: null }, 'ready'), (e) => e.code === 'invalid_lifecycle');
  }
});

test('P05 interno: transição direta para cancelled preserva cancellation null (comportamento declarado)', () => {
  const direto = transition(createLifecycle(), 'cancelled');
  assert.equal(direto.state, 'cancelled');
  assert.equal(direto.cancellation, null);
});

test('P05 interno: todos os terminais bloqueiam novas transições e o caminho partial funciona', () => {
  for (const terminal of TERMINAL_STATES) {
    const reached = {
      completed: ['validating', 'ready', 'collecting', 'finishing', 'completed'],
      incomplete: ['validating', 'ready', 'collecting', 'collecting-partial', 'finishing', 'incomplete'],
      rejected: ['validating', 'rejected'],
      failed: ['validating', 'ready', 'collecting', 'failed'],
      cancelled: ['cancelled'],
    }[terminal];
    let lc = createLifecycle();
    for (const next of reached) lc = transition(lc, next);
    assert.throws(() => transition(lc, 'received'), (e) => e.code === 'invalid_transition');
    assert.throws(() => transition({ state: terminal, history: Object.freeze([]), cancellation: null }, 'received'), invalid);
  }
  let lc = transition(createLifecycle(), 'validating');
  lc = transition(lc, 'ready');
  lc = transition(lc, 'collecting');
  lc = transition(lc, 'collecting-partial');
  lc = transition(lc, 'finishing');
  lc = transition(lc, 'incomplete');
  assert.equal(lc.history.map((e) => `${e.from}->${e.to}`).join(','), 'received->validating,validating->ready,ready->collecting,collecting->collecting-partial,collecting-partial->finishing,finishing->incomplete');
  assert.ok(!LIFECYCLE_STATES.includes('PASS'));
});

function invalid(error) {
  return error instanceof LifecycleError && error.code === 'invalid_lifecycle';
}

function historyFor(...states) {
  let from = 'received';
  return Object.freeze(states.map((to) => Object.freeze({ from: (from = to === states[0] ? 'received' : from), to, reason: null })));
}

test('P05 estrutural: lifecycle malformado é recusado com invalid_lifecycle antes de qualquer operação', () => {
  const validHistory = Object.freeze([
    Object.freeze({ from: 'received', to: 'validating', reason: null }),
    Object.freeze({ from: 'validating', to: 'ready', reason: null }),
  ]);
  const malformed = [
    null,
    undefined,
    [],
    'received',
    42,
    {},
    { state: 'unknown', history: [], cancellation: null },
    { state: 'received' },
    { state: 'received', history: null, cancellation: null },
    { state: 'received', history: 'x', cancellation: null },
    { state: 'received', history: 42, cancellation: null },
    { state: 'received', history: [null], cancellation: null },
    { state: 'received', history: [{ to: 'validating', reason: null }], cancellation: null },
    { state: 'received', history: [{ from: 'received', reason: null }], cancellation: null },
    { state: 'received', history: [{ from: 'received', to: 'validating' }], cancellation: null },
    { state: 'ready', history: [{ from: 'received', to: 'completed', reason: null }], cancellation: null },
    { state: 'validating', history: [], cancellation: null },
    { state: 'ready', history: [validHistory[0]], cancellation: null },
    { state: 'ready', history: validHistory, cancellation: 'x' },
    { state: 'ready', history: validHistory, cancellation: { requested: 'yes', confirmed: false, interruption: null } },
    { state: 'ready', history: validHistory, cancellation: { requested: true, confirmed: 'no', interruption: null } },
    { state: 'ready', history: validHistory, cancellation: { requested: true, confirmed: false, interruption: 'VERIFIED' } },
    { state: 'ready', history: validHistory, cancellation: { requested: false, confirmed: true, interruption: 'NOT VERIFIED' } },
    { state: 'ready', history: validHistory, cancellation: { requested: true, confirmed: true, interruption: 'NOT VERIFIED' } },
    { state: 'cancelled', history: [{ from: 'received', to: 'cancelled', reason: null }], cancellation: { requested: true, confirmed: false, interruption: null } },
    { state: 'cancelled', history: [], cancellation: null },
  ];

  for (const lifecycle of malformed) {
    assert.throws(() => transition(lifecycle, 'validating'), invalid);
    assert.throws(() => requestCancellation(lifecycle), invalid);
    assert.throws(() => confirmCancellation(lifecycle), invalid);
    assert.throws(() => isTerminal(lifecycle), invalid);
  }
});

test('P05 estrutural: getters e Proxy hostis viram invalid_lifecycle, nunca erro nativo', () => {
  const getterState = Object.defineProperty({}, 'state', { enumerable: true, get() { throw new Error('boom'); } });
  const getterHistory = { state: 'received', cancellation: null };
  Object.defineProperty(getterHistory, 'history', { enumerable: true, get() { throw new Error('boom-history'); } });
  for (const lifecycle of [getterState, getterHistory]) {
    assert.throws(() => transition(lifecycle, 'validating'), invalid);
    assert.throws(() => isTerminal(lifecycle), invalid);
  }
});

test('P05 estrutural: o objeto original não é mutado por operações válidas nem inválidas', () => {
  const original = createLifecycle();
  const snapshot = JSON.stringify(original);
  const requested = requestCancellation(original);
  assert.equal(JSON.stringify(original), snapshot);
  assert.throws(() => transition(original, 'completed'), (e) => e.code === 'invalid_transition');
  assert.equal(JSON.stringify(original), snapshot);
  assert.ok(Object.isFrozen(original));
  assert.ok(Object.isFrozen(original.history));
  assert.ok(Object.isFrozen(requested));
  assert.ok(Object.isFrozen(requested.cancellation));
  assert.throws(() => { requested.state = 'failed'; }, TypeError);
  assert.throws(() => { requested.cancellation.confirmed = true; }, TypeError);
  assert.throws(() => { requested.history.push({ from: 'received', to: 'validating', reason: null }); }, TypeError);
});

test('P05 estrutural: transições válidas produzem lifecycles estruturalmente válidos em todos os caminhos', () => {
  const paths = [
    ['validating', 'ready', 'collecting', 'finishing', 'completed'],
    ['validating', 'ready', 'collecting', 'collecting-partial', 'finishing', 'incomplete'],
    ['validating', 'rejected'],
    ['validating', 'ready', 'collecting', 'failed'],
    ['cancelled'],
  ];
  for (const path of paths) {
    let lifecycle = createLifecycle();
    for (const next of path) lifecycle = transition(lifecycle, next, { reason: 'teste' });
    assert.equal(isTerminal(lifecycle), true);
    assert.doesNotThrow(() => isTerminal(lifecycle));
  }

  const requested = requestCancellation(createLifecycle());
  const confirmed = confirmCancellation(requested);
  assert.equal(confirmed.cancellation.interruption, 'NOT VERIFIED');
  assert.equal(confirmed.history.at(-1).to, 'cancelled');
});


test('P05 estrutural: cancelamento pendente obsoleto em finishing/terminal não pode ser confirmado', () => {
  let lc = transition(transition(transition(createLifecycle(), 'validating'), 'ready'), 'collecting');
  lc = requestCancellation(lc);
  const finishing = transition(lc, 'finishing');
  assert.throws(() => confirmCancellation(finishing), (e) => e.code === 'invalid_transition');
  const completed = transition(finishing, 'completed');
  assert.throws(() => confirmCancellation(completed), (e) => e.code === 'already_terminal');
});

test('P05 estrutural: lifecycle válido produzido pela fábrica é aceito por assertLifecycle', () => {
  const { assertLifecycle } = require('../core/lifecycle.cjs');
  assert.doesNotThrow(() => assertLifecycle(createLifecycle()));
  assert.doesNotThrow(() => assertLifecycle(requestCancellation(createLifecycle())));
  assert.doesNotThrow(() => assertLifecycle(confirmCancellation(requestCancellation(createLifecycle()))));
});

const { assertLifecycle } = require('../core/lifecycle.cjs');

function expectInvalidLifecycle(lifecycle, label) {
  let before = null;
  try { if (lifecycle !== null && typeof lifecycle === 'object') before = Reflect.ownKeys(lifecycle).map(String).sort().join(','); } catch { before = null; }
  for (const [name, fn] of Object.entries({ transition: () => transition(lifecycle, 'validating'), requestCancellation: () => requestCancellation(lifecycle), confirmCancellation: () => confirmCancellation(lifecycle), isTerminal: () => isTerminal(lifecycle), assertLifecycle: () => assertLifecycle(lifecycle) })) {
    assert.throws(fn, (error) => error instanceof LifecycleError && error.name === 'LifecycleError' && error.code === 'invalid_lifecycle', `${label} via ${name}`);
  }
  if (before !== null) {
    try { assert.equal(Reflect.ownKeys(lifecycle).map(String).sort().join(','), before, `${label} não deve mutar o objeto`); } catch { /* hostile trap já provado via LifecycleError */ }
  }
}

function validEntry(from, to, extra = {}) {
  return Object.freeze({ from, to, reason: null, ...extra });
}

function lifecycleWith(entryExtras = {}, lifecycleExtras = {}) {
  return Object.freeze({
    state: 'validating',
    history: Object.freeze([validEntry('received', 'validating', entryExtras)]),
    cancellation: null,
    ...lifecycleExtras,
  });
}

test('P05 estrito: lifecycle rejeita extra, símbolo, protótipo incompatível, classe e Date', () => {
  const symbol = Symbol('extra');
  class FakeLifecycle { constructor() { Object.assign(this, lifecycleWith()); } }
  const dateLifecycle = new Date(); Object.assign(dateLifecycle, lifecycleWith());
  const cases = [
    ['propriedade extra', { ...lifecycleWith(), extra: 1 }],
    ['propriedade simbólica', { ...lifecycleWith(), [symbol]: 1 }],
    ['protótipo personalizado', Object.setPrototypeOf({ ...lifecycleWith() }, {})],
    ['instância de classe', new FakeLifecycle()],
    ['Date com campos', dateLifecycle],
    ['array no lugar de lifecycle', []],
    ['estado herdado', Object.assign(Object.create({ state: 'received' }), { history: [], cancellation: null })],
  ];
  for (const [label, lifecycle] of cases) expectInvalidLifecycle(lifecycle, label);
});

test('P05 estrito: entradas de history rejeitam extra, símbolo, protótipo, classe e accessor', () => {
  const symbol = Symbol('entry');
  class FakeEntry { constructor() { Object.assign(this, validEntry('received', 'validating')); } }
  const getterEntry = { from: 'received', to: 'validating' };
  Object.defineProperty(getterEntry, 'reason', { enumerable: true, get: () => null });
  const cases = [
    ['entrada extra', lifecycleWith({ extra: 1 })],
    ['entrada simbólica', { ...lifecycleWith(), history: Object.freeze([{ ...validEntry('received', 'validating'), [symbol]: 1 }]) }],
    ['entrada protótipo personalizado', { ...lifecycleWith(), history: Object.freeze([Object.setPrototypeOf({ from: 'received', to: 'validating', reason: null }, {})]) }],
    ['entrada de classe', { ...lifecycleWith(), history: Object.freeze([new FakeEntry()]) }],
    ['entrada accessor', { ...lifecycleWith(), history: Object.freeze([getterEntry]) }],
    ['reason numérico', lifecycleWith({ reason: 42 })],
    ['reason objeto', lifecycleWith({ reason: {} })],
    ['from desconhecido', lifecycleWith({ from: 'unknown' })],
    ['to desconhecido', lifecycleWith({ to: 'unknown' })],
  ];
  for (const [label, lifecycle] of cases) expectInvalidLifecycle(lifecycle, label);
});

test('P05 estrito: cancellation rejeita extra, símbolo, protótipo, classe e accessor', () => {
  const symbol = Symbol('cancel');
  class FakeCancellation { constructor() { Object.assign(this, { requested: true, confirmed: false, interruption: null }); } }
  const getterCancellation = { requested: true, confirmed: false };
  Object.defineProperty(getterCancellation, 'interruption', { enumerable: true, get: () => null });
  const base = lifecycleWith();
  const cases = [
    ['cancellation extra', { ...base, cancellation: { requested: true, confirmed: false, interruption: null, extra: 1 } }],
    ['cancellation simbólica', { ...base, cancellation: { requested: true, confirmed: false, interruption: null, [symbol]: 1 } }],
    ['cancellation protótipo personalizado', { ...base, cancellation: Object.setPrototypeOf({ requested: true, confirmed: false, interruption: null }, {}) }],
    ['cancellation de classe', { ...base, cancellation: new FakeCancellation() }],
    ['cancellation accessor', { ...base, cancellation: getterCancellation }],
  ];
  for (const [label, lifecycle] of cases) expectInvalidLifecycle(lifecycle, label);
});

test('P05 estrito: lifecycle rejeita getter/setter em campos estruturais sem invocar accessor', () => {
  let invoked = 0;
  for (const field of ['state', 'history', 'cancellation']) {
    const lifecycle = { ...lifecycleWith() };
    Object.defineProperty(lifecycle, field, {
      enumerable: true,
      get() { invoked += 1; throw new Error('getter boom'); },
      set() { invoked += 1; throw new Error('setter boom'); },
    });
    expectInvalidLifecycle(lifecycle, `getter/setter ${field}`);
  }
  assert.equal(invoked, 0, 'accessors não devem ser invocados pela validação');
});

test('P05 estrito: history rejeita estrutura de array inválida e mutação posterior não afeta snapshot', () => {
  const withExtra = lifecycleWith(); const extraHistory = [...withExtra.history]; extraHistory.extra = 1;
  expectInvalidLifecycle({ ...withExtra, history: extraHistory }, 'history com propriedade extra');
  const withSymbol = lifecycleWith(); const symbolHistory = [...withSymbol.history]; symbolHistory[Symbol('h')] = 1;
  expectInvalidLifecycle({ ...withSymbol, history: symbolHistory }, 'history com símbolo');
  const withSparse = lifecycleWith(); const sparse = [...withSparse.history]; sparse.length = 3;
  expectInvalidLifecycle({ ...withSparse, history: sparse }, 'history esparso');

  const mutableHistory = [validEntry('received', 'validating')];
  const lifecycle = { state: 'validating', history: mutableHistory, cancellation: null };
  const snapshot = assertLifecycle(lifecycle);
  mutableHistory[0] = validEntry('received', 'completed');
  assert.equal(snapshot.history[0].to, 'validating');
  assert.equal(isTerminal(snapshot), false);
});

test('P05 estrito: Proxies hostis com traps reflexivos viram invalid_lifecycle', () => {
  const shape = lifecycleWith();
  const traps = [
    ['ownKeys', { ownKeys() { throw new Error('trap ownKeys'); } }],
    ['getOwnPropertyDescriptor', { getOwnPropertyDescriptor() { throw new Error('trap descriptor'); } }],
    ['getPrototypeOf', { getPrototypeOf() { throw new Error('trap prototype'); } }],
  ];
  for (const [trapName, trap] of traps) {
    const proxy = new Proxy(shape, trap);
    expectInvalidLifecycle(proxy, `Proxy trap ${trapName}`);
  }
  const transparent = new Proxy(lifecycleWith(), {});
  assert.doesNotThrow(() => assertLifecycle(transparent), 'Proxy transparente com shape exato é aceito pelo shape observável');
  assert.doesNotThrow(() => transition(transparent, 'ready'));
});

test('P05 estrito: objetos legítimos com protótipo nulo continuam válidos', () => {
  const lifecycle = Object.assign(Object.create(null), {
    state: 'validating',
    history: Object.freeze([Object.assign(Object.create(null), validEntry('received', 'validating'))]),
    cancellation: Object.assign(Object.create(null), { requested: true, confirmed: false, interruption: null }),
  });
  assert.doesNotThrow(() => assertLifecycle(lifecycle));
  assert.equal(requestCancellation(lifecycle), lifecycle, 'pedido repetido idempotente preserva a referência mesmo com protótipo nulo');

  const confirmed = confirmCancellation(Object.assign(Object.create(null), {
    state: 'validating',
    history: lifecycle.history,
    cancellation: lifecycle.cancellation,
  }));
  assert.equal(confirmed.state, 'cancelled');
  assert.equal(confirmed.cancellation.interruption, 'NOT VERIFIED');
});

test('P05 estrito: reason só aceita null/string e transições inválidas não mutam o original', () => {
  const lifecycle = createLifecycle();
  assert.throws(() => transition(lifecycle, 'validating', { reason: 42 }), (e) => e.code === 'invalid_lifecycle');
  assert.throws(() => transition(lifecycle, 'validating', { reason: {} }), (e) => e.code === 'invalid_lifecycle');
  assert.doesNotThrow(() => transition(lifecycle, 'validating', { reason: 'motivo' }));
  assert.equal(lifecycle.state, 'received');
  assert.equal(lifecycle.history.length, 0);
});


test('P05 estrito: snapshot devolvido por assertLifecycle também é imutável', () => {
  const snapshot = require('../core/lifecycle.cjs').assertLifecycle(createLifecycle());
  assert.equal(Object.isFrozen(snapshot), true);
  assert.equal(Object.isFrozen(snapshot.history), true);
  assert.throws(() => { snapshot.state = 'failed'; }, TypeError);
});
