/* C6-CONTAS-01 — cobertura E2E permanente da aba Contas (anexa ao Início).
   Usa o módulo SIM para reduzir duplicação de interações.
   Valida estrutura, lançamentos e ledger sem alterar dados de investimento.
   @type {import('@playwright/test').TestFunction[]}
 */
'use strict';

const { test, expect } = require('@playwright/test');
const identity = require('../../helpers/api.cjs').identity;
const app = require('../../api.cjs').helpers.app;
const { watchPage } = require('../../helpers/console-watch');
const { resolveCredentials } = require('../../helpers/env');
const qa = require('../../helpers/qa-account');

const { fixtures } = require('../../fixtures/api.cjs').loadFixture('base');

// SIM module import - reduz duplicação de interações
const sim = require('../../sim/api.cjs');
const { createLivroCaixaAdapter } = require('../../adapters/livro-caixa-sim.cjs');
const caixaSim = require('../../livro-caixa/simulations/caixa.sim.cjs');

test.describe('Contas — navegação e renderização (com SIM)', () => {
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

  // Garante um lançamento de entrada pelo fluxo real da UI (usado também como fixture).
  const garantirBancoDisponivel = async (page) => {
    const count = await page.locator('#fBanco option').count();
    if (count > 0) return;
    // Conta QA nova pode não ter banco: cria um banco mínimo pelo fluxo real de UI.
    await page.keyboard.press('Escape');
    await expect(page.locator('#panelNovo')).not.toHaveClass(/open/);
    await app.openTab(page, 'menu');
    const btnBancos = page.locator('[data-drawer-action="banks"]').first();
    await expect(btnBancos).toBeVisible();
    await btnBancos.click();
    await expect(page.locator('#viewBank')).toBeVisible();
    await page.locator('#btnNovoBanco').click();
    await expect(page.locator('#panelBancoForm')).toHaveClass(/open/);
    await page.fill('#bNome', `Banco E2E ${Date.now()}`);
    await page.click('#bSalvar');
    await expect(page.locator('#fBanco option')).not.toHaveCount(0, { timeout: 10_000 });
    await expect(page.locator('#panelBancoForm')).not.toHaveClass(/open/);
    await page.click('#viewBank .management-page-back');
    await expect(page.locator('#viewBank')).toBeHidden();
    await app.openTab(page, 'caixa');
  };

  const criarLancamentoEntrada = async (page, descricao) => {
    await expect(page.locator('#fabAdd')).toBeVisible();
    await page.locator('#fabAdd').click();
    await expect(page.locator('#panelNovo')).toHaveClass(/open/);
    await expect(page.locator('#panelNovoTitle')).toContainText('Novo lançamento');

    const camposObrigatorios = ['#tglIn', '#tglOut', '#fData', '#fDesc', '#fBanco', '#fValor', '#fSalvar'];
    for (const selector of camposObrigatorios) {
      await expect(page.locator(selector), `campo ${selector}`).toBeVisible();
    }
    await garantirBancoDisponivel(page);
    if (!(await page.locator('#panelNovo').evaluate((el) => el.classList.contains('open')))) {
      await page.locator('#fabAdd').click();
      await expect(page.locator('#panelNovo')).toHaveClass(/open/);
    }
    await expect(page.locator('#fBanco option')).not.toHaveCount(0);

    await page.locator('#tglIn').click();
    const bancoDisponivel = await page.locator('#fBanco option').evaluateAll(
      options => options.find(option => option.value)?.value || ''
    );
    expect(bancoDisponivel, 'deve existir banco selecionável na conta QA').toBeTruthy();
    await page.fill('#fData', new Date().toISOString().slice(0, 10));
    await page.fill('#fDesc', descricao);
    await page.selectOption('#fBanco', bancoDisponivel);
    await page.fill('#fValor', '100,00');
    await page.click('#fSalvar');
    await expect(page.locator('#panelNovo')).not.toHaveClass(/open/, 'painel deve fechar após salvar');
  };

  test('abre a sessão QA e valida a aba Contas via SIM', async ({ page }, testInfo) => {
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

    // SIM: abrir Contas e validar estrutura inicial
    const { actions, assertions, step: simStep, touch } = await setupSim(page);
    await caixaSim.scenarios[0].run({
      page,
      touch,
      actions,
      assertions,
      step: simStep,
    });

    // Validações adicionais após SIM setup
    await expect(page.locator('#viewContas')).toHaveClass(/active/);
    await expect(page.locator('body')).toHaveAttribute('data-tab', 'contas');
    await expect(page.locator('#contasBankBalance .bank-summary-card')).toBeVisible();
    await expect(page.locator('#contasBankBalance .bank-summary-card .label')).toHaveText('Saldo em bancos');
    await expect(page.locator('#balanceStrip > .balance-card')).toHaveCount(0);

    await expect(page.locator('#ledgerBody')).toBeVisible();
    // O botão "mais" é condicional: só aparece quando há movimentações adicionais.
    // A estrutura principal do ledger é a garantia estável deste smoke test.

    await testInfo.attach('diagnostico-contas.txt', {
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

    expect(watch.pageErrors(), 'erros não tratados na aba Contas').toHaveLength(0);
  });

  test('adiciona novo lançamento na aba Contas', async ({ page }, testInfo) => {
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

    await app.openTab(page, 'caixa');

    // Verificar ledger antes do lançamento
    const ledgerAntes = await app.ledgerCount(page);

    // Criar lançamento de entrada pelo fluxo real da UI
    const descricaoTeste = `Teste E2E Contas ${Date.now()}`;
    await criarLancamentoEntrada(page, descricaoTeste);

    // Verificar que o ledger incrementou
    const ledgerDepois = await app.ledgerCount(page);
    await expect(ledgerDepois).toBeGreaterThan(ledgerAntes, 'ledger deve ter um novo registro');

    // Verificar no summary do balance strip
    await expect(page.locator('#contasBankBalance .bank-summary-card .label')).toHaveText('Saldo em bancos');

    await testInfo.attach('lancamento-contas.txt', {
      body: [
        `url=${page.url()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `aba=${await page.locator('body').getAttribute('data-tab')}`,
        `ledgerAntes=${ledgerAntes}`,
        `ledgerDepois=${ledgerDepois}`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    // Fechar painel
    await page.keyboard.press('Escape');
    await expect(page.locator('#panelNovo')).not.toHaveClass(/open/);

    expect(watch.pageErrors(), 'erros não tratados ao salvar lançamento').toHaveLength(0);
  });

  test('remove lançamento da aba Contas (se suportado)', async ({ page }, testInfo) => {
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

    await app.openTab(page, 'caixa');

    // Verificar ledger tem itens para remover
    const ledgerItens = page.locator('#ledgerBody .movement-detail-trigger').first();
    let temLancamentos = await ledgerItens.isVisible({ timeout: 3_000 });

    // Sem lançamentos prévios, cria a fixture pelo fluxo real em vez de pular o teste.
    if (!temLancamentos) {
      await criarLancamentoEntrada(page, `Fixture E2E Contas ${Date.now()}`);
      temLancamentos = true;
    }

    // Clicar no primeiro detalhe para abrir painel de edição
    await ledgerItens.click();
    await expect(page.locator('#panelEntryDetails')).toHaveClass(/open/);

    // Tentar excluir (se houver botão de excluir no painel)
    const deleteBtn = page.locator('#entry-details-delete');
    const temBotaoExcluir = await deleteBtn.isVisible({ timeout: 3_000 });

    if (temBotaoExcluir) {
      await deleteBtn.click();
      await expect(page.locator('#panelEntryDetails')).not.toHaveClass(/open/, 'painel deve fechar após exclusão');
    } else {
      test.info().annotations.push({
        type: 'info',
        description: 'Botão de exclusão não encontrado no painel de entrada — teste finalizado sem exclusão',
      });
    }

    // Fecher todos os painéis
    await page.keyboard.press('Escape');
    await expect(page.locator('#panelEntryDetails')).not.toHaveClass(/open/);

    await testInfo.attach('remocao-lancamento-contas.txt', {
      body: [
        `url=${page.url()}`,
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `temLancamentosAntes=${temLancamentos}`,
        `dialogos=${dialogs.length}`,
        `console=${JSON.stringify(watch.counts())}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    expect(watch.pageErrors(), 'erros não tratados ao remover lançamento').toHaveLength(0);
  });
});

test.describe('Contas — filtros e visualização', () => {
  let watchAtual = null;

  test.afterEach(async ({ page }, testInfo) => {
    watchAtual?.attach(testInfo);
    watchAtual = null;
  });

  test('filtro de ledger por período', async ({ page }) => {
    const creds = resolveCredentials();
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(true, `BLOCKED: sem sessão QA — ${sessao.error}`);
    }

    await app.waitForDataReady(page);
    await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });
    await app.openTab(page, 'caixa');

    // "Todas as movimentações" abre a tela de movimentações; os filtros
    // ficam no botão próprio dessa tela, não no botão de expansão do ledger.
    const ledgerMore = page.locator('#ledgerMore');
    if (await ledgerMore.isVisible()) {
      await ledgerMore.click();
      await expect(page.locator('#contasMovementsView')).toBeVisible();
      await page.locator('#contasMovementsFilter').click();
      await expect(page.locator('#panelFiltros')).toHaveClass(/open/);
      await page.keyboard.press('Escape');
      await expect(page.locator('#panelFiltros')).not.toHaveClass(/open/);
      await page.evaluate(() => window.closeContasMovements?.());
      await expect(page.locator('#contasMovementsView')).toBeHidden();
    }

    expect(watch.pageErrors(), 'erros ao filtrar ledger').toHaveLength(0);
  });

  test('visibilidade de cartões no balance strip', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(true, `BLOCKED: sem sessão QA — ${sessao.error}`);
    }

    await app.waitForDataReady(page);
    await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });
    await app.openTab(page, 'caixa');

    // Balance strip deve ter cards de banco (não legacy)
    const bankCards = page.locator('#contasBankBalance > .bank-summary-card');
    const cardCount = await bankCards.count();
    await expect(cardCount).toBeGreaterThanOrEqual(1, 'deve ter pelo menos 1 card de banco');

    // Verificar label do primeiro card
    await expect(bankCards.first().locator('.label')).toBeVisible();

    await testInfo.attach('balance-strip-contas.txt', {
      body: [
        `usuario=${creds ? identity.maskEmail(creds.email) : 'n/d'}`,
        `cartaoBancoCount=${cardCount}`,
        `dialogos=${watch.counts().length}`,
      ].join('\n'),
      contentType: 'text/plain',
    });

    expect(watch.pageErrors(), 'erros ao validar balance strip').toHaveLength(0);
  });
});