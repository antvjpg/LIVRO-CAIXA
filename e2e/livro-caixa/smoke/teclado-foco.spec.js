/* B7 (12/12/2026) — teclado e foco.
 *
 * Convencional: ordem de foco, indicador visível, foco entra no modal e Esc
 * fecha. Não convencional: Shift+Tab (ordem reversa) e prefers-reduced-motion
 * (a navegação por teclado não pode depender de animação). Registra evidência
 * minimizada (tag/id/indicador), sem texto da página. Roda no CI ubuntu. */
'use strict';

const { test, expect } = require('@playwright/test');
const app = require('../../helpers/app');
const { resolveCredentials } = require('../../helpers/env');
const qa = require('../../helpers/qa-account');
const { fixtures } = require('../../fixtures/fixtures');

async function sessaoPronta(page) {
  const creds = resolveCredentials();
  const sessao = await qa.ensureUiSession(page, creds);
  expect(sessao.status, `sessão QA: ${sessao.status}`).toBe('ok');
  await app.waitForDataReady(page);
  await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });
  await app.openTab(page, 'inicio');
}

function lerFoco(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return { tag: 'BODY' };
    const cs = getComputedStyle(el);
    const larguraOutline = parseFloat(cs.outlineWidth) || 0;
    const indicador = (cs.outlineStyle !== 'none' && larguraOutline > 0) || cs.boxShadow !== 'none';
    return {
      tag: el.tagName,
      id: el.id || null,
      indicador,
      visivel: Boolean(el.offsetWidth || el.offsetHeight || el.getClientRects().length),
    };
  });
}

test('B7: foco visível e ordem de teclado na Início (Tab e Shift+Tab)', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await sessaoPronta(page);

  const focos = [];
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    focos.push(await lerFoco(page));
  }
  const reverso = [];
  for (let i = 0; i < 5; i += 1) {
    await page.keyboard.press('Shift+Tab');
    reverso.push(await lerFoco(page));
  }
  await testInfo.attach('foco-inicio.json', { body: JSON.stringify({ focos, reverso }, null, 2), contentType: 'application/json' });

  for (const foco of [...focos, ...reverso].filter((f) => f.tag !== 'BODY')) {
    expect(foco.visivel, `elemento focável invisível: ${JSON.stringify(foco)}`).toBe(true);
    expect(foco.indicador, `sem indicador de foco: ${JSON.stringify(foco)}`).toBe(true);
  }
  expect(focos.some((f) => f.tag !== 'BODY'), 'Tab precisa alcançar algum elemento').toBe(true);
});

test('B7: modal contém foco, fecha com Esc e restaura o gatilho', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await sessaoPronta(page);
  await app.ensureBankExists(page, fixtures.bank.name, fixtures.bank.initial);

  const gatilho = page.locator('#fabAdd');
  await gatilho.focus();
  await app.openNewEntry(page, fixtures.bank.name);
  await expect(page.locator('#panelNovo')).toHaveClass(/open/);

  const dentro = async () => page.evaluate(() => document.getElementById('panelNovo')?.contains(document.activeElement) === true);
  await expect.poll(dentro, { message: 'o foco inicial deve entrar no modal' }).toBe(true);
  const entrou = await dentro();

  /* Também cobre o caso data-no-autofocus: o próprio painel recebe foco.
     Shift+Tab a partir da raiz do diálogo deve ir ao último controle interno,
     nunca escapar para o conteúdo de fundo. */
  await page.locator('#panelNovo').focus();
  await page.keyboard.press('Shift+Tab');
  const raizContida = await dentro();
  expect(raizContida, 'Shift+Tab a partir da raiz do diálogo deve permanecer no modal').toBe(true);

  const contencao = [];
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Tab');
    contencao.push(await dentro());
  }
  const contencaoReversa = [];
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Shift+Tab');
    contencaoReversa.push(await dentro());
  }
  await testInfo.attach('modal-foco.json', { body: JSON.stringify({ entrou, contencao, contencaoReversa }, null, 2), contentType: 'application/json' });

  expect(entrou, 'o foco deve entrar no modal sem Tab manual').toBe(true);
  expect(contencao.every(Boolean), 'Tab não pode escapar do modal').toBe(true);
  expect(contencaoReversa.every(Boolean), 'Shift+Tab não pode escapar do modal').toBe(true);

  await page.keyboard.press('Escape');
  await expect(page.locator('#panelNovo')).not.toHaveClass(/open/, { timeout: 5_000 });
  const focoRetornou = await gatilho.evaluate((el) => document.activeElement === el);
  await testInfo.attach('foco-retorno.json', { body: JSON.stringify({ focoRetornou }), contentType: 'application/json' });
  expect(focoRetornou, 'ao fechar o modal, o foco deve retornar ao gatilho que o abriu').toBe(true);
});

test('B7: teclado funciona com movimento reduzido', async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await sessaoPronta(page);
  await page.keyboard.press('Tab');
  const foco = await lerFoco(page);
  expect(foco.tag).not.toBe('BODY');
  expect(foco.indicador).toBe(true);
});
