import { createRequire } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);

const {
  ledgerDashboardSummary, patrimonioComMovimentacao, entradasPorTipo,
} = require('./dashboard-movimento.js');

const entries = [
  { id: 'e1', type: 'in', amount: 100, bank: 'b1', desc: 'salário', date: '2026-12-01' },
  { id: 'e2', type: 'out', amount: 40, bank: 'b1', desc: 'mercado', date: '2026-12-02' },
];
const banks = [{ id: 'b1', initial: 50 }];

test('resumo do ledger expõe contagem, entradas, saídas e líquido', () => {
  const summary = ledgerDashboardSummary(entries);
  assert.equal(summary.count, 2);
  assert.equal(summary.inflow, 100);
  assert.equal(summary.outflow, 40);
  assert.equal(summary.net, 60);
  assert.equal(summary.rows.length, 2);
});

test('patrimônio com movimentação soma bancos, caixinhas e investimentos', () => {
  const total = patrimonioComMovimentacao({
    banks,
    entries,
    pockets: [{ balance: 10 }],
    investments: [{ value: 5.5 }],
  });
  /* b1: 50 + 100 - 40 = 110; + 10 + 5.5 = 125.5 */
  assert.equal(total, 125.5);
});

test('entradas por tipo conta as movimentações', () => {
  assert.deepEqual(entradasPorTipo(entries), { inflow: 1, outflow: 1, total: 2 });
  assert.deepEqual(entradasPorTipo([]), { inflow: 0, outflow: 0, total: 0 });
});
