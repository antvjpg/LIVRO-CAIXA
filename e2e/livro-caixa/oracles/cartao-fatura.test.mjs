import { createRequire } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);

const { getEstadoFatura, getLimiteCartao, validarPagamentoCartao } = require('./cartao-fatura.js');

const cards = [{ id: 'c1', limit: 1000 }];
const purchases = [{ id: 'p1', cardId: 'c1', totalValue: 250.5 }];
const launches = [
  { cardId: 'c1', periodKey: '202601', amount: 250.5, paid: false },
  { cardId: 'c1', periodKey: '202601', amount: 50, paid: true },
];

test('estado da fatura: total, pago e restante', () => {
  assert.deepEqual(getEstadoFatura('c1', '202601', purchases, cards, launches), {
    total: 300.5, paid: 50, remaining: 250.5, periodKey: '202601',
  });
  assert.deepEqual(getEstadoFatura('c1', '202602', purchases, cards, launches), {
    total: 0, paid: 0, remaining: 0, periodKey: '202602',
  });
});

test('limite: usado, disponível e excesso', () => {
  assert.deepEqual(getLimiteCartao('c1', purchases, cards, launches, '202601'), {
    total: 1000, used: 551, available: 449, excess: 0,
  });
  /* cenário não convencional: uso acima do limite */
  const estourado = getLimiteCartao('c1', [{ cardId: 'c1', totalValue: 1200 }], cards, [], '202601');
  assert.equal(estourado.available, 0);
  assert.equal(estourado.excess, 200);
});

test('limite de cartão inexistente é neutro', () => {
  assert.deepEqual(getLimiteCartao('nao-existe', purchases, cards, launches, '202601'), {
    total: 0, used: 0, available: 0, excess: 0,
  });
});

test('pagamento: válido, acima da fatura e valor não positivo', () => {
  const ok = validarPagamentoCartao('c1', '202601', 100, purchases, cards, launches);
  assert.equal(ok.valid, true);
  assert.equal(ok.remaining, 150.5);

  const acima = validarPagamentoCartao('c1', '202601', 999, purchases, cards, launches);
  assert.equal(acima.valid, false);
  assert.equal(acima.reason, 'payment_exceeds_invoice');

  const zero = validarPagamentoCartao('c1', '202601', 0, purchases, cards, launches);
  assert.equal(zero.reason, 'invalid_amount');
});
