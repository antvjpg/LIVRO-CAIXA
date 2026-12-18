'use strict';

/* C.O.D.E. — API central (facade/composition root).
 * Só conecta as APIs dos componentes. Não executa testes, não abre browser,
 * não conecta CDP e não gera relatórios durante o require(). */
const COMPONENTS = Object.freeze({
  sim: './sim/api.cjs',
  helpers: './helpers/api.cjs',
  cdp: './cdp/api.cjs',
  scripts: './scripts/api.cjs',
  reports: './reports/api.cjs',
  fixtures: './fixtures/api.cjs',
  a11y: './a11y/api.cjs',
});

const cache = new Map();
function load(name) {
  const relativePath = COMPONENTS[name];
  if (!relativePath) throw new RangeError(`componente C.O.D.E. desconhecido: ${name}`);
  if (!cache.has(name)) cache.set(name, require(relativePath));
  return cache.get(name);
}

const api = {
  version: 1,
  components: Object.freeze(Object.keys(COMPONENTS)),
  get: load,
};
for (const name of Object.keys(COMPONENTS)) {
  Object.defineProperty(api, name, {
    enumerable: true,
    get: () => load(name),
  });
}

module.exports = Object.freeze(api);
