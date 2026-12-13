'use strict';

/* C.O.D.E. PERF Alpha-01 — adapter fake.
 * Permite testar o contrato sem navegador: devolve exatamente o outcome
 * fornecido ou lança o Error fornecido. Nunca inventa métricas. */
function createFakeAdapter(outcome) {
  return {
    async collect() {
      if (outcome instanceof Error) throw outcome;
      return outcome;
    },
  };
}

module.exports = { createFakeAdapter };
