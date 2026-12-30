/* C.O.D.E. — cobertura E2E das cinco áreas principais após o redesign.
   Valida navegação e fluxos estruturais sem alterar dados financeiros. */
'use strict';

const { test, expect } = require('@playwright/test');
const identity = require('../../helpers/api.cjs').identity;
const app = require('../../api.cjs').helpers.app;
const { watchPage } = require('../../helpers/console-watch');
const { resolveCredentials } = require('../../helpers/env');
const qa = require('../../helpers/qa-account');

test.describe('Áreas principais — Início, Caixinhas, Contas, Investimentos e Perfil', () => {
  let watchAtual = null;

  test.afterEach(async ({ page }, testInfo) => {
    watchAtual?.attach(testInfo);
    watchAtual = null;
  });

  test('navega pelas cinco áreas e valida os fluxos atuais', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const session = await qa.ensureUiSession(page, creds);
    if (session.status !== 'ok') {
      test.skip(true, 'BLOCKED: sem sessão QA — ' + session.error + ' | ' + (session.hint || ''));
    }

    if (creds) await expect(page.locator('#userBar')).toContainText(creds.email, { timeout: 20_000 });
    await app.waitForDataReady(page);
    await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });

    await test.step('Início — resumo e orçamento', async () => {
      await app.openTab(page, 'inicio');
      await expect(page.locator('#viewInicio')).toHaveClass(/active/);
      for (const selector of [
        '.inicio-grid',
        '.advanced-dashboard-card',
        '.dashboard-next-payment-card',
        '.inicio-budget-card',
        '#inicioBudgets',
      ]) await expect(page.locator('#viewInicio ' + selector)).toBeVisible();
      for (const selector of [
        'main > .inicio-patrimonio',
        '#balanceStrip .bank-summary-card',
        '#balanceStrip .pocket-summary-card',
        '#balanceStrip .invest-summary-card',
      ]) await expect(page.locator(selector)).toBeVisible();
    });

    await test.step('Caixinhas — lista e tela interna', async () => {
      await app.openTab(page, 'pockets');
      await expect(page.locator('#viewPockets')).toHaveClass(/active/);
      await expect(page.locator('#pocketsTitle')).toHaveText('Caixinhas');
      for (const selector of ['#pocketBalanceStrip', '#pocketListView', '#pocketGrid']) {
        await expect(page.locator(selector)).toBeVisible();
      }

      const pocket = page.locator('#pocketGrid .pockets-item').first();
      if (await pocket.isVisible()) {
        await pocket.click();
        await expect(page.locator('#pocketDetailView')).toBeVisible();
        await expect(page.locator('#pocketDetailView .pocket-detail-balance')).toBeVisible();
        await expect(page.locator('#pocketDetailView .pocket-detail-history')).toBeVisible();
        await page.locator('#pocketDetailView .pocket-back-button').click();
        await expect(page.locator('#pocketListView')).toBeVisible();
      }
    });

    await test.step('Contas — saldo, prévia e detalhes', async () => {
      await app.openTab(page, 'caixa');
      await expect(page.locator('#viewContas')).toHaveClass(/active/);
      await expect(page.locator('body')).toHaveAttribute('data-tab', 'contas');
      await expect(page.locator('#balanceStrip > .balance-card')).toHaveCount(0);
      await expect(page.locator('#contasBankBalance .bank-summary-card')).toBeVisible();
      await expect(page.locator('#contasBankBalance .bank-summary-card .label')).toHaveText('Saldo em bancos');
      for (const selector of ['#contasPeriodSummary', '#ledgerBody']) {
        await expect(page.locator(selector)).toBeVisible();
      }

      const recent = page.locator('#ledgerBody .movement-detail-trigger').first();
      if (await recent.isVisible()) {
        await recent.click();
        await expect(page.locator('#panelEntryDetails')).toHaveClass(/open/);
        for (const selector of [
          '.entry-details-summary',
          '.entry-details-fields',
          '.entry-details-history',
          '.entry-details-edit',
          '.entry-details-delete',
        ]) await expect(page.locator('#panelEntryDetails ' + selector)).toBeVisible();

        await page.locator('#panelEntryDetails .entry-details-edit').click();
        await expect(page.locator('#panelNovo')).toHaveClass(/open/);
        await page.keyboard.press('Escape');
        await expect(page.locator('#panelNovo')).not.toHaveClass(/open/);
      }

      if (await page.locator('#ledgerMore').isVisible()) {
        await page.locator('#ledgerMore').click();
        for (const selector of ['#contasMovementsView', '#contasMovementsList', '#contasMovementsFilter']) {
          await expect(page.locator(selector)).toBeVisible();
        }

        const full = page.locator('#contasMovementsList .movement-detail-trigger').first();
        if (await full.isVisible()) {
          await full.click();
          await expect(page.locator('#panelEntryDetails')).toHaveClass(/open/);
          await page.keyboard.press('Escape');
        }

        await page.locator('#contasMovementsFilter').click();
        await expect(page.locator('#panelFiltros')).toHaveClass(/open/);
        await page.keyboard.press('Escape');
        await page.evaluate(() => window.closeContasMovements?.());
        await expect(page.locator('#contasMovementsView')).toBeHidden();
      }
    });

    await test.step('Investimentos — visão geral, carteira e detalhe', async () => {
      await app.openTab(page, 'invest');
      await expect(page.locator('#viewInvest')).toHaveClass(/active/);
      for (const selector of ['#investMainView', '#investBalanceStrip', '#investDistribution', '.invest-wallet-entry']) {
        await expect(page.locator(selector)).toBeVisible();
      }

      await page.locator('.invest-wallet-entry').click();
      for (const selector of [
        '#viewInvest [data-invest-panel="wallet"]',
        '#investWorkspaceSearch',
        '#investWorkspaceType',
        '#investGrid',
      ]) await expect(page.locator(selector)).toBeVisible();

      const asset = page.locator('#investGrid [data-investment-open]').first();
      if (await asset.isVisible()) {
        await asset.click();
        await expect(page.locator('#investDetailView')).toBeVisible();
        await expect(page.locator('#investDetailView .invest-detail-balance')).toBeVisible();
        await expect(page.locator('#investDetailView .pocket-detail-history')).toBeVisible();
        await page.locator('#investDetailView .pocket-back-button').click();
        await expect(page.locator('#viewInvest [data-invest-panel="wallet"]')).toBeVisible();
      }

      await page.locator('#viewInvest .invest-wallet-back').click();
      await expect(page.locator('#viewInvest [data-invest-panel="overview"]')).toBeVisible();
    });

    await test.step('Perfil — área interna do Menu e Preferências', async () => {
      await app.openTab(page, 'profile');
      await expect(page.locator('#viewMenu')).toHaveClass(/active/);
      await expect(page.locator('#viewMenu [data-menu-item]')).toHaveCount(16);
      await expect(page.locator('#viewAccount')).toBeVisible();
      await expect(page.locator('#profile-section-account-profile')).toBeVisible();

      await page.locator('#btnOpenAvatarGrid').click();
      await expect(page.locator('#panelAvatar')).toHaveClass(/open/);
      await page.locator('#panelAvatar .modal-close').click();
      await expect(page.locator('#panelAvatar')).not.toHaveClass(/open/);

      await page.locator('#viewAccount .menu-profile-back').click();
      await expect(page.locator('#menuMainContent')).toBeVisible();
      await page.locator('#viewMenu button[data-profile-section="preferences"]').click();
      await expect(page.locator('#viewPreferences')).toBeVisible();
      await expect(page.locator('#profile-section-preferences-appearance')).toBeVisible();

      await page.locator('#btnAparencia').click();
      await expect(page.locator('#panelThemePicker')).toHaveClass(/open/);
      await page.locator('#panelThemePicker .modal-close').click();
      await expect(page.locator('#panelThemePicker')).not.toHaveClass(/open/);

      await page.locator('#btnCategoria').click();
      await expect(page.locator('#viewCategory')).toBeVisible();
      await page.locator('#viewCategory .management-page-back').click();
      await expect(page.locator('#viewCategory')).toBeHidden();

      await page.locator('#viewPreferences .menu-profile-back').click();
      await expect(page.locator('#menuMainContent')).toBeVisible();
    });

    expect(watch.pageErrors(), 'erros não tratados nas cinco áreas').toHaveLength(0);
    await testInfo.attach('diagnostico-abas-principais.txt', {
      body: [
        'url=' + page.url(),
        'titulo=' + await page.title(),
        'usuario=' + (creds ? identity.maskEmail(creds.email) : 'n/d'),
        'dialogos=' + dialogs.length,
        'console=' + JSON.stringify(watch.counts()),
      ].join('\n'),
      contentType: 'text/plain',
    });
  });
});
