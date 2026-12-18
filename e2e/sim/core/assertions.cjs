'use strict';

/* Asserções exclusivamente de UI para a simulação de uso. */

function createAssertions(page) {
  if (!page || typeof page !== 'object') {
    throw new TypeError('createAssertions: page inválida');
  }
  const need = (method) => {
    if (typeof page[method] !== 'function') throw new TypeError(`createAssertions: page sem ${method}()`);
  };

  async function visible(selector, message) {
    need('locator');
    const ok = await page.locator(selector).first().isVisible();
    if (!ok) throw new Error(message || `esperado visível: ${selector}`);
  }

  async function hidden(selector, message) {
    need('locator');
    const ok = await page.locator(selector).first().isHidden();
    if (!ok) throw new Error(message || `esperado oculto: ${selector}`);
  }

  async function hasClass(selector, className, expected = true) {
    need('evaluate');
    const has = await page.evaluate(({ sel, cls }) => {
      const element = document.querySelector(sel);
      if (!element) throw new Error(`elemento não encontrado: ${sel}`);
      return element.classList.contains(cls);
    }, { sel: selector, cls: className });
    if (has !== expected) throw new Error(`${selector}: classe ${className} esperada=${expected} obtida=${has}`);
  }

  async function ariaExpanded(selector, expected) {
    need('getAttribute');
    const value = await page.getAttribute(selector, 'aria-expanded');
    if (value === null) throw new Error(`${selector}: atributo aria-expanded ausente`);
    if (String(value) !== String(expected)) throw new Error(`${selector}: aria-expanded esperado=${expected} obtido=${value}`);
  }

  async function activeTab(expectedId) {
    need('evaluate');
    const actual = await page.evaluate(() => document.querySelector('.tab-content.active')?.id || null);
    if (actual !== expectedId) throw new Error(`aba ativa esperada=${expectedId} obtida=${actual}`);
  }

  async function text(selector, expected) {
    need('textContent');
    const actual = (await page.textContent(selector)) || '';
    if (!actual.includes(expected)) throw new Error(`${selector}: texto esperado conter "${expected}" obtido "${actual.trim().slice(0, 120)}"`);
  }

  async function noConsoleErrors(errors) {
    if (!Array.isArray(errors)) throw new TypeError('noConsoleErrors: errors deve ser um array');
    if (errors.length) throw new Error(`erros de console: ${errors.slice(0, 3).join(' | ')}`);
  }

  return { visible, hidden, hasClass, ariaExpanded, activeTab, text, noConsoleErrors };
}

module.exports = { createAssertions };
