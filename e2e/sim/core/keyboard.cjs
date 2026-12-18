'use strict';

/* Adaptador de teclado para o Sim (Playwright page.keyboard).
 *
 * Responsabilidades:
 * - pressionar teclas individuais;
 * - executar combinações (Ctrl+A, Shift+Tab, Escape);
 * - digitar textos;
 * - navegar com Tab e Shift+Tab;
 * - simular Enter e Space para ativação de controles;
 * - permitir verificações de navegação e interação por teclado.
 */

function createKeyboard(page) {
  async function focus(selector) {
    await page.focus(selector);
  }

  async function press(key, { selector } = {}) {
    if (selector) await focus(selector);
    await page.keyboard.press(key);
  }

  async function type(text, { selector, delay = 0 } = {}) {
    if (selector) await focus(selector);
    await page.keyboard.type(String(text), { delay });
  }

  async function down(key) { await page.keyboard.down(key); }
  async function up(key) { await page.keyboard.up(key); }

  async function tab({ count = 1, shift = false } = {}) {
    for (let i = 0; i < count; i += 1) await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab');
  }

  async function activate(selector, key = 'Enter') {
    await focus(selector);
    await page.keyboard.press(key);
  }

  async function activeElement() {
    return page.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      return { tag: el.tagName ? el.tagName.toLowerCase() : null, id: el.id || null, cls: typeof el.className === 'string' ? el.className : null, text: (el.innerText || '').trim().slice(0, 80) };
    });
  }

  async function tabTo(selector, { max = 50, shift = false } = {}) {
    for (let i = 0; i < max; i += 1) {
      await tab({ count: 1, shift });
      const hit = await page.evaluate((sel) => !!document.activeElement && document.activeElement.matches(sel), selector);
      if (hit) return { found: true, steps: i + 1 };
    }
    return { found: false, steps: max };
  }

  return { focus, press, type, down, up, tab, activate, activeElement, tabTo };
}

module.exports = { createKeyboard };
