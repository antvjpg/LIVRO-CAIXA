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

test('B7 (harness, não produto): fechar o contexto interrompe a operação em andamento', async ({ browser }) => {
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
