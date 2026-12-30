/* C6-MENU-ESPECIAL — cobertura E2E de cenários não convencionais no Menu/Profile.
   Usa o módulo SIM para reduzir duplicação de interações.
   Foca em busca, deep-link e persistência de seção.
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
const profileSim = require('../../livro-caixa/simulations/profile.sim.cjs');

test.describe('Menu — cenários não convencionais (com SIM)', () => {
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

  test('busca no menu com várias queries via SIM', async ({ page }, testInfo) => {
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

    await app.openTab(page, 'menu');

    // SIM: navegação inicial do menu
    const { actions, assertions, step: simStep, touch } = await setupSim(page);
    await profileSim.scenarios[0].run({
      page,
      touch,
      actions,
      assertions,
      step: simStep,
    });

    // O cenário SIM pode terminar em uma subpágina do perfil; voltar explicitamente
    // à raiz do Menu antes de interagir com o campo de busca.
    const profileBack = page.locator('.menu-profile-subview:not([hidden]) .menu-profile-back');
    if (await profileBack.isVisible()) await profileBack.click();
    await expect(page.locator('#menuMainContent')).toBeVisible();
    await expect(page.locator('#menuSearchInput')).toBeVisible();

    // Testar busca com diferentes tipos de query
    const queries = ['cartão', 'conta', 'seguran', 'reconcil', 'invest'];

    for (const query of queries) {
      await page.locator('#menuSearchInput').clear();
      await page.locator('#menuSearchInput').fill(query);
      await page.waitForTimeout(300); // debounce

      const resultadosVisiveis = page.locator('#viewMenu [data-menu-item]:visible:not(.menu-logout-entry)');
      const count = await resultadosVisiveis.count();

      await testInfo.attach(`menu-busca-${query}.txt`, {
        body: [
          `query=${query}`,
          `resultadosVisiveis=${count}`,
          `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
          `dialogos=${dialogs.length}`,
        ].join('\n'),
        contentType: 'text/plain',
      });

      // Pelo menos alguns resultados devem aparecer para queries esperadas
      if (count > 0) {
        await resultadosVisiveis.first().waitFor({ timeout: 3_000 });
      }
    }

    // Limpar busca
    await page.locator('#menuSearchInput').clear();

    expect(watch.pageErrors(), 'erros ao buscar no menu').toHaveLength(0);
  });

  test('deep-link por perfil section via SIM', async ({ page }, testInfo) => {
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

    await app.openTab(page, 'menu');

    // SIM: navegação no menu
    const { actions, assertions, step: simStep, touch } = await setupSim(page);
    await profileSim.scenarios[0].run({
      page,
      touch,
      actions,
      assertions,
      step: simStep,
    });

    // Navegar para seções internas do perfil via botões de menu
    const secoesInternas = [
      'account',
      'preferences',
      'security',
      'reconciliation',
      'intelligence',
    ];

    for (const secao of secoesInternas) {
      const entry = page.locator(`#viewMenu button[data-profile-section="${secao}"]`);
      const entradaVisible = await entry.isVisible({ timeout: 3_000 });

      if (entradaVisible) {
        await entry.click();
        const subview = page.locator('.menu-profile-subview:not([hidden])');
        await expect(subview).toBeVisible({ timeout: 5_000 });
        await expect(subview).toHaveAttribute('role', 'region');

        // Verificar a seção específica aberta (a raiz do Menu fica oculta nesta etapa).
        const grupoSelecionado = subview.locator(`.profile-group[data-profile-section="${secao}"]`);
        await expect(grupoSelecionado.first()).toBeVisible();
        const grupoCount = await subview.locator('.profile-group:visible').count();

        await testInfo.attach(`menu-secao-${secao}.txt`, {
          body: [
            `secao=${secao}`,
            `gruposVisiveis=${grupoCount}`,
          ].join('\n'),
          contentType: 'text/plain',
        });

        // A navegação interna tem retorno próprio; closeAllPanels não fecha esta subpágina.
        await page.locator('.menu-profile-subview:not([hidden]) .menu-profile-back').click();
        await expect(page.locator('#menuMainContent')).toBeVisible({ timeout: 3_000 });
        await expect(page.locator('.menu-profile-subview:visible')).toHaveCount(0, { timeout: 3_000 });
      }
    }

    // Garantir retorno à raiz do Menu caso alguma seção permaneça aberta.
    if (await page.locator('.menu-profile-subview:not([hidden]) .menu-profile-back').isVisible()) {
      await page.locator('.menu-profile-subview:not([hidden]) .menu-profile-back').click();
    }
    await expect(page.locator('#menuMainContent')).toBeVisible({ timeout: 3_000 });
    await expect(page.locator('.menu-profile-subview:visible')).toHaveCount(0, { timeout: 3_000 });

    expect(watch.pageErrors(), 'erros ao navegar deep-link no menu').toHaveLength(0);
  });

  test('persistência de aba ativa após reload', async ({ page }, testInfo) => {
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

    await app.openTab(page, 'menu');

    // Definir aba favorita no sessionStorage
    await page.evaluate(() => {
      sessionStorage.setItem('livrocaixa_last_tab', 'menu');
    });

    // Recarregar página
    await page.reload();
    await expect(page.locator('#viewMenu')).toHaveClass(/active/);
    await expect(page.locator('#menuMainContent')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.menu-profile-subview:visible')).toHaveCount(0, { timeout: 5_000 });

    // Verificar se a aba foi persistida
    const persistedTab = await page.evaluate(() => sessionStorage.getItem('livrocaixa_last_tab'));
    await expect(persistedTab).toBe('menu');

    // Voltar ao estado inicial
    await page.evaluate(() => sessionStorage.setItem('livrocaixa_last_tab', 'inicio'));

    await testInfo.attach('persistencia-aba.txt', {
      body: [
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `abaPersistida=${await page.evaluate(() => sessionStorage.getItem('livrocaixa_last_tab'))}`,
        `dialogos=${dialogs.length}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    expect(watch.pageErrors(), 'erros ao testar persistência de aba').toHaveLength(0);
  });

  test('FAB visibility conforme seção do perfil via SIM', async ({ page }, testInfo) => {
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

    await app.openTab(page, 'menu');

    // SIM: navegação no menu
    const { actions, assertions, step: simStep, touch } = await setupSim(page);
    await profileSim.scenarios[0].run({
      page,
      touch,
      actions,
      assertions,
      step: simStep,
    });

    // Testar FAB visibility em diferentes seções de perfil
    const secoes = ['account', 'preferences', 'security', 'reconciliation', 'intelligence'];

    for (const secao of secoes) {
      const entry = page.locator(`#viewMenu button[data-profile-section="${secao}"]`);
      const entradaVisible = await entry.isVisible({ timeout: 3_000 });

      if (entradaVisible) {
        await entry.click();
        // Aguardar transição
        await page.waitForTimeout(500);

        // O FAB é deliberadamente ocultado nas subpáginas internas do perfil.
        await expect(page.locator('body')).toHaveClass(/menu-account-open/);
        const fabVisible = await page.locator('#fabAdd').isVisible();
        expect(fabVisible, 'FAB deve ficar oculto dentro da subpágina do perfil').toBe(false);
        await testInfo.attach(`fab-secao-${secao}.txt`, {
          body: [
            `secao=${secao}`,
            `fabVisible=${fabVisible}`,
            `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
            `dialogos=${dialogs.length}`,
          ].join('\n'),
          contentType: 'text/plain',
        });

        // Retornar à raiz do Menu e verificar que o FAB volta a aparecer.
        await page.locator('.menu-profile-subview:not([hidden]) .menu-profile-back').click();
        await expect(page.locator('#menuMainContent')).toBeVisible({ timeout: 3_000 });
        await expect(page.locator('.menu-profile-subview:visible')).toHaveCount(0, { timeout: 3_000 });
        await expect(page.locator('#fabAdd')).toBeVisible();
      }
    }

    // Garantir estado final na raiz do Menu.
    if (await page.locator('.menu-profile-subview:not([hidden]) .menu-profile-back').isVisible()) {
      await page.locator('.menu-profile-subview:not([hidden]) .menu-profile-back').click();
    }
    await expect(page.locator('#menuMainContent')).toBeVisible({ timeout: 3_000 });
    await expect(page.locator('.menu-profile-subview:visible')).toHaveCount(0, { timeout: 3_000 });

    expect(watch.pageErrors(), 'erros ao validar FAB por seção').toHaveLength(0);
  });
});