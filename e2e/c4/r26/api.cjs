'use strict';
/* API do harness C4 R2.6: ponto único para resolver caminhos dos validadores
   e fixtures. Os scripts continuam executáveis individualmente; esta fachada
   apenas evita repetir `path.join(ROOT, ...)` nos consumidores. */
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const DIR = path.join(ROOT, 'e2e/c4/r26');
const file = (relative) => path.join(DIR, relative);

module.exports = { ROOT, DIR, file };
