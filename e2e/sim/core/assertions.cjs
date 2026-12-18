'use strict';

/* Asserções exclusivamente de UI para a simulação de uso. */

function createAssertions(page) {
  async function visible(selector, message) {
    const ok = await page.locator(selector).first().isVisible().catch(() => false);
    if (!ok) throw new Error(message || `esperado visível: ${selector}`);
  }

  async function hidden(selector, message) {
    const ok = await page.locator(selector).first().isHidden().catch(() => false);
    if (!ok) throw new Error(message || `esperado oculto: ${selector}`);
  }

  async function hasClass(selector, className, expected = true) {
    const has = await page.evaluate(({ sel, cls }) => document.querySelector(sel)?.classList.contains(cls) === true, { sel: selector, cls: className });
    if (has !== expected) throw new Error(`${selector}: classe ${className} esperada=${expected} obtida=${has}`);
  }

  async function ariaExpanded(selector, expected) {
    const value = await page.getAttribute(selector, 'aria-expanded');
    if (String(value) !== String(expected)) throw new Error(`${selector}: aria-expanded esperado=${expected} obtido=${value}`);
  }

  async function activeTab(expectedId) {
    const actual = await page.evaluate(() => document.querySelector('.tab-content.active')?.id || null);
    if (actual !== expectedId) throw new Error(`aba ativa esperada=${expectedId} obtida=${actual}`);
  }

  async function text(selector, expected) {
    const actual = (await page.textContent(selector)) || '';
    if (!actual.includes(expected)) throw new Error(`${selector}: texto esperado conter "${expected}" obtido "${actual.trim().slice(0, 120)}"`);
  }

  async function noConsoleErrors(errors) {
    if (errors.length) throw new Error(`erros de console: ${errors.slice(0, 3).join(' | ')}`);
  }

  return { visible, hidden, hasClass, ariaExpanded, activeTab, text, noConsoleErrors };
}

module.exports = { createAssertions };
