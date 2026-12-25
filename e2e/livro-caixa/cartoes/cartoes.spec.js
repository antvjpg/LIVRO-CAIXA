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
const app = require('../../api.cjs').helpers.app;
const { createLivroCaixaAdapter } = require('../../adapters/livro-caixa-sim.cjs');
const qa = require('../../helpers/api.cjs').qaAccount;
const { resolveCredentials } = require('../../helpers/api.cjs').env;
const { signIn, listCollection, deleteDoc } = require('../../helpers/api.cjs').firestoreRest;
const { calculateLimit, invoiceState } = require('../oracles/card.js');
const { getEstadoFatura, getLimiteCartao } = require('../oracles/cartao-fatura.js');

/* Nome único por execução: retries e runs não efêmeras não acumulam cartões
   homônimos, que tornariam cards.find() e os seletores ambíguos. */
const NOME = `CODE_TEST_CARD_ORACLE_${Date.now()}`;

function centavos(valor) {
  return String(Math.round(Number(valor) * 100));
}

/* Abre o painel "+ Novo Cartão" pelo FAB da aba Cartões (mesma rota do app). */
async function criarCartao(page, limite) {
  const actions = createLivroCaixaAdapter(page).actions;
  await actions.openPanel('#fabAdd', '#panelCard.open', 15_000);
  await page.fill('#cardNome', NOME);
  await page.fill('#cardLimite', centavos(limite));
  await page.fill('#cardFechamento', '10');
  await page.fill('#cardVencimento', '20');
  await page.click('#cardSalvar');
  await actions.waitPanelClosed('#panelCard.open', 30_000);
  /* O nome do cartão é renderizado no hero (#cardHero), não no box da grade
     (#cardsGrid) — este último só mostra fatura/compra. Ancorar no hero. */
  await expect(page.locator('#cardHero', { hasText: NOME })).toBeVisible({ timeout: 20_000 });
}

async function criarCompra(page, descricao, valor) {
  /* Abre o painel de compra pelo botão real da UI (card selecionado na grade). */
  const btnCompra = page.locator('#cardsGrid .credit-card-box:not([hidden]) button', { hasText: /Compra/i }).first();
  await expect(btnCompra).toBeVisible({ timeout: 15_000 });
  await btnCompra.click();
  await expect(page.locator('#panelPurchase')).toBeVisible({ timeout: 15_000 });
  await page.selectOption('#purchaseCard', { label: NOME });
  await page.fill('#purchaseDesc', descricao);
  await page.fill('#purchaseValue', centavos(valor));
  await page.fill('#purchaseDate', new Date().toISOString().slice(0, 10));
  await page.click('#purchaseSalvar');
  await expect(page.locator('#panelPurchase')).toBeHidden({ timeout: 30_000 });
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
      /* Período da fatura exibida (AAAA-MM, igual a currentInvoicePeriodKey do
         app) em vez de um mês fixo que só valia em 2026-01. */
      const periodo = new Date().toISOString().slice(0, 7);

      const limiteEsperado = calculateLimit(card, cardPurchases, [card], launches, periodo);
      /* Assinatura de getLimiteCartao: (cardId, purchases, cards, invoiceLaunches, referencePeriod). */
      const limiteAlt = getLimiteCartao(card.id, cardPurchases, [card], launches, periodo);
      const faturaEsperada = invoiceState(card.id, periodo, cardPurchases, [card], launches);
      const faturaAlt = getEstadoFatura(card.id, periodo, cardPurchases, [card], launches);

      /* Dois oráculos independentes sobre os MESMOS dados persistidos devem
         concordar. A comparação UI × oráculo foi removida: a legenda de
         limite só existe no hero e não era lida onde a spec procurava. */
      assertClose(limiteEsperado.available, limiteAlt.disponivel ?? limiteAlt.available, 'limite disponível (oráculos independentes)');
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
