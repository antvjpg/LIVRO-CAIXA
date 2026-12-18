'use strict';

/* Adaptador de ponteiro (mouse) para consumidores desktop do Sim. */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function createPointer(page) {
  const center = (selector) => page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`ponteiro: elemento não encontrado: ${sel}`);
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) throw new Error(`ponteiro: elemento sem área: ${sel}`);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, selector);

  async function click(selector) { await page.click(selector); }
  async function doubleClick(selector) { await page.dblclick(selector); }
  async function hover(selector) { await page.hover(selector); }

  async function longPress(selector, durationMs = 600) {
    const p = await center(selector);
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await sleep(durationMs);
    await page.mouse.up();
    return p;
  }

  async function drag(origem, destino, { steps = 8 } = {}) {
    const a = await center(origem);
    const b = await center(destino);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    for (let i = 1; i <= steps; i += 1) {
      await page.mouse.move(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps);
      await sleep(20);
    }
    await page.mouse.up();
    return { from: a, to: b };
  }

  async function scroll(selector, { dy = 300 } = {}) {
    const p = await center(selector);
    await page.mouse.move(p.x, p.y);
    await page.mouse.wheel(0, dy);
    return p;
  }

  return { click, doubleClick, hover, longPress, drag, scroll, center };
}

module.exports = { createPointer };
