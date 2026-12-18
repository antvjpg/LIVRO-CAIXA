'use strict';

/* Gestos de toque via CDP para a simulação de uso do LIVRO-CAIXA. */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function createTouch(session, page) {
  const frames = (n = 2) => page.evaluate((count) => new Promise((resolve) => {
    let left = count;
    const tick = () => { left -= 1; if (left <= 0) resolve(true); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), n);

  const center = async (selector) => page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`toque: elemento não encontrado: ${sel}`);
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) throw new Error(`toque: elemento sem área: ${sel}`);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, selector);

  const point = (x, y, id = 1) => ({ x, y, id, radiusX: 1, radiusY: 1, force: 1 });
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });

  async function tap(selector) {
    const p = await center(selector);
    await send('touchStart', [point(p.x, p.y)]);
    await send('touchEnd', []);
    await frames(2);
    return p;
  }

  async function doubleTap(selector) {
    const first = await tap(selector);
    await sleep(120);
    await tap(selector);
    return first;
  }

  async function longPress(selector, durationMs = 600) {
    const p = await center(selector);
    await send('touchStart', [point(p.x, p.y)]);
    await sleep(durationMs);
    await send('touchEnd', []);
    await frames(2);
    return p;
  }

  async function swipe(selector, { dx = 0, dy = 0, steps = 8, durationMs = 250 } = {}) {
    const p = await center(selector);
    const wait = Math.max(10, Math.round(durationMs / steps));
    await send('touchStart', [point(p.x, p.y)]);
    for (let i = 1; i <= steps; i += 1) {
      await send('touchMove', [point(p.x + (dx * i) / steps, p.y + (dy * i) / steps)]);
      await sleep(wait);
    }
    await send('touchEnd', []);
    await frames(2);
    return { from: p, dx, dy };
  }

  async function drag(origem, destino, { steps = 8, durationMs = 250 } = {}) {
    const a = await center(origem);
    const b = await center(destino);
    const wait = Math.max(10, Math.round(durationMs / steps));
    await send('touchStart', [point(a.x, a.y)]);
    for (let i = 1; i <= steps; i += 1) {
      await send('touchMove', [point(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps)]);
      await sleep(wait);
    }
    await send('touchEnd', []);
    await frames(2);
    return { from: a, to: b };
  }

  async function scroll(selector, { dy = 300, steps = 8, durationMs = 250 } = {}) {
    return swipe(selector, { dx: 0, dy: -dy, steps, durationMs });
  }

  return { tap, doubleTap, longPress, swipe, drag, scroll, center };
}

module.exports = { createTouch };
