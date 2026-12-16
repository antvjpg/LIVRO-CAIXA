/* B7 (11/12/2026) — interrupção física real.
 *
 * Não basta uma Promise rejeitada ou um status "cancelled": o teste inicia uma
 * operação longa na página, fecha o contexto e exige que a operação seja
 * efetivamente interrompida. Depois comprova que o navegador continua utilizável
 * e que uma nova execução não herda estado da anterior.
 *
 * Roda no CI ubuntu (Playwright); no Termux é NOT RUN. */
'use strict';

const { test, expect } = require('@playwright/test');
const { runAxe } = require('../../a11y/runtime/axe-runner.cjs');
const http = require('node:http');

test('B7 CAN-02 (harness): fechar o contexto interrompe a operação em andamento', async ({ browser }) => {
  test.setTimeout(90_000);
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('about:blank');

  let erro = null;
  const operacao = page
    .evaluate(() => new Promise((resolve) => setTimeout(resolve, 60_000)))
    .then(() => 'concluiu')
    .catch((error) => { erro = error; return 'interrompeu'; });

  await page.waitForTimeout(300);
  await context.close();
  const desfecho = await operacao;

  expect(desfecho).toBe('interrompeu');
  expect(erro).not.toBeNull();

  /* Nenhuma continuação em segundo plano: um novo contexto funciona e o
     estado anterior não é herdado. */
  const novo = await browser.newContext();
  try {
    const novaPagina = await novo.newPage();
    await novaPagina.goto('about:blank');
    expect(await novaPagina.evaluate(() => document.readyState)).toBe('complete');
  } finally {
    await novo.close();
  }
});


test('B7 CAN-01: cancelamento pré-launch não cria browser', async () => {
  const controller = new AbortController();
  controller.abort();
  let launches = 0;
  const resultado = await runAxe({
    url: 'http://127.0.0.1:8000/index.html',
    signal: controller.signal,
    browserType: { launch: async () => { launches += 1; throw new Error('launch não deveria ocorrer'); } },
  });
  expect(launches).toBe(0);
  expect(resultado.error?.name).toBe('AbortError');
  expect(resultado.ownership).toBeNull();
  expect(resultado.cleanup).toBeNull();
});

test('B7 CAN-03 (harness): fechar o contexto impede continuação assíncrona', async ({ browser }) => {
  test.setTimeout(30_000);
  const context = await browser.newContext();
  const page = await context.newPage();
  let chamadasPosteriores = 0;
  await page.exposeFunction('registrarEfeitoPosterior', () => { chamadasPosteriores += 1; });
  await page.goto('about:blank');
  await page.evaluate(() => {
    window.__b7Started = true;
    window.__b7Operation = new Promise((resolve) => {
      setTimeout(async () => {
        await window.registrarEfeitoPosterior();
        resolve('concluiu');
      }, 1_000);
    });
  });
  await page.waitForFunction(() => window.__b7Started === true);
  const operacao = page.evaluate(() => window.__b7Operation);
  const desfecho = operacao.then(
    () => ({ status: 'resolved' }),
    (error) => ({ status: 'rejected', name: error?.name || 'Error' }),
  );
  await context.close();
  expect((await desfecho).status).toBe('rejected');
  await new Promise((resolve) => setTimeout(resolve, 150));
  expect(chamadasPosteriores).toBe(0);
});

test('B7 CAN-04 (harness): falha primária permanece identificável após fechar o contexto', async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('about:blank');
  let falhaPrimaria;
  try {
    await page.evaluate(() => { throw new Error('falha-primaria-controlada'); });
  } catch (error) {
    falhaPrimaria = error;
  }
  await context.close();
  expect(falhaPrimaria).toBeTruthy();
  expect(falhaPrimaria.message).toContain('falha-primaria-controlada');
});

test('B7 CAN-05 (harness): nova tentativa usa contexto limpo após interrupção', async ({ browser }) => {
  const contextoAnterior = await browser.newContext();
  const paginaAnterior = await contextoAnterior.newPage();
  const origin = process.env.CODE_BASE_URL || `http://127.0.0.1:${process.env.CODE_PORT || 8000}`;
  await paginaAnterior.goto(origin);
  await paginaAnterior.evaluate(() => { localStorage.setItem('b7-cancel-marker', 'stale'); });
  await paginaAnterior.evaluate(() => {
    window.__b7Started = true;
    window.__b7Operation = new Promise((resolve) => setTimeout(resolve, 5_000));
  });
  await paginaAnterior.waitForFunction(() => window.__b7Started === true);
  const operacao = paginaAnterior.evaluate(() => window.__b7Operation);
  const desfecho = operacao.then(
    () => ({ status: 'resolved' }),
    (error) => ({ status: 'rejected', name: error?.name || 'Error' }),
  );
  await contextoAnterior.close();
  expect((await desfecho).status).toBe('rejected');

  const novoContexto = await browser.newContext();
  try {
    const novaPagina = await novoContexto.newPage();
    await novaPagina.goto(origin);
    expect(await novaPagina.evaluate(() => localStorage.getItem('b7-cancel-marker'))).toBeNull();
  } finally {
    await novoContexto.close();
  }
});

test('B7 CAN-06 (harness): fechar sessão encerra todas as páginas ativas', async ({ browser }) => {
  const context = await browser.newContext();
  const primeira = await context.newPage();
  const segunda = await context.newPage();
  await Promise.all([primeira.goto('about:blank'), segunda.goto('about:blank')]);
  await Promise.all([
    primeira.evaluate(() => { window.__b7Started = true; window.__b7Operation = new Promise((resolve) => setTimeout(resolve, 5_000)); }),
    segunda.evaluate(() => { window.__b7Started = true; window.__b7Operation = new Promise((resolve) => setTimeout(resolve, 5_000)); }),
  ]);
  await Promise.all([
    primeira.waitForFunction(() => window.__b7Started === true),
    segunda.waitForFunction(() => window.__b7Started === true),
  ]);
  const operacoes = [
    primeira.evaluate(() => window.__b7Operation),
    segunda.evaluate(() => window.__b7Operation),
  ].map((operation) => operation.then(
    () => ({ status: 'resolved' }),
    (error) => ({ status: 'rejected', name: error?.name || 'Error' }),
  ));
  await context.close();
  const desfechos = await Promise.all(operacoes);
  expect(desfechos.map((item) => item.status)).toEqual(['rejected', 'rejected']);
  expect(primeira.isClosed()).toBe(true);
  expect(segunda.isClosed()).toBe(true);
});


test('B7 CAN-07 (limite): fechar o cliente não desfaz efeito externo já aceito', async ({ browser }) => {
  test.setTimeout(30_000);
  let efeitosConfirmados = 0;
  let sinalAceito;
  let sinalConcluido;
  const aceito = new Promise((resolve) => { sinalAceito = resolve; });
  const concluido = new Promise((resolve) => { sinalConcluido = resolve; });
  const server = http.createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/efeito-controlado') {
      res.writeHead(404).end();
      return;
    }
    sinalAceito();
    setTimeout(() => {
      efeitosConfirmados += 1;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ committed: true }));
      sinalConcluido();
    }, 150);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${address.port}/`);
    const requisicao = page.evaluate(() => fetch('/efeito-controlado', { method: 'POST' })).catch(() => null);
    await aceito;
    await context.close();
    await requisicao;
    await concluido;
    expect(efeitosConfirmados).toBe(1);
  } finally {
    await context.close().catch(() => {});
    await new Promise((resolve) => server.close(resolve));
  }
});
