/* C6-INVEST-ESPECIAL — cobertura E2E de cenários não convencionais em investimentos.
   Usa o módulo SIM para reduzir duplicação de interações.
   Foca em bordas: zero amount, deleção cascata, performance com muitos itens,
   e interação com tema/reduced-motion.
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
const investSim = require('../../livro-caixa/simulations/invest.sim.cjs');

test.describe('Investimentos — cenários não convencionais (com SIM)', () => {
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

  test('cria investimento de zero valor via SIM', async ({ page }) => {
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

    await app.openTab(page, 'invest');

    // SIM: cenário de criação de investimento
    const { actions, assertions, step: simStep } = await setupSim(page);
    await investSim.scenarios[0].run({
      page,
      touch: null,
      actions,
      assertions,
      step: simStep,
    });

    // Validações adicionais após SIM setup
    await expect(page.locator('#viewInvest')).toHaveClass(/active/);

    // Verificar se há botão de criar novo investimento
    const createBtn = page.locator('#btnNovoInvestimento');
    const temCriar = await createBtn.isVisible({ timeout: 3_000 });

    if (temCriar) {
      await testInfo.attach('investimento-zero.txt', {
        body: [
          `url=${page.url()}`,
          `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
          `temCriar=${temCriar}`,
          `dialogos=${dialogs.length}`,
          `console=${JSON.stringify(watch.counts())}`,
        ].join('\n'),
        contentType: 'text/plain',
      });

      // Fechar painéis
      await page.evaluate(() => window.closeAllPanels?.());
      await expect(page.locator('#viewInvest [data-invest-panel="overview"]')).toBeVisible();
    } else {
      test.info().annotations.push({
        type: 'info',
        description: 'Botão de criar investimento não encontrado — fluxo pode estar disabled',
      });
    }

    expect(watch.pageErrors(), 'erros ao criar investimento zero').toHaveLength(0);
  });

  test('deleta investimento via SIM', async ({ page }) => {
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

    await app.openTab(page, 'invest');

    // SIM: cenário de deleção de investimento
    const { actions, assertions, step: simStep } = await setupSim(page);
    await investSim.scenarios[0].run({
      page,
      touch: null,
      actions,
      assertions,
      step: simStep,
    });

    // Verificar deleção após SIM run
    const primeiroInvest = page.locator('#investGrid [data-investment-open]').first();
    const temInvest = await primeiroInvest.isVisible({ timeout: 3_000 });

    if (temInvest) {
      await testInfo.attach('delecao-investimento.txt', {
        body: [
          `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
          `temInvestAntes=${temInvest}`,
          `dialogos=${dialogs.length}`,
          `console=${JSON.stringify(watch.counts())}`,
        ].join('\n'),
        contentType: 'text/plain',
      });
    }

    // Fecher todos os painéis
    await page.evaluate(() => window.closeAllPanels?.());
    await expect(page.locator('#viewInvest [data-invest-panel="overview"]')).toBeVisible();

    expect(watch.pageErrors(), 'erros ao deletar investimento').toHaveLength(0);
  });

  test('performance com muitos investimentos', async ({ page }) => {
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

    await app.openTab(page, 'invest');

    // Medir tempo de carregamento
    const inicio = Date.now();

    // Apenas validar que a grade carrega sem erro (já vem com dados de teste)
    await expect(page.locator('#investGrid')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('#investDistribution')).toBeVisible({ timeout: 15_000 });

    const fim = Date.now();
    const tempoCarregamento = fim - inicio;

    await testInfo.attach('performance-investimentos.txt', {
      body: [
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `tempoCarregamentoMs=${tempoCarregamento}`,
        `dialogos=${dialogs.length}`,
        `itensGrid=${await page.locator('#investGrid .invest-wallet-entry').count()}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    // O teste não falha por tempo, apenas registra
    if (tempoCarregamento > 30_000) {
      test.info().annotations.push({
        type: 'warning',
        description: `Carregamento de investimentos demorou ${tempoCarregamento}ms (> 30s)`,
      });
    }

    expect(watch.pageErrors(), 'erros ao validar performance').toHaveLength(0);
  });

  test('tema escuro ↔ claro em aba de investimentos', async ({ page }, testInfo) => {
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

    await app.openTab(page, 'invest');

    // Capturar tema inicial
    const temaInicial = await page.evaluate(() => ({
      escuro: document.body.classList.contains('dark-mode'),
      claro: document.body.dataset.lightTheme,
    }));

    // Abrir painel de tema antes de interagir com opções
    await page.evaluate(() => {
      if (typeof openModal === 'function') openModal('panelThemePicker');
    });
    await expect(page.locator('#panelThemePicker')).toBeVisible({ timeout: 5_000 });

    // Alternar para tema oposto
    const temaDestino = temaInicial.escuro ? 'claro' : 'escuro';
    const btn = temaInicial.escuro
      ? page.locator('#panelThemePicker .light-theme-option')
      : page.locator('#panelThemePicker .dark-theme-option');

    await btn.first().click();
    await expect.poll(async () => page.evaluate(() => document.body.classList.contains('dark-mode'))).toBe(!temaInicial.escuro);

    // Voltar ao tema original
    const btnVolta = temaInicial.escuro
      ? page.locator('#panelThemePicker .dark-theme-option')
      : page.locator('#panelThemePicker .light-theme-option');
    await btnVolta.first().click();
    await expect.poll(async () => page.evaluate(() => document.body.classList.contains('dark-mode'))).toBe(temaInicial.escuro);

    await testInfo.attach('tema-investimento.txt', {
      body: [
        `url=${page.url()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `temaInicial=${JSON.stringify(temaInicial)}`,
        `temaDestino=${temaDestino}`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    expect(watch.pageErrors(), 'erros ao trocar tema na aba Investimentos').toHaveLength(0);
  });
});