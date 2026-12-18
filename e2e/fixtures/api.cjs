'use strict';

/* API pública das fixtures. Os arquivos .js existentes usam CommonJS apesar
 * do package.json declarar type=module. A leitura isolada por VM preserva os
 * consumidores e não executa código externo; fixtures são apenas dados. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const FILES = Object.freeze({
  base: path.join(ROOT, 'fixtures.js'),
  v20_01: path.join(ROOT, 'v20-01-fixtures.js'),
});

function loadFixture(name) {
  const file = FILES[name];
  if (!file) throw new RangeError(`fixture desconhecida: ${name}`);
  const source = fs.readFileSync(file, 'utf8');
  const sandboxModule = { exports: {} };
  const wrapper = vm.runInThisContext('(function(module, exports) {' + source + '\\n})', {
    filename: file,
  });
  wrapper(sandboxModule, sandboxModule.exports);
  return sandboxModule.exports;
}

function listFixtures() {
  return Object.keys(FILES);
}

module.exports = Object.freeze({ FILES, listFixtures, loadFixture });
