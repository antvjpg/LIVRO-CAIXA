'use strict';

/* Oráculo de integração Cartão → Fatura → Saldo.
 * Consolidado em 14/12/2026 (E2E-10): a aritmética de cartões vive em
 * `oracles/card.js`; este módulo preserva a API de integração (nomes e formas de
 * retorno) e apenas adapta o resultado, sem reimplementar as regras. */

const { round2 } = require('./money');
const { calculateLimit, validatePayment, invoiceState } = require('./card');

/* --- Estado da Fatura --- */

function getEstadoFatura(cardId, periodKey, purchases, cards, invoiceLaunches) {
  const { total, paid, remaining } = invoiceState(cardId, periodKey, purchases, cards, invoiceLaunches);
  return { total: round2(total), paid: round2(paid), remaining: round2(remaining), periodKey };
}

/* --- Estado do Limite do Cartão --- */

function getLimiteCartao(cardId, purchases, cards, invoiceLaunches, referencePeriod) {
  const card = (cards || []).find((c) => c.id === cardId);
  if (!card) return { total: 0, used: 0, available: 0, excess: 0 };
  const { total, used, available, excess } = calculateLimit(card, purchases, cards, invoiceLaunches, referencePeriod);
  return { total, used: round2(used), available: round2(Math.max(0, available)), excess: round2(excess) };
}

/* --- Validação de Pagamento --- */

function validarPagamentoCartao(cardId, periodKey, amount, purchases, cards, invoiceLaunches) {
  const invoice = getEstadoFatura(cardId, periodKey, purchases, cards, invoiceLaunches);
  const remaining = invoice.remaining;

  if (Number(amount) <= 0) return { valid: false, reason: 'invalid_amount', remaining };

  const resultado = validatePayment(cardId, periodKey, amount, purchases, cards, invoiceLaunches);
  if (!resultado.valid) {
    return {
      valid: false,
      reason: 'payment_exceeds_invoice',
      remaining,
      invoiceTotal: invoice.total,
      alreadyPaid: invoice.paid,
      requested: Number(amount),
    };
  }

  return {
    valid: true,
    reason: null,
    remaining: round2(remaining - Number(amount)),
    invoiceTotal: invoice.total,
    alreadyPaid: invoice.paid,
    requested: Number(amount),
  };
}

module.exports = {
  getEstadoFatura,
  getLimiteCartao,
  validarPagamentoCartao,
};
