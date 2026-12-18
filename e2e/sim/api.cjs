'use strict';

/* API pública da simulação de uso.
 * A implementação permanece modular; consumidores importam este único ponto.
 * Módulos internos são carregados sob demanda por listModules(). */

const { createTouch } = require('./core/touch.cjs');
const { createPointer } = require('./core/pointer.cjs');
const { createKeyboard } = require('./core/keyboard.cjs');
const { createActions } = require('./core/actions.cjs');
const { createAssertions } = require('./core/assertions.cjs');
const {
  VIEWPORTS,
  normalizeViewport,
  normalizeEnvironment,
  mediaFeatures,
} = require('./core/environment.cjs');

const SCHEMA = 1;
const registry = new Map();
const BUILTIN_MODULES = Object.freeze([
  './modules/inicio.sim.cjs',
  './modules/caixa.sim.cjs',
  './modules/pockets.sim.cjs',
  './modules/invest.sim.cjs',
  './modules/profile.sim.cjs',
]);
let builtinsLoaded = false;

function defineModule(def) {
  if (!def || typeof def !== 'object' || Array.isArray(def)) {
    throw new TypeError('defineModule: definição obrigatória');
  }
  if (typeof def.name !== 'string' || !def.name.trim()) {
    throw new TypeError('defineModule: name obrigatório');
  }
  if (!Array.isArray(def.scenarios) || !def.scenarios.length) {
    throw new TypeError(`defineModule(${def.name}): scenarios obrigatório`);
  }

  const names = new Set();
  for (const scenario of def.scenarios) {
    if (!scenario || typeof scenario !== 'object' || Array.isArray(scenario)) {
      throw new TypeError(`defineModule(${def.name}): cenário inválido`);
    }
    if (typeof scenario.name !== 'string' || !scenario.name.trim()) {
      throw new TypeError(`defineModule(${def.name}): cenário sem name`);
    }
    if (names.has(scenario.name)) {
      throw new Error(`defineModule(${def.name}): cenário duplicado: ${scenario.name}`);
    }
    names.add(scenario.name);
    if (typeof scenario.run !== 'function') {
      throw new TypeError(`defineModule(${def.name}/${scenario.name}): run deve ser função`);
    }
  }

  // schema é reservado pela API e não pode ser sobrescrito pela definição.
  return { ...def, schema: SCHEMA, title: def.title || def.name };
}

function registerModule(def) {
  const mod = defineModule(def);
  if (registry.has(mod.name)) throw new Error(`registerModule: módulo duplicado: ${mod.name}`);
  registry.set(mod.name, mod);
  return mod;
}

function loadBuiltinModules() {
  if (builtinsLoaded) return;
  try {
    for (const modulePath of BUILTIN_MODULES) {
      const mod = require(modulePath);
      if (!registry.has(mod.name)) registerModule(mod);
    }
    builtinsLoaded = true;
  } catch (error) {
    // Permite nova tentativa após falha de carregamento, sem mascarar a causa.
    builtinsLoaded = false;
    throw error;
  }
}

function listModules() {
  loadBuiltinModules();
  return [...registry.values()];
}

function createContext(options = {}) {
  const {
    page,
    session = null,
    step,
    consoleErrors = [],
    environment = {},
    adapter = null,
  } = options || {};

  if (!page) throw new TypeError('createContext: page obrigatório');
  if (typeof step !== 'function') throw new TypeError('createContext: step obrigatório');
  if (session !== null && (!session || typeof session.send !== 'function')) {
    throw new TypeError('createContext: session deve oferecer send()');
  }
  if (!Array.isArray(consoleErrors)) {
    throw new TypeError('createContext: consoleErrors deve ser um array');
  }
  if (adapter !== null && (!adapter || typeof adapter !== 'object' || !adapter.actions || typeof adapter.actions !== 'object')) {
    throw new TypeError('createContext: adapter deve oferecer actions');
  }

  return {
    page,
    touch: session ? createTouch(session, page) : null,
    pointer: createPointer(page),
    keyboard: createKeyboard(page),
    actions: Object.freeze({ ...createActions(page), ...(adapter ? adapter.actions : {}) }),
    assertions: createAssertions(page),
    environment: normalizeEnvironment(environment),
    adapter: adapter ? adapter.name || null : null,
    step,
    consoleErrors,
  };
}

module.exports = {
  SCHEMA,
  defineModule,
  registerModule,
  listModules,
  createContext,
  VIEWPORTS,
  normalizeViewport,
  normalizeEnvironment,
  mediaFeatures,
};
