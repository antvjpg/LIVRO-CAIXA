'use strict';

/* API interna da simulação de uso. Módulos declaram apenas intenções e
 * cenários; gestos e ações compartilhadas vêm deste contrato. */

const { createTouch } = require('./core/touch.cjs');
const { createPointer } = require('./core/pointer.cjs');
const { createKeyboard } = require('./core/keyboard.cjs');
const { createActions } = require('./core/actions.cjs');
const { createAssertions } = require('./core/assertions.cjs');
const { normalizeEnvironment } = require('./core/environment.cjs');

const SCHEMA = 1;
const registry = new Map();

function defineModule(def) {
  if (!def || typeof def !== 'object') throw new TypeError('defineModule: definição obrigatória');
  if (!def.name || typeof def.name !== 'string') throw new TypeError('defineModule: name obrigatório');
  if (!Array.isArray(def.scenarios) || !def.scenarios.length) throw new TypeError(`defineModule(${def.name}): scenarios obrigatório`);
  for (const scenario of def.scenarios) {
    if (!scenario.name || typeof scenario.name !== 'string') throw new TypeError(`defineModule(${def.name}): cenário sem name`);
    if (typeof scenario.run !== 'function') throw new TypeError(`defineModule(${def.name}/${scenario.name}): run deve ser função`);
  }
  return { schema: SCHEMA, title: def.title || def.name, ...def };
}

function registerModule(def) {
  const mod = defineModule(def);
  if (registry.has(mod.name)) throw new Error(`registerModule: módulo duplicado: ${mod.name}`);
  registry.set(mod.name, mod);
  return mod;
}

function listModules() {
  return [...registry.values()];
}

function createContext({ page, session = null, step, consoleErrors = [], environment = {} }) {
  if (!page) throw new TypeError('createContext: page obrigatório');
  if (typeof step !== 'function') throw new TypeError('createContext: step obrigatório');
  return {
    page,
    touch: session ? createTouch(session, page) : null,
    pointer: createPointer(page),
    keyboard: createKeyboard(page),
    actions: createActions(page),
    assertions: createAssertions(page),
    environment: normalizeEnvironment(environment),
    step,
    consoleErrors,
  };
}

module.exports = { SCHEMA, defineModule, registerModule, listModules, createContext };
