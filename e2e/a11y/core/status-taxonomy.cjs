'use strict';

/* B6/B7 (11/12/2026) — taxonomia auxiliar de gestão.
 *
 * Estes estados descrevem POR QUE um item não está encerrado. Eles NÃO são
 * status contratuais e nunca substituem PASS/FAIL/BLOCKED/NOT RUN nem o
 * veredito de uma fase. Nenhum item abaixo autoriza aprovação. */

const AUXILIARY_STATES = Object.freeze([
  'IMPLEMENTATION_COMPLETE',
  'VALIDATION_PENDING',
  'EXTERNAL_DEPENDENCY',
  'PRODUCT_FLOW_PENDING',
]);

const CONTRACTUAL_STATES = Object.freeze([
  'PASS', 'FAIL', 'BLOCKED', 'NOT RUN', 'SKIPPED', 'FLAKY',
  'CLEANUP_WARNING', 'PARCIAL', 'EM CONFLITO',
]);

const DESCRICAO = Object.freeze({
  IMPLEMENTATION_COMPLETE: 'Implementação técnica concluída; pode faltar validação externa.',
  VALIDATION_PENDING: 'Implementado, mas falta validação, evidência ou revisão.',
  EXTERNAL_DEPENDENCY: 'Depende de infraestrutura, credencial ou terceiro.',
  PRODUCT_FLOW_PENDING: 'Depende de uma funcionalidade real do produto que ainda não existe.',
});

function isAuxiliaryState(value) {
  return AUXILIARY_STATES.includes(value);
}

function isContractualState(value) {
  return CONTRACTUAL_STATES.includes(value);
}

function describeAuxiliary(value) {
  return isAuxiliaryState(value) ? DESCRICAO[value] : null;
}

module.exports = {
  AUXILIARY_STATES,
  CONTRACTUAL_STATES,
  DESCRICAO,
  isAuxiliaryState,
  isContractualState,
  describeAuxiliary,
};
