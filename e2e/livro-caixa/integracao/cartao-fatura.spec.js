'use strict';

/* C.O.D.E. — Integração Cartão → Fatura → Saldo (E2E-03, 14/12/2026).
 *
 * Substitui o esqueleto anterior que reimplementava a regra em `page.evaluate`
 * e usava `round2` no navegador. Executa o oráculo independente de cartões em
 * Node (e2e/livro-caixa/oracles/card.js) e documenta que a consolidação com
 * cartao-fatura.js continua pendente (E2E-10). Não depende de `page`. */

const { test, expect } = require('@playwright/test');
const { calculateLimit, validatePayment, invoiceState } = require('../oracles/card.js');

const card = { id: 'card-001', limit: 1000.0 };
const cards = [card];
const purchases = [
  { id: 'p1', cardId: 'card-001', date: '2024-01-15', description: 'Compra avista', amount: 250.5, paymentType: 'avista', totalInstallments: 1, totalValue: 250.5 },
];
const invoiceLaunches = [
  { id: 'il1', cardId: 'card-001', periodKey: '202401', amount: 250.5, paid: false },
  { id: 'il2', cardId: 'card-001', periodKey: '202401', amount: 50.0, paid: true },
];
const periodKey = '202401';

test.describe('Phase 2 — Integração Cartão → Fatura → Saldo', () => {
  test('invoiceState: retorna total/paid/remaining corretos', () => {
    expect(invoiceState('card-001', periodKey, purchases, cards, invoiceLaunches)).toEqual({
      total: 300.5,
      paid: 50,
      remaining: 250.5,
    });
  });

  test('calculateLimit: retorna total/used/available/excess', () => {
    expect(calculateLimit(card, purchases, cards, invoiceLaunches, periodKey)).toEqual({
      total: 1000,
      used: 551,
      available: 449,
      excess: 0,
    });
  });

  test('validatePayment: aceita pagamento dentro do restante da fatura', () => {
    const result = validatePayment('card-001', periodKey, 100, purchases, cards, invoiceLaunches);
    expect(result.valid).toBe(true);
    expect(result.remainingBefore).toBe(250.5);
    expect(result.remainingAfter).toBe(150.5);
  });

  test('validatePayment: rejeita pagamento acima do limite da fatura', () => {
    expect(validatePayment('card-001', periodKey, 999, purchases, cards, invoiceLaunches).valid).toBe(false);
  });

  test('validatePayment: rejeita valor não positivo e cartão inexistente', () => {
    expect(validatePayment('card-001', periodKey, 0, purchases, cards, invoiceLaunches).valid).toBe(false);
    expect(validatePayment('nao-existe', periodKey, 10, purchases, cards, invoiceLaunches).valid).toBe(false);
  });
});
