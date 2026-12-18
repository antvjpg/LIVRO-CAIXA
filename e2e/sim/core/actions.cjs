'use strict';

/* Ações por intenção para a simulação de uso. Reutiliza o page object do C.O.D.E. */

const app = require('../../helpers/app.cjs');

function createActions(page) {
  if (!page) throw new TypeError('createActions: page obrigatório');
  const waitForDataReady = (timeout = 30_000) => app.waitForDataReady(page, timeout);

  async function openTab(tab) {
    await app.openTab(page, tab);
    // Falha de sincronização invalida o estado esperado da simulação.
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

  async function fillField(id, value) {
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('fillField: id obrigatório');
    await page.fill(`#${id}`, String(value));
  }

  async function selectOption(id, value) {
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('selectOption: id obrigatório');
    await page.selectOption(`#${id}`, value);
  }

  async function waitVisible(selector, timeout = 10_000) {
    await page.waitForSelector(selector, { state: 'visible', timeout });
  }

  async function waitHidden(selector, timeout = 10_000) {
    await page.waitForSelector(selector, { state: 'hidden', timeout });
  }

  async function activeTab() {
    return page.evaluate(() => document.querySelector('.tab-content.active')?.id || null);
  }

  async function scrollTop() {
    return page.evaluate(() => window.scrollY);
  }

  return {
    openTab, openDrawer, closeDrawer, openPanel, closePanels, tapFab,
    fillField, selectOption, waitVisible, waitHidden, activeTab, scrollTop,
    waitForDataReady,
  };
}

module.exports = { createActions };
