'use strict';

/* Adaptador de teclado para o Sim (Playwright page.keyboard). */

function positiveInteger(value, name) {
  if (!Number.isInteger(value) || value < 1) throw new TypeError(`keyboard: ${name} deve ser inteiro positivo`);
}

function validSelector(selector, name = 'selector') {
  if (typeof selector !== 'string' || !selector.trim()) throw new TypeError(`keyboard: ${name} obrigatório`);
}

function createKeyboard(page) {
  if (!page || !page.keyboard) throw new TypeError('createKeyboard: page inválida');

  async function focus(selector) {
    validSelector(selector);
    await page.focus(selector);
  }

  async function press(key, { selector } = {}) {
    if (typeof key !== 'string' || !key.trim()) throw new TypeError('keyboard: key obrigatório');
    if (selector !== undefined) await focus(selector);
    await page.keyboard.press(key);
  }

  async function type(text, { selector, delay = 0 } = {}) {
    if (selector !== undefined) await focus(selector);
    if (!Number.isFinite(delay) || delay < 0) throw new TypeError('keyboard: delay deve ser número não negativo');
    await page.keyboard.type(String(text), { delay });
  }

  async function down(key) {
    if (typeof key !== 'string' || !key.trim()) throw new TypeError('keyboard: key obrigatório');
    await page.keyboard.down(key);
  }
  async function up(key) {
    if (typeof key !== 'string' || !key.trim()) throw new TypeError('keyboard: key obrigatório');
    await page.keyboard.up(key);
  }

  async function tab({ count = 1, shift = false } = {}) {
    positiveInteger(count, 'count');
    for (let i = 0; i < count; i += 1) await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab');
  }

  async function activate(selector, key = 'Enter') {
    await focus(selector);
    if (!['Enter', 'Space'].includes(key)) throw new TypeError('keyboard: activate aceita Enter ou Space');
    await page.keyboard.press(key);
  }

  async function activeElement() {
    return page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      return { tag: el.tagName ? el.tagName.toLowerCase() : null, id: el.id || null, cls: typeof el.className === 'string' ? el.className : null, text: (el.innerText || '').trim().slice(0, 80) };
    });
  }

  async function inspectFocus() {
    return page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      const style = getComputedStyle(el);
      const visible = Boolean(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
      const indicator = (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0)
        || style.boxShadow !== 'none';
      return { tag: el.tagName?.toLowerCase() || null, id: el.id || null,
        role: el.getAttribute('role'), visible, indicator,
        outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth,
        boxShadow: style.boxShadow !== 'none' };
    });
  }
  async function tabTo(selector, { max = 50, shift = false } = {}) {
    validSelector(selector);
    positiveInteger(max, 'max');
    for (let i = 0; i < max; i += 1) {
      await tab({ count: 1, shift });
      const hit = await page.evaluate((sel) => !!document.activeElement && document.activeElement.matches(sel), selector);
      if (hit) return { found: true, steps: i + 1 };
    }
    return { found: false, steps: max };
  }

  return { focus, press, type, down, up, tab, activate, activeElement, inspectFocus, tabTo };
}

module.exports = { createKeyboard };
