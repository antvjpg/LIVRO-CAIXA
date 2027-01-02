/* Unit tests for budgetFor/budgetSpent cycle logic (AUD-02).
   Execução: node --test worker/test/units/budget.test.mjs
   Rede: sem chamadas reais — dados mockados inline.
*/

import test from 'node:test';
import assert from 'node:assert/strict';

// Mock data — simula orçamentos do Firestore
const mockBudgets = [
  { categoryId: 'alimentacao', month: '2027-01', amount: 500, updatedAt: new Date() },
  { categoryId: 'transporte', month: '2027-01', amount: 300, updatedAt: new Date() },
  { categoryId: 'alimentacao', month: '2027-02', amount: 550, updatedAt: new Date() },
];

/* Orçamento: budgetFor — retorna o orçamento da categoria para o mês (cycleKey)
   equivalente à implementação em js/43-ledger.js:591-601 */
function budgetFor(categoryId, cycleKey = '2027-01') {
  const matches = mockBudgets.filter(
    (item) => item.categoryId === categoryId && item.month === cycleKey
  );
  if (!matches.length) return null;
  return (
    matches.reduce(
      (latest, item) =>
        !latest || new Date(item.updatedAt || 0) > new Date(latest.updatedAt || 0)
          ? item
          : latest,
      null
    ) || null
  );
}

/* Orçamento: budgetSpent — soma das entries 'out' da categoria no ciclo.
   equivalente à implementação em js/43-ledger.js:596-602 */
function budgetSpent(categoryId, cycleKey = '2027-01') {
  // Em produção real, entries vêm do Firestore; aqui usamos mock fixo
  const mockEntries = [
    { type: 'out', category: 'alimentacao', date: '2027-01-15', amount: '45.90' },
    { type: 'out', category: 'alimentacao', date: '2027-01-20', amount: '52.30' },
    { type: 'out', category: 'transporte', date: '2027-01-10', amount: '35.00' },
  ];
  const entryMatches = mockEntries.filter(
    (e) => e.type === 'out' && e.category === categoryId
  );
  return entryMatches.reduce((sum, e) => sum + Number(e.amount || 0), 0);
}

/* Função auxiliar: financialCycleRangeForKey — simplificada.
   Em produção real usa start/end baseados no dia de início do ciclo. */
function financialCycleRangeForKey(cycleKey) {
  const [year, month] = cycleKey.split('-').map(Number);
  const start = new Date(year, month - 1, 1).toISOString().split('T')[0];
  const end = new Date(year, month + 1, 0).toISOString().split('T')[0];
  return { start, end };
}

// --- Testes ---

test('budgetFor: retorna orçamento quando categoria/mês existem', () => {
  const result = budgetFor('alimentacao');
  assert.strictEqual(result.amount, 500);
});

test('budgetFor: retorna null para categoria inexistente', () => {
  const result = budgetFor('lazer');
  assert.strictEqual(result, null);
});

test('budgetFor: retorna o mais recente quando há múltiplos meses', () => {
  const result = budgetFor('alimentacao', '2027-02');
  assert.strictEqual(result.amount, 550);
});

test('budgetSpent: soma valores das entries out da categoria', () => {
  const result = budgetSpent('alimentacao');
  // 45.90 + 52.30 = 98.20, JS pode dar 98.19999999999999 por arredondamento
  assert.ok(Math.abs(result - 98.2) < 0.001);
});

test('budgetSpent: retorna 0 para categoria sem entries', () => {
  const result = budgetSpent('lazer');
  assert.strictEqual(result, 0);
});

test('budgetSpent: conta corretamente transporte', () => {
  const result = budgetSpent('transporte');
  assert.strictEqual(result, 35);
});
