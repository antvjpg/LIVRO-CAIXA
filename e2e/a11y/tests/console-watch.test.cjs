'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { watchPage } = require('../../helpers/console-watch.cjs');

function fakePage() {
  const handlers = new Map();
  return {
    on(event, handler) { handlers.set(event, handler); },
    emit(event, payload) { handlers.get(event)?.(payload); },
  };
}

test('console watcher scrubs query values and re-sanitizes raw events before attach', () => {
  const page = fakePage();
  const watch = watchPage(page);
  page.emit('console', { type: () => 'error', text: () => 'falhou https://example.com/x?key=simple-secret' });
  watch.events.push({
    t: new Date().toISOString(),
    category: 'password=simple-secret',
    level: 'password=simple-secret',
    code: 'password=simple-secret',
    origin: 'https://user:pass@example.com/private?foo=simple-secret#frag',
    message: 'password=simple-secret',
  });

  let payload = '';
  watch.attach({ attach: (_name, { body }) => { payload = body; } });

  assert.equal(watch.events[0].message.includes('simple-secret'), false);
  assert.equal(payload.includes('simple-secret'), false);
  assert.equal(payload.includes('user:pass'), false);
  assert.equal(payload.includes('foo='), false);
});

test('console watcher stores only sanitized structured events', () => {
  const page = fakePage();
  const watch = watchPage(page);
  const canary = `CANARY${'a'.repeat(30)}`;

  page.emit('console', { type: () => 'error', text: () => `falhou ${canary} user@example.com` });
  page.emit('pageerror', new Error(`quebrou ${canary}`));
  page.emit('requestfailed', {
    method: () => 'GET',
    url: () => `https://user:pass@example.com/private?token=${canary}#frag`,
    failure: () => ({ errorText: 'net::ERR_FAILED' }),
  });
  page.emit('response', { status: () => 500, url: () => `https://example.com/data?secret=${canary}` });

  const text = JSON.stringify(watch.events);
  assert.ok(!text.includes(canary));
  assert.ok(!text.includes('user@example.com'));
  assert.ok(!text.includes('user:pass'));
  assert.equal(watch.pageErrors().length, 1);
  assert.deepEqual(watch.events.map((e) => e.code), ['CONSOLE_ERROR', 'PAGE_ERROR', 'REQUEST_FAILED', 'HTTP_ERROR']);
  assert.equal(watch.events[2].origin, 'https://example.com/private');
  assert.equal(watch.events[3].origin, 'https://example.com/data');
  assert.ok(watch.events.every((e) => 'message' in e && !('text' in e)));
  assert.notEqual(watch.events[0].level, 'PASS');
});
