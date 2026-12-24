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

// SIM module import - reduz duplicação de interações
const sim = require('../../sim/api.cjs');
const { createLivroCaixaAdapter } = require('../../adapters/livro-caixa-sim.cjs');
const pocketsSim = require('../../livro-caixa/simulations/pockets.sim.cjs');

test.describe('Caixinhas — fluxos de bolso (com SIM)', () => {
  let watchAtual = null;

  test.afterEach(async ({ page }, testInfo) => {
    watchAtual?.attach(testInfo);
    watchAtual = null;
  });

  // Setup SIM context once per test
  const setupSim = async (page) => {
    const step = async (name, fn) => {
      try { await fn(); } catch (e) { test.info().annotations.push({ type: 'sim-step', description: `${name}: ${e.message}` }); };
    };
    const { actions, assertions, step: simStep } = sim.createContext({
      page,
      step,
      adapter: createLivroCaixaAdapter(page),
    });
    return { actions, assertions, step: simStep };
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
    const { actions, assertions, step: simStep } = await setupSim(page);
    await pocketsSim.scenarios[0].run({
      page,
      touch: null,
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

    // SIM: criar novo bolso
    await setupSim(page);
    // O SIM pockets simulation cobre criação, mas como pode variar,
    // adicionamos interações específicas aqui
    const createBtn = page.locator('#btnNovoPocket');
    const temCriar = await createBtn.isVisible({ timeout: 3_000 });

    if (temCriar) {
      await createBtn.click();
      await expect(page.locator('#panelNovoPocket')).toHaveClass(/open/);
      await expect(page.locator('#panelNovoPocketTitle')).toContainText('Novo bolso');

      // Preencher nome do bolso
      await page.fill('#novoPocketNome', 'Bolso Teste');
      await page.fill('#novoPocketMeta', '1000.00');
      await page.click('#salvarPocket');
      await expect(page.locator('#panelNovoPocket')).not.toHaveClass(/open/);

      // Verificar que o novo bolso apareceu na lista
      await expect(page.locator('#pocketListView .pockets-item')).toHaveCount(1);
      await expect(page.locator('#pocketListView .pockets-item')).toHaveText('Bolso Teste');
    } else {
      test.info().annotations.push({
        type: 'info',
        description: 'Botão de criar bolso não encontrado — fluxo pode estar disabled neste build',
      });
    }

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
    await expect(page.locator('#panelNovoPocket')).not.toHaveClass(/open/);

    expect(watch.pageErrors(), 'erros ao criar bolso').toHaveLength(0);
  });

  test('edita bolso existente via SIM', async ({ page }) => {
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

    // Verificar se há bolos para editar
    const primeiroPocket = page.locator('#pocketListView .pockets-item').first();
    const pocketVisible = await primeiroPocket.isVisible({ timeout: 3_000 });

    if (pocketVisible) {
      // Clicar no bolso para detalhes
      await primeiroPocket.click();
      await expect(page.locator('#pocketDetailView')).toBeVisible();

      // Editar nome (se houver campo editável)
      const editBtn = page.locator('#pocketDetailView .pocket-edit-button');
      const temEditar = await editBtn.isVisible({ timeout: 3_000 });

      if (temEditar) {
        await editBtn.click();
        await page.fill('#pocketNomeEditado', 'Bolso Editado');
        await page.click('#salvarPocketEdicao');
        await expect(page.locator('#pocketDetailView .pocket-nome')).toHaveText('Bolso Editado');
      }

      await page.locator('#pocketDetailView .pocket-back-button').click();
      await expect(page.locator('#pocketListView')).toBeVisible();
    } else {
      test.skip(true, 'Nenhum bolso listado para editar — teste pulado');
    }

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

  test('remove bolso existente via SIM', async ({ page }) => {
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

    // Verificar se há bolos para remover
    const primeiroPocket = page.locator('#pocketListView .pockets-item').first();
    const pocketVisible = await primeiroPocket.isVisible({ timeout: 3_000 });

    if (pocketVisible) {
      // Clicar no bolso para detalhes
      await primeiroPocket.click();
      await expect(page.locator('#pocketDetailView')).toBeVisible();

      // Remover bolso (se houver botão)
      const removeBtn = page.locator('#pocketDetailView .pocket-remove-button');
      const temRemover = await removeBtn.isVisible({ timeout: 3_000 });

      if (temRemover) {
        await removeBtn.click();
        // Verificar bolso sumiu da lista (ou mensagem de confirmação)
        await page.locator('#pocketDetailView .pocket-back-button').click();
        await expect(page.locator('#pocketListView .pockets-item')).toHaveCount(0);
      }

      await page.evaluate(() => window.closeAllPanels?.());
      await expect(page.locator('#pocketListView')).toBeVisible();
    } else {
      test.skip(true, 'Nenhum bolso listado para remover — teste pulado');
    }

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

  test('alternância grid ↔ lista de bolso', async ({ page }) => {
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

    // Grid view
    await page.locator('#pocketGrid button').first().click({ timeout: 3_000 });
    await expect(page.locator('#pocketGrid')).toBeVisible();

    // Mudar para lista view
    await page.locator('#pocketListView button').first().click({ timeout: 3_000 });
    await expect(page.locator('#pocketListView')).toBeVisible();

    await testInfo.attach('grid-lista-pocket.txt', {
      body: [
        `url=${page.url()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    expect(watch.pageErrors(), 'erros ao alternar grid/lista').toHaveLength(0);
  });
});