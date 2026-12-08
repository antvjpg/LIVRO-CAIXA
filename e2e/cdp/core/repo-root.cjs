'use strict';

/* C.O.D.E. CDP — raiz do repositório por marcadores do app (index.html + js/),
 * independente da profundidade do script. */

const fs = require('fs');
const path = require('path');

function findRepoRoot(inicio = __dirname) {
  let dir = path.resolve(inicio);
  for (;;) {
    if (fs.existsSync(path.join(dir, 'index.html')) && fs.existsSync(path.join(dir, 'js'))) {
      return dir;
    }
    const pai = path.dirname(dir);
    if (pai === dir) throw new Error('raiz do repositório não encontrada');
    dir = pai;
  }
}

module.exports = { findRepoRoot };
