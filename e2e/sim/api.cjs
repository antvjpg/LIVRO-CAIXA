'use strict';
const { createTouch } = require('./core/touch.cjs');
const { createPointer } = require('./core/pointer.cjs');
const { createKeyboard } = require('./core/keyboard.cjs');
const { createActions } = require('./core/actions.cjs');
const { createAssertions } = require('./core/assertions.cjs');
const { VIEWPORTS, normalizeViewport, normalizeEnvironment, mediaFeatures } = require('./core/environment.cjs');
const SCHEMA = 1;
const registry = new Map();
const BUILTIN_MODULES = Object.freeze(['./modules/inicio.sim.cjs','./modules/caixa.sim.cjs','./modules/pockets.sim.cjs','./modules/invest.sim.cjs','./modules/profile.sim.cjs']);
let builtinsLoaded = false;
function defineModule(def) {
  if (!def || typeof def !== 'object' || Array.isArray(def)) throw new TypeError('defineModule: definição obrigatória');
  if (typeof def.name !== 'string' || !def.name.trim()) throw new TypeError('defineModule: name obrigatório');
  if (!Array.isArray(def.scenarios) || !def.scenarios.length) throw new TypeError(`defineModule(${def.name}): scenarios obrigatório`);
  const names = new Set();
  for (const scenario of def.scenarios) {
    if (!scenario || typeof scenario !== 'object' || Array.isArray(scenario)) throw new TypeError(`defineModule(${def.name}): cenário inválido`);
    if (typeof scenario.name !== 'string' || !scenario.name.trim()) throw new TypeError(`defineModule(${def.name}): cenário sem name`);
    if (names.has(scenario.name)) throw new Error(`defineModule(${def.name}): cenário duplicado: ${scenario.name}`);
    names.add(scenario.name);
    if (typeof scenario.run !== 'function') throw new TypeError(`defineModule(${def.name}/${scenario.name}): run deve ser função`);
  }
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
    for (const modulePath of BUILTIN_MODULES) { const mod = require(modulePath); if (!registry.has(mod.name)) registerModule(mod); }
    builtinsLoaded = true;
  } catch (error) { builtinsLoaded = false; throw error; }
}
function listModules() { loadBuiltinModules(); return [...registry.values()]; }
function validateAdapter(adapter) {
  if (adapter === null) return;
  if (!adapter || typeof adapter !== 'object' || !adapter.actions || typeof adapter.actions !== 'object' || Array.isArray(adapter.actions)) throw new TypeError('createContext: adapter deve oferecer actions');
  for (const [name, action] of Object.entries(adapter.actions)) {
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(name) || typeof action !== 'function') throw new TypeError(`createContext: ação inválida no adaptador: ${name}`);
  }
}
function createContext(options = {}) {
  const { page, session = null, step, consoleErrors = [], environment = {}, adapter = null } = options || {};
  if (!page) throw new TypeError('createContext: page obrigatório');
  if (typeof step !== 'function') throw new TypeError('createContext: step obrigatório');
  if (session !== null && (!session || typeof session.send !== 'function')) throw new TypeError('createContext: session deve oferecer send()');
  if (!Array.isArray(consoleErrors)) throw new TypeError('createContext: consoleErrors deve ser um array');
  validateAdapter(adapter);
  const coreActions = createActions(page);
  const adapterActions = adapter ? adapter.actions : {};
  const collisions = Object.keys(adapterActions).filter((name) => Object.hasOwn(coreActions, name));
  if (collisions.length) throw new Error(`createContext: adaptador "${adapter.name || 'sem nome'}" tenta sobrescrever ações do SIM: ${collisions.join(', ')}`);
  return {
    page, touch: session ? createTouch(session, page) : null, pointer: createPointer(page), keyboard: createKeyboard(page),
    actions: Object.freeze({ ...coreActions, ...adapterActions }),
    core: Object.freeze({ actions: Object.freeze(coreActions) }),
    app: Object.freeze({ actions: Object.freeze({ ...adapterActions }) }),
    assertions: createAssertions(page), environment: normalizeEnvironment(environment),
    adapter: adapter ? adapter.name || null : null, step, consoleErrors,
  };
}
module.exports = { SCHEMA, defineModule, registerModule, listModules, createContext, VIEWPORTS, normalizeViewport, normalizeEnvironment, mediaFeatures };
