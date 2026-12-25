'use strict';

/* Gestos genéricos de toque via sessão de protocolo injetada pelo consumidor. */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function validateSteps(value) {
  if (!Number.isInteger(value) || value < 1) throw new TypeError('touch: steps deve ser inteiro positivo');
}
function validateDuration(value) {
  if (!Number.isFinite(value) || value < 0) throw new TypeError('touch: durationMs deve ser número não negativo');
}

function createTouch(session, page) {
  if (!session || typeof session.send !== 'function') throw new TypeError('createTouch: session deve oferecer send()');
  if (!page || typeof page.evaluate !== 'function') throw new TypeError('createTouch: page inválida');

  const frames = (n = 2) => {
    validateSteps(n);
    return page.evaluate((count) => new Promise((resolve) => {
      let left = count;
      const tick = () => { left -= 1; if (left <= 0) resolve(true); else requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), n);
  };

  const center = async (selector) => {
    if (typeof selector !== 'string' || !selector.trim()) throw new TypeError('touch: selector obrigatório');
    return page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) throw new Error(`toque: elemento não encontrado: ${sel}`);
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) throw new Error(`toque: elemento sem área: ${sel}`);
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, selector);
  };

  const point = (x, y, id = 1) => ({ x, y, id, radiusX: 1, radiusY: 1, force: 1 });
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });

  async function withTouch(pointAtStart, action) {
    let started = false;
    let primaryError = null;
    try {
      await send('touchStart', [pointAtStart]);
      started = true;
      return await action();
    } catch (error) {
      primaryError = error;
      throw error;
    } finally {
      if (started) {
        try {
          await send('touchEnd', []);
          await frames(2);
        } catch (cleanupError) {
          if (!primaryError) throw cleanupError;
        }
      }
    }
  }

  async function tap(selector) {
    const p = await center(selector);
    await withTouch(point(p.x, p.y), async () => {});
    return p;
  }

  async function doubleTap(selector) {
    const first = await tap(selector);
    await sleep(120);
    await tap(selector);
    return first;
  }

  async function longPress(selector, durationMs = 600) {
    validateDuration(durationMs);
    const p = await center(selector);
    await withTouch(point(p.x, p.y), () => sleep(durationMs));
    return p;
  }

  async function swipe(selector, { dx = 0, dy = 0, steps = 8, durationMs = 250 } = {}) {
    validateSteps(steps);
    validateDuration(durationMs);
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) throw new TypeError('touch: dx e dy devem ser finitos');
    const p = await center(selector);
    const wait = durationMs / steps;
    await withTouch(point(p.x, p.y), async () => {
      for (let i = 1; i <= steps; i += 1) {
        await send('touchMove', [point(p.x + (dx * i) / steps, p.y + (dy * i) / steps)]);
        if (wait > 0) await sleep(wait);
      }
    });
    return { from: p, dx, dy };
  }

  async function drag(origem, destino, { steps = 8, durationMs = 250 } = {}) {
    validateSteps(steps);
    validateDuration(durationMs);
    const a = await center(origem);
    const b = await center(destino);
    const wait = durationMs / steps;
    await withTouch(point(a.x, a.y), async () => {
      for (let i = 1; i <= steps; i += 1) {
        await send('touchMove', [point(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps)]);
        if (wait > 0) await sleep(wait);
      }
    });
    return { from: a, to: b };
  }

  async function scroll(selector, { dy = 300, steps = 8, durationMs = 250 } = {}) {
    if (!Number.isFinite(dy)) throw new TypeError('touch: dy deve ser finito');
    return swipe(selector, { dx: 0, dy: -dy, steps, durationMs });
  }

  return { tap, doubleTap, longPress, swipe, drag, scroll, center };
}

/* Fallback de toque sobre o ponteiro para consumidores sem sessão CDP.
 * Preserva a superfície de gestos dos cenários sem exigir Input.dispatchTouchEvent.
 * swipe usa wheel (delta invertido: dedo sobe = conteúdo desce) por ser confiável
 * para rolagem; o fallback de drag de mouse não gera scroll de forma consistente. */
function createPointerTouch(pointer, page) {
  if (!pointer || typeof pointer !== 'object') throw new TypeError('createPointerTouch: pointer obrigatório');
  for (const name of ['center', 'click', 'doubleClick', 'longPress', 'swipe', 'drag', 'scroll']) {
    if (typeof pointer[name] !== 'function') throw new TypeError(`createPointerTouch: pointer deve oferecer ${name}()`);
  }

  return {
    center: (selector) => pointer.center(selector),
    tap: async (selector) => {
      const p = await pointer.center(selector);
      await pointer.click(selector);
      return p;
    },
    doubleTap: async (selector) => {
      const p = await pointer.center(selector);
      await pointer.doubleClick(selector);
      return p;
    },
    longPress: (selector, durationMs) => pointer.longPress(selector, durationMs),
    swipe: async (selector, { dx = 0, dy = 0, steps = 8, durationMs = 250 } = {}) => {
      if (!Number.isInteger(steps) || steps < 1) throw new TypeError('touch: steps deve ser inteiro positivo');
      if (!Number.isFinite(durationMs) || durationMs < 0) throw new TypeError('touch: durationMs deve ser número não negativo');
      if (!Number.isFinite(dx) || !Number.isFinite(dy)) throw new TypeError('pointer: dx e dy devem ser finitos');
      const p = await pointer.center(selector);
      const mouse = page && page.mouse;
      if (mouse && typeof mouse.wheel === 'function') {
        await mouse.move(p.x, p.y);
        // touch dy negativo = dedo sobe = conteúdo desce = wheel deltaY positivo
        await mouse.wheel(dx ? -dx : 0, dy ? -dy : 0);
      } else {
        await pointer.swipe(selector, { dx, dy, steps, durationMs });
      }
      return { from: p, dx, dy };
    },
    drag: (origem, destino, options) => pointer.drag(origem, destino, options),
    scroll: (selector, options) => pointer.scroll(selector, options),
  };
}

module.exports = { createTouch, createPointerTouch };
