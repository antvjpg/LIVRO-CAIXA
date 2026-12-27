'use strict';

/* C.O.D.E. — Leitura do estado renderizado: moeda, patrimônio, saldos e lançamentos. */

function parseCurrency(text) {
  if (text == null) return NaN;
  let s = String(text).replace(/\u00a0/g, ' ').trim();
  if (!s) return NaN;
  let neg = false;
  if (s.includes('−') || s.startsWith('-')) neg = true;
  s = s.replace(/[^\d.,-]/g, '');
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
  else if (lastDot > lastComma) s = s.replace(/,/g, '');
  else if (lastComma >= 0) s = s.replace(',', '.');
  const n = Number(s);
  if (Number.isNaN(n)) return NaN;
  return neg ? -n : n;
}

async function readPatrimonio(page) {
  const text = await page.textContent('main > .inicio-patrimonio .amount');
  return parseCurrency(text);
}

async function readBankBalance(page) {
  const tab = await page.locator('body').getAttribute('data-tab');
  const selector = tab === 'contas'
    ? '#contasBankBalance .bank-summary-card .amount'
    : '#balanceStrip > .bank-summary-card .amount';
  return parseCurrency(await page.textContent(selector));
}

async function readCardAmount(page, selector) {
  const text = await page.textContent(selector);
  return parseCurrency(text);
}

async function ledgerCount(page) {
  const text = await page.textContent('#ledgerCount');
  const m = /(\d+)/.exec(text || '');
  return m ? Number(m[1]) : 0;
}

async function ledgerRows(page) {
  return page.$$eval('#ledgerBody .card-lancamento', (cards) =>
    cards.map((c) => ({
      desc: (c.querySelector('.card-title')?.textContent || '').trim(),
      amountText: (c.querySelector('.card-amount')?.textContent || '').trim(),
      date: (c.querySelector('.card-date')?.textContent || '').trim(),
      bank: (c.querySelector('.card-badge')?.textContent || '').trim(),
      category: (c.querySelector('.card-category')?.textContent || '').trim(),
    }))
  );
}

async function findLedgerRow(page, desc) {
  const rows = await ledgerRows(page);
  return rows.find((r) => r.desc === desc) || null;
}

module.exports = {
  parseCurrency,
  readPatrimonio,
  readBankBalance,
  readCardAmount,
  ledgerCount,
  ledgerRows,
  findLedgerRow,
};
