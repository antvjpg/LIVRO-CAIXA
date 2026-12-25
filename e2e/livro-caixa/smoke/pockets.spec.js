/* C6-POCKETS-01 — cobertura E2E focada em bolso (pocket).
   Usa o módulo SIM para reduzir duplicação de interações.
   Extrai e foco os fluxos de bolso do abas-principais.spec.js,
   garantindo cobertura independente e mais legível.
   @type {import('@playwright/test').TestFunction[]}
 */
'use strict';

const { test, expect } = require('@playwright/test');
const identity = require('../../helpers/api.cjs').identity;
const app = require('../../api.cjs').helpers.app;
const { watchPage } = require('../../helpers/console-watch');
const { resolveCredentials } = require('../../helpers/env');
const qa = require('../../helpers/qa-account');
const { resetQaAntesDaSuite } = require('../../helpers/qa-suite-reset.cjs');

// SIM module import - reduz duplicação de interações
const sim = require('../../sim/api.cjs');
const { createLivroCaixaAdapter } = require('../../adapters/livro-caixa-sim.cjs');
const pocketsSim = require('../../livro-caixa/simulations/pockets.sim.cjs');

test.describe('Caixinhas — fluxos de bolso (com SIM)', () => {
  resetQaAntesDaSuite();
  let watchAtual = null;

  test.afterEach(async ({ page }, testInfo) => {
    watchAtual?.attach(testInfo);
    watchAtual = null;
  });

  // Setup SIM context once per test
  const setupSim = async (page) => {
    const step = async (name, fn) => {
      try {
        await fn();
      } catch (e) {
        test.info().annotations.push({ type: 'sim-step', description: `${name}: ${e.message}` });
        throw e;
      }
    };
    const { actions, assertions, step: simStep, touch } = sim.createContext({
      page,
      step,
      adapter: createLivroCaixaAdapter(page),
    });
    return { actions, assertions, step: simStep, touch };
  };

  // Garante uma caixinha pelo fluxo real da UI (usada também como fixture).
  const criarPocket = async (page, nome) => {
    const createBtn = page.locator('#fabAdd');
    const temCriar = await createBtn.isVisible({ timeout: 3_000 });
    expect(temCriar, 'FAB de criação deve estar disponível em Caixinhas').toBe(true);
    await createBtn.click();
    await expect(page.locator('#panelPocket')).toHaveClass(/open/);
    await expect(page.locator('#panelPocketTitle')).toContainText('Nova Caixinha');
    await page.fill('#pNome', nome);
    await page.fill('#pMetaValor', '1000,00');
    await page.locator('#pSalvar').click();
    await expect(page.locator('#panelPocket')).not.toHaveClass(/open/);
    return { temCriar };
  };

  test('abre a sessão QA e valida a aba Pockets (Caixinhas) via SIM', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(
        true,
        `BLOCKED: sem sessão QA — ${sessao.error} | ${sessao.hint || ''}`
      );
    }

    if (creds) await expect(page.locator('#userBar')).toContainText(creds.email, { timeout: 20_000 });

    await app.waitForDataReady(page);
    await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });

    // SIM: abrir Pockets e validar estrutura
    const { actions, assertions, step: simStep, touch } = await setupSim(page);
    await pocketsSim.scenarios[0].run({
      page,
      touch,
      actions,
      assertions,
      step: simStep,
    });

    // Validações adicionais após SIM setup
    await expect(page.locator('#viewPockets')).toHaveClass(/active/);
    await expect(page.locator('#pocketsTitle')).toHaveText('Caixinhas');

    for (const selector of ['#pocketBalanceStrip', '#pocketListView', '#pocketGrid']) {
      await expect(page.locator(selector)).toBeVisible();
    }

    // Validar item de bolso na grid (se existir)
    const pocket = page.locator('#pocketGrid .pockets-item').first();
    if (await pocket.isVisible()) {
      await pocket.click();
      await expect(page.locator('#pocketDetailView')).toBeVisible();
      await expect(page.locator('#pocketDetailView .pocket-detail-balance')).toBeVisible();
      await expect(page.locator('#pocketDetailView .pocket-detail-history')).toBeVisible();
      await page.locator('#pocketDetailView .pocket-back-button').click();
      await expect(page.locator('#pocketListView')).toBeVisible();
    }

    await testInfo.attach('diagnostico-pockets.txt', {
      body: [
        `origin=${(() => { try { return new URL(page.url()).origin; } catch { return 'n/d'; } })()}`,
        `rota=${(() => { try { return new URL(page.url()).pathname; } catch { return 'n/d'; } })()}`,
        `titulo=${await page.title()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `aba=${await page.locator('body').getAttribute('data-tab')}`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    expect(watch.pageErrors(), 'erros não tratados na aba Pockets').toHaveLength(0);
  });

  test('cria novo bolso via SIM', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(
        true,
        `BLOCKED: sem sessão QA — ${sessao.error} | ${sessao.hint || ''}`
      );
    }

    if (creds) await expect(page.locator('#userBar')).toContainText(creds.email, { timeout: 20_000 });

    await app.waitForDataReady(page);
    await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });

    await app.openTab(page, 'pockets');

    // Criar pela ação global real da aba Caixinhas.
    const pocketsBefore = await page.locator('#pocketGrid .pockets-item').count();
    const nomeTeste = `Caixinha E2E ${Date.now()}`;
    const { temCriar } = await criarPocket(page, nomeTeste);

    // Preserva caixinhas preexistentes e comprova a inclusão de exatamente uma.
    await expect(page.locator('#pocketGrid .pockets-item')).toHaveCount(pocketsBefore + 1);
    await expect(page.locator('#pocketGrid .pockets-item').filter({ hasText: nomeTeste })).toBeVisible();

    await testInfo.attach('criacao-pocket.txt', {
      body: [
        `url=${page.url()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `temCriar=${temCriar}`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    // Fechar painéis abertos
    await page.evaluate(() => window.closeAllPanels?.());
    await expect(page.locator('#panelPocket')).not.toHaveClass(/open/);

    expect(watch.pageErrors(), 'erros ao criar bolso').toHaveLength(0);
  });

  test('edita bolso existente via SIM', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(
        true,
        `BLOCKED: sem sessão QA — ${sessao.error} | ${sessao.hint || ''}`
      );
    }

    if (creds) await expect(page.locator('#userBar')).toContainText(creds.email, { timeout: 20_000 });

    await app.waitForDataReady(page);
    await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });

    await app.openTab(page, 'pockets');

    // Sem caixinha prévia, cria a fixture pelo fluxo real em vez de pular o teste.
    const primeiroPocket = page.locator('#pocketListView .pockets-item').first();
    if (!(await primeiroPocket.isVisible({ timeout: 3_000 }))) {
      await criarPocket(page, `Fixture Edição ${Date.now()}`);
    }
    await expect(primeiroPocket).toBeVisible();

    // Clicar no bolso para detalhes
    await primeiroPocket.click();
    await expect(page.locator('#pocketDetailView')).toBeVisible();

    // Editar pelo formulário compartilhado real da caixinha.
    const editBtn = page.locator('#pocketDetailView button[aria-label="Editar caixinha"]');
    await expect(editBtn).toBeVisible();
    await editBtn.click();
    await expect(page.locator('#panelPocket')).toHaveClass(/open/);
    await expect(page.locator('#panelPocketTitle')).toContainText('Editar Caixinha');
    const nomeEditado = `Caixinha Editada ${Date.now()}`;
    await page.fill('#pNome', nomeEditado);
    await page.locator('#pSalvar').click();
    await expect(page.locator('#panelPocket')).not.toHaveClass(/open/);
    await expect(page.locator('#pocketDetailView .pocket-detail-heading h3')).toHaveText(nomeEditado);

    await page.locator('#pocketDetailView .pocket-back-button').click();
    await expect(page.locator('#pocketListView')).toBeVisible();

    await testInfo.attach('edicao-pocket.txt', {
      body: [
        `url=${page.url()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    // Fechar painéis
    await page.evaluate(() => window.closeAllPanels?.());
    await expect(page.locator('#pocketListView')).toBeVisible();

    expect(watch.pageErrors(), 'erros ao editar bolso').toHaveLength(0);
  });

  test('remove bolso existente via SIM', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(
        true,
        `BLOCKED: sem sessão QA — ${sessao.error} | ${sessao.hint || ''}`
      );
    }

    if (creds) await expect(page.locator('#userBar')).toContainText(creds.email, { timeout: 20_000 });

    await app.waitForDataReady(page);
    await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });

    await app.openTab(page, 'pockets');

    // Excluir uma caixinha existente pelo controle real do detalhe.
    const cards = page.locator('#pocketGrid .pockets-item');
    let countBefore = await cards.count();
    if (countBefore === 0) {
      await criarPocket(page, `Fixture Exclusão ${Date.now()}`);
      await expect(cards).toHaveCount(1);
      countBefore = 1;
    }

    await cards.first().click();
    await expect(page.locator('#pocketDetailView')).toBeVisible();
    const removeBtn = page.locator('#pocketDetailView button[aria-label="Excluir caixinha"]');
    await expect(removeBtn).toBeVisible();
    await removeBtn.click();
    await expect(page.locator('#pocketGrid .pockets-item')).toHaveCount(countBefore - 1);
    await expect(page.locator('#pocketListView')).toBeVisible();

    await testInfo.attach('remocao-pocket.txt', {
      body: [
        `url=${page.url()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    expect(watch.pageErrors(), 'erros ao remover bolso').toHaveLength(0);
  });

  test('renderização da grade responsiva de caixinhas', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(
        true,
        `BLOCKED: sem sessão QA — ${sessao.error} | ${sessao.hint || ''}`
      );
    }

    if (creds) await expect(page.locator('#userBar')).toContainText(creds.email, { timeout: 20_000 });

    await app.waitForDataReady(page);
    await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });

    await app.openTab(page, 'pockets');
    await page.evaluate(() => window.closeAllPanels?.());
    await expect(page.locator('#modalOverlay')).not.toHaveClass(/open/);

    // A tela atual possui uma única grade responsiva; não há alternância grade/lista.
    const grid = page.locator('#pocketGrid');
    await expect(grid).toBeVisible();
    const items = grid.locator('.pockets-item');
    const itemCount = await items.count();
    if (itemCount > 0) await expect(items.first()).toBeVisible();

    await testInfo.attach('grid-lista-pocket.txt', {
      body: [
        `url=${page.url()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `itensNaGrade=${itemCount}`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    expect(watch.pageErrors(), 'erros ao renderizar grade de caixinhas').toHaveLength(0);
  });
});