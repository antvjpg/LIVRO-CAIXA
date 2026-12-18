'use strict';

/* Ações reutilizáveis por intenção. Não contém regras de negócio do app. */

const app = require('../../helpers/app.cjs');

function fieldMap(fields, name) {
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
    throw new TypeError(`${name}: fields deve ser um objeto seletor/valor`);
  }
  const entries = Object.entries(fields);
  if (!entries.length) throw new TypeError(`${name}: informe ao menos um campo`);
  for (const [selector] of entries) {
    if (typeof selector !== 'string' || !selector.trim()) {
      throw new TypeError(`${name}: seletor inválido`);
    }
  }
  return entries;
}

function createActions(page) {
  if (!page) throw new TypeError('createActions: page obrigatório');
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

  async function fillField(id, value) {
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('fillField: id obrigatório');
    await page.fill(`#${id}`, String(value));
  }

  async function selectOption(id, value) {
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('selectOption: id obrigatório');
    await page.selectOption(`#${id}`, value);
  }

  async function fillFields(fields) {
    const entries = fieldMap(fields, 'fillFields');
    for (const [selector, value] of entries) await page.fill(selector, String(value));
    return entries.map(([selector]) => selector);
  }

  async function selectFields(fields) {
    const entries = fieldMap(fields, 'selectFields');
    for (const [selector, value] of entries) await page.selectOption(selector, value);
    return entries.map(([selector]) => selector);
  }

  async function readFields(selectors) {
    if (!Array.isArray(selectors) || !selectors.length) {
      throw new TypeError('readFields: selectors deve ser um array não vazio');
    }
    const result = {};
    for (const selector of selectors) {
      if (typeof selector !== 'string' || !selector.trim()) {
        throw new TypeError('readFields: seletor inválido');
      }
      result[selector] = await page.locator(selector).inputValue();
    }
    return result;
  }

  async function clickAndWait(triggerSelector, targetSelector, { state = 'visible', timeout = 10_000 } = {}) {
    for (const [value, name] of [[triggerSelector, 'triggerSelector'], [targetSelector, 'targetSelector']]) {
      if (typeof value !== 'string' || !value.trim()) throw new TypeError(`clickAndWait: ${name} obrigatório`);
    }
    if (!['attached', 'detached', 'visible', 'hidden'].includes(state)) {
      throw new TypeError('clickAndWait: state deve ser attached, detached, visible ou hidden');
    }
    if (!Number.isFinite(timeout) || timeout <= 0) throw new TypeError('clickAndWait: timeout deve ser positivo');
    await page.click(triggerSelector);
    await page.waitForSelector(targetSelector, { state, timeout });
    return { triggerSelector, targetSelector, state };
  }

  async function waitForStable(selector, { timeout = 10_000, stableFrames = 2, maxFrames = 30 } = {}) {
    if (typeof selector !== 'string' || !selector.trim()) throw new TypeError('waitForStable: selector obrigatório');
    if (!Number.isInteger(stableFrames) || stableFrames < 1) throw new TypeError('waitForStable: stableFrames deve ser inteiro positivo');
    if (!Number.isInteger(maxFrames) || maxFrames < stableFrames) throw new TypeError('waitForStable: maxFrames deve ser inteiro e maior ou igual a stableFrames');
    await page.waitForFunction(async ({ sel, required, limit }) => {
      const root = document.querySelector(sel);
      if (!root) return false;
      const signature = () => [root.textContent?.length || 0, root.querySelectorAll('*').length,
        root.querySelectorAll('button,input,select,textarea,[tabindex]').length].join(':');
      let previous = signature();
      let stable = 0;
      for (let frame = 0; frame < limit && stable < required; frame += 1) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const transitions = typeof root.getAnimations === 'function'
          && root.getAnimations().some((animation) => animation.constructor?.name === 'CSSTransition' && animation.playState === 'running');
        const current = signature();
        stable = !transitions && current === previous ? stable + 1 : 0;
        previous = current;
      }
      return stable >= required;
    }, { sel: selector, required: stableFrames, limit: maxFrames }, { polling: 'raf', timeout });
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
    fillField, selectOption, fillFields, selectFields, readFields, clickAndWait,
    waitVisible, waitHidden, activeTab, scrollTop, waitForDataReady, waitForStable,
  };
}

module.exports = { createActions };
