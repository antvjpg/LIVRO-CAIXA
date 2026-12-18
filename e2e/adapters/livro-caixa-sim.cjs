'use strict';

/* Adaptador do LIVRO-CAIXA para o SIM.
 * Mantém fora do núcleo o que depende dos IDs, painéis e fluxo do app. */

const app = require('../helpers/app.cjs');

function createLivroCaixaAdapter(page) {
  if (!page) throw new TypeError('createLivroCaixaAdapter: page obrigatório');

  const waitForDataReady = (timeout = 30_000) => app.waitForDataReady(page, timeout);

  async function openTab(tab) {
    await app.openTab(page, tab);
    await waitForDataReady();
  }

  async function openDrawer() {
    await page.click('#btnOpenDrawer');
    await page.waitForFunction(() => document.getElementById('appDrawerOverlay')?.classList.contains('is-open') === true, null, { timeout: 10_000 });
  }

  async function closeDrawer() {
    if (await page.locator('#appDrawerOverlay.is-open').count()) await page.click('[data-close-drawer]');
    await page.waitForFunction(() => document.getElementById('appDrawerOverlay')?.classList.contains('is-open') !== true, null, { timeout: 10_000 });
  }

  async function openPanel(triggerSelector, panelSelector) {
    if (typeof triggerSelector !== 'string' || !triggerSelector.trim()) throw new TypeError('openPanel: triggerSelector obrigatório');
    if (typeof panelSelector !== 'string' || !panelSelector.trim()) throw new TypeError('openPanel: panelSelector obrigatório');
    await page.click(triggerSelector);
    await page.waitForFunction((sel) => document.querySelector(sel)?.classList.contains('open') === true, panelSelector, { timeout: 10_000 });
  }

  async function closePanels() {
    await page.evaluate(() => {
      if (typeof window.closeAllPanels === 'function') window.closeAllPanels();
    });
    await page.waitForFunction(() => !document.querySelector('.panel.open, .modal-overlay.open'), null, { timeout: 10_000 });
  }

  async function tapFab() {
    await app.esperaTravaAntiDuplo(page, '#fabAdd');
    await page.click('#fabAdd');
  }

  async function activeTab() {
    return page.evaluate(() => document.querySelector('.tab-content.active')?.id || null);
  }

  return Object.freeze({
    name: 'livro-caixa',
    actions: Object.freeze({ openTab, openDrawer, closeDrawer, openPanel, closePanels, tapFab, waitForDataReady, activeTab }),
  });
}

module.exports = { createLivroCaixaAdapter };
