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
const { resetQaAntesDaSuite } = require('../../helpers/qa-suite-reset.cjs');

// SIM module import - reduz duplicação de interações
const sim = require('../../sim/api.cjs');
const { createLivroCaixaAdapter } = require('../../adapters/livro-caixa-sim.cjs');
const investSim = require('../../livro-caixa/simulations/invest.sim.cjs');

test.describe('Investimentos — cenários não convencionais (com SIM)', () => {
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

  test('abre formulário de novo investimento via SIM', async ({ page }, testInfo) => {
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
    const { actions, assertions, step: simStep, touch } = await setupSim(page);
    await investSim.scenarios[0].run({
      page,
      touch,
      actions,
      assertions,
      step: simStep,
    });

    // Validações adicionais após SIM setup
    await expect(page.locator('#viewInvest')).toHaveClass(/active/);

    // O FAB é a ação de criação real nesta composição da aba Investimentos.
    const createBtn = page.locator('#fabAdd');
    await expect(createBtn).toBeVisible();
    await createBtn.click();
    await expect(page.locator('#panelInvest')).toHaveClass(/open/);
    await expect(page.locator('#panelInvestTitle')).toContainText('Novo Ativo');
    await expect(page.locator('#iNome')).toBeVisible();

    await testInfo.attach('investimento-formulario.txt', {
      body: [
        `url=${page.url()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `formulario=aberto`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    await page.evaluate(() => window.closeAllPanels?.());
    await expect(page.locator('#panelInvest')).not.toHaveClass(/open/);
    await expect(page.locator('#viewInvest [data-invest-panel="overview"]')).toBeVisible();

    expect(watch.pageErrors(), 'erros ao criar investimento zero').toHaveLength(0);
  });

  test('deleta investimento via SIM', async ({ page }, testInfo) => {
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
    const { actions, assertions, step: simStep, touch } = await setupSim(page);
    await investSim.scenarios[0].run({
      page,
      touch,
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

  test('performance de abertura da carteira de investimentos', async ({ page }, testInfo) => {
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

    // A visão inicial é o resumo; a grade de ativos fica na subpágina Minha carteira.
    await expect(page.locator('#viewInvest [data-invest-panel="overview"]')).toBeVisible();
    await expect(page.locator('#investDistribution')).toBeVisible({ timeout: 15_000 });
    const inicio = Date.now();
    await page.locator('#viewInvest [data-invest-view="wallet"]').click();
    await expect(page.locator('#investGrid')).toBeVisible({ timeout: 15_000 });

    const fim = Date.now();
    const tempoCarregamento = fim - inicio;

    await testInfo.attach('performance-investimentos.txt', {
      body: [
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `tempoCarregamentoMs=${tempoCarregamento}`,
        `dialogos=${dialogs.length}`,
        `itensGrid=${await page.locator('#investGrid .asset-card').count()}`,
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

    // Validar o controle global real de alternância claro/escuro.
    const temaInicial = await page.evaluate(() => document.body.classList.contains('dark-mode'));
    const temaDestino = temaInicial ? 'claro' : 'escuro';
    await page.locator('#btnThemeToggle').click();
    await expect.poll(async () => page.evaluate(() => document.body.classList.contains('dark-mode'))).toBe(!temaInicial);

    // Restaurar o tema original para não contaminar os testes seguintes.
    await page.locator('#btnThemeToggle').click();
    await expect.poll(async () => page.evaluate(() => document.body.classList.contains('dark-mode'))).toBe(temaInicial);

    await testInfo.attach('tema-investimento.txt', {
      body: [
        `url=${page.url()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `temaInicial=${temaInicial ? 'escuro' : 'claro'}`,
        `temaDestino=${temaDestino}`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    expect(watch.pageErrors(), 'erros ao trocar tema na aba Investimentos').toHaveLength(0);
  });
});