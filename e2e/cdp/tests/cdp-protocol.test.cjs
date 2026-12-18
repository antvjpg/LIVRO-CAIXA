'use strict';

/* C.O.D.E. CDP — testes do núcleo de protocolo com sessão fake.
 * Não abre navegador: valida contrato, ack do screencast e contabilização. */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const {
  validateSession,
  evaluate,
  captureScreenshot,
  startScreencast,
  waitForEvent,
  collectEvents,
  navigateAndWait,
  setViewport,
  captureSnapshot,
  recordScreencast,
} = require('../core/cdp-protocol.cjs');

function fakeSession({ respostas = {} } = {}) {
  const emissor = new EventEmitter();
  const chamadas = [];
  return {
    chamadas,
    send: async (method, params) => {
      chamadas.push({ method, params });
      const r = respostas[method];
      if (r instanceof Error) throw r;
      return typeof r === 'function' ? r(params) : r;
    },
    on: (event, listener) => emissor.on(event, listener),
    off: (event, listener) => emissor.off(event, listener),
    emitir: (event, payload) => emissor.emit(event, payload),
    ouvintes: (event) => emissor.listenerCount(event),
  };
}

const tick = () => new Promise((r) => setImmediate(r));

test('validateSession exige send e on', () => {
  assert.throws(() => validateSession(null, 'x'), /sessão CDP/);
  assert.throws(() => validateSession({ send() {} }, 'x'), /on\(event, listener\)/);
  assert.equal(validateSession({ send() {}, on() {} }, 'x').send instanceof Function, true);
});

test('evaluate devolve value e encaminha parâmetros', async () => {
  const s = fakeSession({ respostas: { 'Runtime.evaluate': { result: { value: 42 } } } });
  assert.deepEqual(await evaluate(s, '6*7'), { value: 42 });
  assert.deepEqual(s.chamadas[0], {
    method: 'Runtime.evaluate',
    params: { expression: '6*7', awaitPromise: true, returnByValue: true },
  });
});

test('evaluate devolve error em exceptionDetails', async () => {
  const s = fakeSession({
    respostas: { 'Runtime.evaluate': { exceptionDetails: { text: 'boom', exception: { description: 'Error: boom' } } } },
  });
  assert.deepEqual(await evaluate(s, 'throw 1'), { error: 'Error: boom' });
});

test('evaluate devolve error quando o send lança', async () => {
  const s = fakeSession({ respostas: { 'Runtime.evaluate': new Error('sem sessão') } });
  assert.deepEqual(await evaluate(s, '1'), { error: 'sem sessão' });
});

test('evaluate rejeita expressão vazia', async () => {
  const s = fakeSession();
  await assert.rejects(() => evaluate(s, '   '), TypeError);
});

test('captureScreenshot devolve Buffer e repassa clip', async () => {
  const s = fakeSession({ respostas: { 'Page.captureScreenshot': { data: Buffer.from('png-fake').toString('base64') } } });
  const clip = { x: 0, y: 0, width: 10, height: 10, scale: 1 };
  const buf = await captureScreenshot(s, { clip });
  assert.equal(Buffer.isBuffer(buf), true);
  assert.equal(buf.toString(), 'png-fake');
  assert.deepEqual(s.chamadas[0].params, { format: 'png', clip });
});

test('captureScreenshot falha sem data', async () => {
  const s = fakeSession({ respostas: { 'Page.captureScreenshot': {} } });
  await assert.rejects(() => captureScreenshot(s), /sem data/);
});

test('startScreencast valida onFrame', async () => {
  const s = fakeSession();
  await assert.rejects(() => startScreencast(s), TypeError);
});

test('startScreencast faz ack de cada quadro e stop é idempotente', async () => {
  const s = fakeSession();
  const quadros = [];
  const rec = await startScreencast(s, { onFrame: (q) => quadros.push(q), maxWidth: 390 });
  assert.deepEqual(s.chamadas[0], {
    method: 'Page.startScreencast',
    params: { format: 'jpeg', quality: 80, everyNthFrame: 1, maxWidth: 390 },
  });
  s.emitir('Page.screencastFrame', { data: 'AAA', sessionId: 7, metadata: { timestamp: 1 } });
  s.emitir('Page.screencastFrame', { data: 'BBB', sessionId: 8, metadata: { timestamp: 2 } });
  await tick();
  assert.equal(quadros.length, 2);
  const acks = s.chamadas.filter((c) => c.method === 'Page.screencastFrameAck');
  assert.deepEqual(acks.map((a) => a.params), [{ sessionId: 7 }, { sessionId: 8 }]);
  await rec.stop();
  await rec.stop();
  assert.equal(s.chamadas.filter((c) => c.method === 'Page.stopScreencast').length, 1);
  assert.equal(s.ouvintes('Page.screencastFrame'), 0);
  assert.deepEqual(rec.estatisticas, { quadros: 2, falhasAck: 0, falhasHandler: 0, ultimaFalha: null });
});

test('startScreencast faz ack mesmo quando onFrame lança', async () => {
  const s = fakeSession();
  const rec = await startScreencast(s, { onFrame: () => { throw new Error('handler quebrou'); } });
  s.emitir('Page.screencastFrame', { data: 'AAA', sessionId: 1 });
  await tick();
  assert.equal(s.chamadas.filter((c) => c.method === 'Page.screencastFrameAck').length, 1);
  assert.equal(rec.estatisticas.falhasHandler, 1);
  assert.match(rec.estatisticas.ultimaFalha.message, /handler quebrou/);
  await rec.stop();
});

test('startScreencast contabiliza falha de ack', async () => {
  const s = fakeSession({ respostas: { 'Page.screencastFrameAck': new Error('ack recusado') } });
  const rec = await startScreencast(s, { onFrame: () => {} });
  s.emitir('Page.screencastFrame', { data: 'AAA', sessionId: 2 });
  await tick();
  assert.equal(rec.estatisticas.falhasAck, 1);
  assert.match(rec.estatisticas.ultimaFalha.message, /ack recusado/);
  await rec.stop();
});

test('startScreencast remove ouvinte quando o start falha', async () => {
  const s = fakeSession({ respostas: { 'Page.startScreencast': new Error('sem permissão') } });
  await assert.rejects(() => startScreencast(s, { onFrame: () => {} }), /sem permissão/);
  assert.equal(s.ouvintes('Page.screencastFrame'), 0);
});

test('waitForEvent resolve no payload e remove o ouvinte', async () => {
  const s = fakeSession();
  const p = waitForEvent(s, 'Page.loadEventFired');
  s.emitir('Page.loadEventFired', { timestamp: 1 });
  assert.deepEqual(await p, { timestamp: 1 });
  assert.equal(s.ouvintes('Page.loadEventFired'), 0);
});

test('waitForEvent respeita predicate', async () => {
  const s = fakeSession();
  const p = waitForEvent(s, 'X', { predicate: (v) => v.ok });
  s.emitir('X', { ok: false });
  assert.equal(s.ouvintes('X'), 1);
  s.emitir('X', { ok: true });
  assert.deepEqual(await p, { ok: true });
});

test('waitForEvent rejeita no timeout e limpa', async () => {
  const s = fakeSession();
  await assert.rejects(() => waitForEvent(s, 'X', { timeoutMs: 10 }), /timeout/);
  assert.equal(s.ouvintes('X'), 0);
});

test('waitForEvent rejeita se o predicate lançar', async () => {
  const s = fakeSession();
  const p = waitForEvent(s, 'X', { predicate: () => { throw new Error('predicado'); } });
  s.emitir('X', {});
  await assert.rejects(() => p, /predicado/);
  assert.equal(s.ouvintes('X'), 0);
});

test('collectEvents acumula e stop é idempotente', () => {
  const s = fakeSession();
  const c = collectEvents(s, 'Runtime.consoleAPICalled');
  s.emitir('Runtime.consoleAPICalled', { a: 1 });
  s.emitir('Runtime.consoleAPICalled', { a: 2 });
  assert.equal(c.eventos.length, 2);
  c.stop();
  c.stop();
  assert.equal(s.ouvintes('Runtime.consoleAPICalled'), 0);
  assert.equal(c.eventos.length, 2);
});

test('navigateAndWait espera o load e propaga errorText', async () => {
  const s = fakeSession({ respostas: { 'Page.navigate': {} } });
  const p = navigateAndWait(s, 'http://app/index.html');
  s.emitir('Page.loadEventFired', {});
  await p;
  assert.deepEqual(s.chamadas[0], {
    method: 'Page.navigate',
    params: { url: 'http://app/index.html' },
  });

  const erro = fakeSession({ respostas: { 'Page.navigate': { errorText: 'ERR_NAME_NOT_RESOLVED' } } });
  await assert.rejects(
    () => navigateAndWait(erro, 'http://x', { timeoutMs: 10 }),
    /ERR_NAME_NOT_RESOLVED/
  );
});

test('setViewport valida e encaminha', async () => {
  const s = fakeSession();
  await setViewport(s, { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  assert.deepEqual(s.chamadas[0], {
    method: 'Emulation.setDeviceMetricsOverride',
    params: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  });
  await assert.rejects(() => setViewport(s, { width: 0, height: 844 }), TypeError);
});

test('captureSnapshot devolve MHTML e falha sem data', async () => {
  const s = fakeSession({ respostas: { 'Page.captureSnapshot': { data: '<html></html>' } } });
  assert.equal(await captureSnapshot(s), '<html></html>');
  const vazio = fakeSession({ respostas: { 'Page.captureSnapshot': {} } });
  await assert.rejects(() => captureSnapshot(vazio), /sem data/);
});

test('recordScreencast grava frames, respeita maxFrames e para', async () => {
  const s = fakeSession();
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-screencast-'));
  try {
    const rec = await recordScreencast(s, { outDir, maxFrames: 2 });
    s.emitir('Page.screencastFrame', { data: Buffer.from('a').toString('base64'), sessionId: 1 });
    s.emitir('Page.screencastFrame', { data: Buffer.from('b').toString('base64'), sessionId: 2 });
    s.emitir('Page.screencastFrame', { data: Buffer.from('c').toString('base64'), sessionId: 3 });
    await tick();
    assert.deepEqual(rec.arquivos.map((f) => path.basename(f)), ['000001.jpg', '000002.jpg']);
    assert.equal(fs.readFileSync(rec.arquivos[0], 'utf8'), 'a');
    const stats = await rec.stop();
    assert.equal(stats.quadros, 3);
    assert.equal(stats.arquivos.length, 2);
    assert.equal(s.chamadas.filter((c) => c.method === 'Page.screencastFrameAck').length, 3);
    await rec.stop();
    assert.equal(s.chamadas.filter((c) => c.method === 'Page.stopScreencast').length, 1);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});
