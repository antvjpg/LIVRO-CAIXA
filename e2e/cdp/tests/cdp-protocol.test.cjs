'use strict';

/* C.O.D.E. CDP — testes do núcleo de protocolo com sessão fake.
 * Não abre navegador: valida contrato, ack do screencast e contabilização. */

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const {
  validateSession,
  evaluate,
  captureScreenshot,
  startScreencast,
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
