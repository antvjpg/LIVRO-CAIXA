'use strict';

/* Adaptador de ponteiro (mouse) para consumidores desktop do Sim. */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function validateDuration(value, name) {
  if (!Number.isFinite(value) || value < 0) throw new TypeError(`pointer: ${name} deve ser número não negativo`);
}

function validateSteps(value) {
  if (!Number.isInteger(value) || value < 1) throw new TypeError('pointer: steps deve ser inteiro positivo');
}

function createPointer(page) {
  if (!page || !page.mouse) throw new TypeError('createPointer: page inválida');

  const center = (selector) => {
    if (typeof selector !== 'string' || !selector.trim()) throw new TypeError('pointer: selector obrigatório');
    return page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) throw new Error(`ponteiro: elemento não encontrado: ${sel}`);
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) throw new Error(`ponteiro: elemento sem área: ${sel}`);
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, selector);
  };

  async function click(selector) { await page.click(selector); }
  async function doubleClick(selector) { await page.dblclick(selector); }
  async function hover(selector) { await page.hover(selector); }

  async function releaseAfter(action) {
    let pressed = false;
    let primaryError = null;
    try {
      await page.mouse.down();
      pressed = true;
      return await action();
    } catch (error) {
      primaryError = error;
      throw error;
    } finally {
      if (pressed) {
        try {
          await page.mouse.up();
        } catch (releaseError) {
          if (!primaryError) throw releaseError;
        }
      }
    }
  }

  async function longPress(selector, durationMs = 600) {
    validateDuration(durationMs, 'durationMs');
    const p = await center(selector);
    await page.mouse.move(p.x, p.y);
    await releaseAfter(() => sleep(durationMs));
    return p;
  }

  async function drag(origem, destino, { steps = 8 } = {}) {
    validateSteps(steps);
    const a = await center(origem);
    const b = await center(destino);
    await page.mouse.move(a.x, a.y);
    await releaseAfter(async () => {
      for (let i = 1; i <= steps; i += 1) {
        await page.mouse.move(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps);
        await sleep(20);
      }
    });
    return { from: a, to: b };
  }

  async function scroll(selector, { dy = 300 } = {}) {
    if (!Number.isFinite(dy)) throw new TypeError('pointer: dy deve ser finito');
    const p = await center(selector);
    await page.mouse.move(p.x, p.y);
    await page.mouse.wheel(0, dy);
    return p;
  }

  return { click, doubleClick, hover, longPress, drag, scroll, center };
}

module.exports = { createPointer };
