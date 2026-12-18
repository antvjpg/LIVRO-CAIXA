'use strict';

/* C.O.D.E. PERF — avaliação descritiva dos limites configurados.
 *
 * Um threshold compara uma métrica OBSERVADA com um limite DECLARADO pelo
 * request. A avaliação é registrada (limite, observado, disponível, excedido)
 * e nunca altera executionStatus, nunca vira PASS/FAIL e nunca modifica a
 * coleta bruta. `minFps` é o único limite de piso; os demais são tetos.
 */

const FLOOR_THRESHOLD = 'minFps';

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/* `observations` mapeia o nome do threshold para o valor observado (ou null
 * quando a dimensão correspondente não foi coletada). */
function evaluateThresholds(thresholds, observations = {}) {
  if (!thresholds || typeof thresholds !== 'object') return {};
  const evaluation = {};
  for (const [key, limit] of Object.entries(thresholds)) {
    const observed = observations[key];
    const available = isFiniteNumber(observed);
    let exceeded = null;
    if (available) exceeded = key === FLOOR_THRESHOLD ? observed < limit : observed > limit;
    evaluation[key] = { limit, observed: available ? observed : null, available, exceeded };
  }
  return evaluation;
}

module.exports = { FLOOR_THRESHOLD, evaluateThresholds };
