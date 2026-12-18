'use strict';

/* C.O.D.E. — Integração Movimentações → Dashboard (E2E-03, 14/12/2026).
 *
 * Substitui o esqueleto anterior que chamava funções `window.*` inexistentes
 * no app e usava `round2` dentro do navegador. Aqui o oráculo independente é
 * executado em Node sobre as mesmas massas de dados, sem reimplementar regra
 * no navegador. Não depende de `page` nem de localStorage.
 *
 * Referências: e2e/livro-caixa/oracles/dashboard-movimento.js,
 * movement.js e balance.js. */

const { test, expect } = require('@playwright/test');
const {
  ledgerDashboardSummary,
  patrimonioComMovimentacao,
  entradasPorTipo,
} = require('../oracles/dashboard-movimento.js');
const { entriesByDescription } = require('../oracles/movement.js');

test.describe('Phase 2 — Integração Movimentações → Dashboard', () => {
  /* As entries pertencem ao banco b1: o oráculo escopa o saldo por
     e.bank === conta.id (balance.js), então sem o vínculo nada seria
     atribuído à conta e o patrimônio sairia só com inicial + caixinhas
     + investimentos. */
  const entries = [
    { id: 'e1', desc: 'Depósito inicial', type: 'in', amount: '1000.00', date: '2024-01-01', bank: 'b1' },
    { id: 'e2', desc: 'Compra mercado', type: 'out', amount: '250.50', date: '2024-01-02', bank: 'b1' },
    { id: 'e3', desc: 'Salário', type: 'in', amount: '5000.00', date: '2024-01-10', bank: 'b1' },
    { id: 'e4', desc: 'Aluguel', type: 'out', amount: '1500.00', date: '2024-01-15', bank: 'b1' },
  ];

  test('ledgerDashboardSummary: retorna count/inflow/outflow/net e rows', () => {
    const result = ledgerDashboardSummary(entries);
    expect(result).toEqual({
      count: 4,
      inflow: 6000.0,
      outflow: 1750.5,
      net: 4249.5,
      rows: expect.any(Array),
    });
    expect(result.rows).toHaveLength(4);
    /* linhas ordenadas por data desc, com sinal no amount */
    expect(result.rows[0]).toEqual({ desc: 'Aluguel', amount: -1500, type: 'out', date: '2024-01-15' });
  });

  test('patrimonioComMovimentacao: combina banks + pockets + investments + entries', () => {
    const result = patrimonioComMovimentacao({
      banks: [{ id: 'b1', initial: 200 }],
      entries,
      pockets: [{ balance: 50 }],
      investments: [{ value: 25.25 }],
    });
    /* b1 = 200 + 6000 − 1750,50 = 4449,50; + 50 + 25,25 */
    expect(typeof result).toBe('number');
    expect(result).toBeCloseTo(4524.75, 2);
  });

  test('entradasPorTipo: conta entrada/saída/total', () => {
    expect(entradasPorTipo(entries)).toEqual({ inflow: 2, outflow: 2, total: 4 });
  });

  test('entriesByDescription: filtra entradas por descrição', () => {
    const result = entriesByDescription([
      { id: 'e1', desc: 'Depósito', type: 'in', amount: '1000.00', date: '2024-01-01' },
      { id: 'e2', desc: 'Depósito', type: 'in', amount: '500.00', date: '2024-01-02' },
      { id: 'e3', desc: 'Aluguel', type: 'out', amount: '1500.00', date: '2024-01-15' },
    ], 'Depósito');
    expect(result).toHaveLength(2);
    result.forEach((entry) => expect(entry.desc).toBe('Depósito'));
  });
});
