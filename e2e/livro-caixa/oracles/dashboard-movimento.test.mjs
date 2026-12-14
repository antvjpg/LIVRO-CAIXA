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

/* Cenários não convencionais / de borda. */
test('entradas com tipo desconhecido e valores negativos não são descartadas', () => {
  const estranhas = [
    { id: 'x1', type: 'transfer', amount: 30, desc: 'entre contas', date: '2026-12-03' },
    { id: 'x2', type: 'out', amount: -10, desc: 'estorno', date: '2026-12-04' },
  ];
  const summary = ledgerDashboardSummary(estranhas);
  assert.equal(summary.count, 2);
  /* tipo desconhecido conta como saída no líquido do oráculo atual; o valor negativo reduz a saída */
  assert.equal(summary.inflow, 0);
  assert.equal(summary.outflow, -10);
  assert.equal(summary.net, 10);
  assert.deepEqual(entradasPorTipo(estranhas), { inflow: 0, outflow: 1, total: 2 });
  assert.equal(entradasPorTipo(estranhas).inflow, 0, 'tipo desconhecido não vira entrada');
});

test('listas vazias e ausentes produzem resumo neutro', () => {
  assert.deepEqual(entradasPorTipo(), { inflow: 0, outflow: 0, total: 0 });
  const vazio = ledgerDashboardSummary();
  assert.equal(vazio.count, 0);
  assert.deepEqual(vazio.rows, []);
  assert.equal(patrimonioComMovimentacao(), 0);
});

test('ordem das linhas é data desc e id desc em empate', () => {
  const rows = ledgerDashboardSummary([
    { id: 'a', type: 'in', amount: 1, desc: 'a', date: '2026-12-01' },
    { id: 'b', type: 'in', amount: 2, desc: 'b', date: '2026-12-01' },
    { id: 'c', type: 'in', amount: 3, desc: 'c', date: '2026-12-05' },
  ]).rows;
  assert.deepEqual(rows.map((r) => r.desc), ['c', 'b', 'a']);
  assert.equal(rows[1].amount, 2);
});

test('patrimônio aceita saldo bancário negativo', () => {
  const total = patrimonioComMovimentacao({
    banks: [{ id: 'b1', initial: 0 }],
    entries: [{ type: 'out', amount: 20, bank: 'b1' }],
    pockets: [],
    investments: [],
  });
  assert.equal(total, -20);
});
