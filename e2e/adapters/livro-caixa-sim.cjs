'use strict';

/* Adaptador do LIVRO-CAIXA para o SIM.
 * Mantém fora do núcleo o que depende dos IDs, painéis e fluxo do app. */

const app = require('../helpers/api.cjs').app;

function createLivroCaixaAdapter(page) {
  if (!page) throw new TypeError('createLivroCaixaAdapter: page obrigatório');

  const waitForDataReady = (timeout = 30_000) => app.waitForDataReady(page, timeout);

  async function openTab(tab) {
    await app.openTab(page, tab);
    await waitForDataReady();
  }

  let returnTabAfterMenu = 'inicio';
  async function openDrawer() {
    returnTabAfterMenu = await page.evaluate(() => document.body.dataset.tab || 'inicio');
    await page.evaluate(() => window.switchTab?.('menu'));
    await page.waitForFunction(() => document.getElementById('viewMenu')?.classList.contains('active') === true, null, { timeout: 10_000 });
  }

  async function closeDrawer() {
    await page.evaluate((tab) => window.switchTab?.(tab), returnTabAfterMenu);
    await page.waitForFunction((tab) => document.body.dataset.tab === tab, returnTabAfterMenu, { timeout: 10_000 });
  }

  async function openPanel(trigger, panelSelector, timeout = 10_000) {
    const selectorTrigger = typeof trigger === 'string' && trigger.trim();
    const locatorTrigger = trigger && typeof trigger.click === 'function';
    if (!selectorTrigger && !locatorTrigger) throw new TypeError('openPanel: trigger deve ser seletor ou locator clicável');
    if (typeof panelSelector !== 'string' || !panelSelector.trim()) throw new TypeError('openPanel: panelSelector obrigatório');
    if (!Number.isFinite(timeout) || timeout <= 0) throw new TypeError('openPanel: timeout deve ser positivo');
    if (selectorTrigger) await page.click(trigger);
    else await trigger.click();
    await page.waitForFunction((sel) => document.querySelector(sel)?.classList.contains('open') === true, panelSelector, { timeout });
  }

  async function closePanels() {
    await page.evaluate(() => {
      if (typeof window.closeAllPanels === 'function') window.closeAllPanels();
    });
    await page.waitForFunction(() => !document.querySelector('.panel.open, .modal-overlay.open'), null, { timeout: 10_000 });
  }

  async function clickGuarded(selector) {
    if (typeof selector !== 'string' || !selector.trim()) throw new TypeError('clickGuarded: selector obrigatório');
    await app.esperaTravaAntiDuplo(page, selector);
    await page.click(selector);
  }

  async function waitPanelClosed(selector, timeout = 25_000) {
    if (typeof selector !== 'string' || !selector.trim()) throw new TypeError('waitPanelClosed: selector obrigatório');
    if (!Number.isFinite(timeout) || timeout <= 0) throw new TypeError('waitPanelClosed: timeout deve ser positivo');
    await page.waitForFunction((sel) => !document.querySelector(sel), selector, { timeout });
  }

  async function tapFab() {
    await clickGuarded('#fabAdd');
  }

  async function activeTab() {
    return page.evaluate(() => document.querySelector('.tab-content.active')?.id || null);
  }

  return Object.freeze({
    name: 'livro-caixa',
    actions: Object.freeze({ openTab, openDrawer, closeDrawer, openPanel, closePanels, clickGuarded, waitPanelClosed, tapFab, waitForDataReady, activeTab }),
  });
}

module.exports = { createLivroCaixaAdapter };
