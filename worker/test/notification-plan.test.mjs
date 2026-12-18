/* LIVRO-CAIXA · worker/test/notification-plan.test.mjs
   Regressão: recebíveis vencidos não disparam push todos os dias;
   vencimentos futuros mantêm a contagem diária até a data. */

import { createRequire } from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const plan = require('../../functions/src/notification-plan.js');

const today = '2026-12-09';

function build(expectedAt) {
  return plan.buildPushNotificationPlan({
    today,
    advanceDays: 3,
    reminders: false,
    receivables: [{
      id: 'r1', status: 'pendente', expectedAt,
      person: 'Ana', desc: 'Empréstimo', amount: 100,
    }],
  });
}

test('recebível vencido é notificado uma única vez', () => {
  const items = build('2026-12-01');
  assert.equal(items.length, 1);
  assert.equal(items[0].once, true);
  const sent = { [items[0].tag]: '2026-12-08' };
  assert.deepEqual(plan.selectPendingToday(items, plan.pruneSentMap(sent, today), today), []);
});

test('poda de 45 dias não ressuscita notificação de recebível', () => {
  const sent = { 'recv:r1:2026-12-01': '2020-01-01', 'bill:b1:2026-12-01': '2020-01-01' };
  const pruned = plan.pruneSentMap(sent, today);
  assert.equal(pruned['recv:r1:2026-12-01'], '2020-01-01');
  assert.equal(pruned['bill:b1:2026-12-01'], undefined);
});

test('recebível com vencimento futuro continua diário', () => {
  const items = build('2026-12-12');
  assert.equal(items.length, 1);
  assert.equal(items[0].once, false);
  const sent = { [items[0].tag]: '2026-12-08' };
  assert.equal(plan.selectPendingToday(items, plan.pruneSentMap(sent, today), today).length, 1);
});
