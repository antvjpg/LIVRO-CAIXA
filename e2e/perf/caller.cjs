'use strict';

const { runCore } = require('./core/core.cjs');

/* C.O.D.E. PERF Alpha-01 — Caller.
 * Recebe o request e a capability, delega ao Core e devolve o resultado sem
 * conversão: nenhum estado é transformado em PASS e nenhum erro vira sucesso. */
async function runPerfAlpha01(request, capability) {
  return runCore(request, capability);
}

module.exports = { runPerfAlpha01 };
