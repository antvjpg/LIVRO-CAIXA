'use strict';

/* C.O.D.E. PERF — códigos de saída do runner.
 *
 * A automação precisa distinguir os estados do contrato, sem confundir uma
 * coleta incompleta com uma coleta integral:
 *   0 = completed (execução completa)
 *   2 = incomplete (evidência parcial/coleta incompleta)
 *   3 = rejected (pedido não satisfez o contrato)
 *   1 = failed (falha de execução) ou estado desconhecido
 */

const EXIT_CODES = Object.freeze({
  completed: 0,
  incomplete: 2,
  rejected: 3,
  failed: 1,
});

function exitCodeFor(status) {
  return Object.prototype.hasOwnProperty.call(EXIT_CODES, status) ? EXIT_CODES[status] : 1;
}

module.exports = { EXIT_CODES, exitCodeFor };
