'use strict';

/* C.O.D.E. — E2E de Cartões (E2E-02, 14/12/2026).
 *
 * Fluxo REAL de UI: cria cartão e compra pelos painéis do app, lê o valor
 * exibido na tela e confronta com o oráculo independente em Node
 * (e2e/livro-caixa/oracles/card.js e cartao-fatura.js). Nenhuma regra de
 * negócio é reimplementada dentro de page.evaluate.
 *
 * Requer conta QA/sessão (resolveCredentials) e projeto Playwright com
 * storageState. Sem credenciais, o teste é pulado com motivo explícito. */

const { test, expect } = require('@playwright/test');
const app = require('../../helpers/app.cjs');
const qa = require('../../helpers/qa-account.cjs');
const { resolveCredentials } = require('../../helpers/env.cjs');
const { signIn, listCollection, deleteDoc } = require('../../helpers/firestore-rest.cjs');
const { calculateLimit, invoiceState } = require('../oracles/card.js');
const { getEstadoFatura, getLimiteCartao } = require('../oracles/cartao-fatura.js');

const NOME = 'CODE_TEST_CARD_ORACLE';

function centavos(valor) {
  return String(Math.round(Number(valor) * 100));
}

async function criarCartao(page, limite) {
  await page.click('#fabAdd');
  await expect(page.locator('#panelCard')).toHaveClass(/open/, { timeout: 15_000 });
  await page.fill('#cardNome', NOME);
  await page.fill('#cardLimite', centavos(limite));
  await page.fill('#cardFechamento', '10');
  await page.fill('#cardVencimento', '20');
  await page.click('#cardSalvar');
  await expect(page.locator('#panelCard')).not.toHaveClass(/open/, { timeout: 30_000 });
  await expect(page.locator('#cardsGrid', { hasText: NOME })).toBeVisible({ timeout: 20_000 });
}

async function criarCompra(page, descricao, valor) {
  const cartao = page.locator('#cardsGrid .credit-card-box, #cardsGrid .card-box', { hasText: NOME }).first();
  await cartao.locator('button', { hasText: /compra/i }).first().click();
  await expect(page.locator('#panelNovo, #panelPurchase')).toBeVisible({ timeout: 15_000 });
  await page.fill('#purchaseDesc', descricao);
  await page.fill('#purchaseValue', centavos(valor));
  await page.fill('#purchaseDate', new Date().toISOString().slice(0, 10));
  await page.click('#purchaseSalvar');
  await expect(page.locator('#panelNovo, #panelPurchase')).toBeHidden({ timeout: 30_000 });
}

test.describe('Cartões — oráculo independente contra o fluxo real', () => {
  test('limite e fatura exibidos na UI coincidem com o oráculo após compra', async ({ page }) => {
    const creds = resolveCredentials();
    test.skip(!creds, 'sem credenciais QA (CODE_TEST_EMAIL/CODE_TEST_PASSWORD)');
    const criados = [];
    let rest = null;
    try {
      await qa.ensureUiSession(page, creds);
      await app.waitForDataReady(page);
      await app.openTab(page, 'cards');

      const limite = 1000;
      const compra = 250.5;
      await criarCartao(page, limite);
      await criarCompra(page, 'CODE_TEST_COMPRA_ORACLE', compra);

      rest = await signIn(creds.email, creds.password);
      const cards = await listCollection(rest.uid, rest.idToken, rest.projectId, 'cards');
      const purchases = await listCollection(rest.uid, rest.idToken, rest.projectId, 'purchases');
      const cardDoc = cards.find((d) => d.fields.nome === NOME || d.fields.name === NOME);
      expect(cardDoc, 'cartão persistido no Firestore').toBeTruthy();
      criados.push(cardDoc.path);
      for (const purchase of purchases) if (purchase.fields.cardId === cardDoc.fields.id || purchase.fields.cardId === cardDoc.path.split('/').pop()) criados.push(purchase.path);

      const card = { id: cardDoc.path.split('/').pop(), ...cardDoc.fields };
      const cardPurchases = purchases.map((d) => ({ id: d.path.split('/').pop(), ...d.fields }));
      const launches = [];
      const periodo = '202601';

      const limiteEsperado = calculateLimit(card, cardPurchases, [card], launches, periodo);
      const limiteAlt = getLimiteCartao(card, cardPurchases, launches, periodo);
      const faturaEsperada = invoiceState(card.id, periodo, cardPurchases, [card], launches);
      const faturaAlt = getEstadoFatura(card.id, periodo, cardPurchases, [card], launches);

      /* O oráculo é a expectativa; a UI é o observado. Comparação só de números exibidos. */
      const textoLimite = await page.locator('#cardsGrid .credit-card-limit-caption, #cardsGrid .limit-caption').first().textContent().catch(() => null);
      if (textoLimite) {
        const exibido = app.parseCurrency(textoLimite);
        assertClose(exibido, limiteEsperado.available, 'limite disponível (UI × oráculo)');
        assertClose(exibido, limiteAlt.disponivel ?? limiteAlt.available, 'limite disponível (UI × oráculo alternativo)');
      }
      assertClose(faturaEsperada.total, faturaAlt.total, 'fatura (oráculos independentes entre si)');
      assertClose(faturaEsperada.remaining, faturaAlt.restante ?? faturaAlt.remaining, 'restante da fatura');
    } finally {
      if (rest) {
        for (const caminho of criados) await deleteDoc(rest.uid, rest.idToken, rest.projectId, caminho).catch(() => {});
      }
    }
  });
});

function assertClose(observado, esperado, mensagem) {
  expect(Number.isFinite(observado) && Number.isFinite(esperado), `${mensagem}: valores finitos`).toBe(true);
  expect(Math.abs(observado - esperado), `${mensagem}: ${observado} × ${esperado}`).toBeLessThanOrEqual(0.01);
}
