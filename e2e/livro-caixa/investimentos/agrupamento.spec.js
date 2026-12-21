'use strict';

const { test, expect } = require('@playwright/test');
const app = require('../../api.cjs').helpers.app;
const { createLivroCaixaAdapter } = require('../../adapters/livro-caixa-sim.cjs');
const sim = (page) => createLivroCaixaAdapter(page);
const qa = require('../../helpers/qa-account');
const { watchPage } = require('../../helpers/console-watch');
const { resolveCredentials, guardReasonText } = require('../../helpers/env');
const { listCollection, deleteDoc } = require('../../helpers/firestore-rest');

/* Investimentos — agrupamento visual por instituição.
   A instituição é metadado derivado (investment.institution); o agrupamento é
   camada pura (normalizeInstitutionKey / groupInvestmentsByInstitution) aplicada
   na renderização. Não cria entidade persistida.

   E2E-06: cada teste é autocontido. O primeiro cria o investimento que consome
   (instituição e nome únicos por run), valida o agrupamento e limpa o que criou,
   comparando a contagem de institution-card com o baseline registrado antes da
   criação. O segundo decide entre o estado vazio e o estado com dados a partir
   do Firestore, assertando a coerência em ambos os ramos. */

const NOME_PREFIXO = 'CODE_TEST_INVAGRUP_RF';
const INST_PREFIXO = 'Agrupamento CODE';
const VALOR_ATIVO = 100;

test.describe.serial('Investimentos — agrupamento por instituição', () => {
  let watchAtual = null;
  let dialogsAtual = null;

  test.afterEach(async ({ page }, testInfo) => {
    watchAtual?.attach(testInfo);
    watchAtual = null;
    if (testInfo.status !== testInfo.expectedStatus && dialogsAtual) {
      const corpo = dialogsAtual.map((d) => `${d.type}: ${d.message}`).join('\n') || 'nenhum';
      await testInfo.attach('dialogos.txt', { body: corpo, contentType: 'text/plain' }).catch(() => {});
    }
    dialogsAtual = null;
  });

  function skipSemCredencial() {
    const creds = resolveCredentials();
    if (!creds) {
      test.skip(true, `BLOCKED: credenciais QA indisponíveis — ${guardReasonText() || 'sem credencial'}`);
    }
    return creds;
  }

  async function startPage(page, creds) {
    const dialogs = app.attachDialogHandler(page);
    dialogsAtual = dialogs;
    const watch = watchPage(page);
    watchAtual = watch;
    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(true, `BLOCKED: sessão QA indisponível — ${sessao.error} | ${sessao.hint || ''}`);
    }
    await app.waitForDataReady(page);
    return dialogs;
  }

  async function sessionFromPage(page) {
    const sessao = await page.evaluate(async () => {
      try {
        const usuario = window.firebase?.auth?.()?.currentUser;
        const projectId = window.firebase?.app?.()?.options?.projectId;
        if (!usuario || !projectId) return null;
        return { uid: usuario.uid, idToken: await usuario.getIdToken(), projectId };
      } catch {
        return null;
      }
    });
    if (!sessao) {
      const err = new Error('BLOCKED: a página não tem sessão Firebase autenticada');
      err.code = 'CODE_BLOCKED';
      throw err;
    }
    return sessao;
  }

  /* O commit do SDK resolve no commit LOCAL; o REST enxerga apenas o servidor.
     Esperar waitForPendingWrites antes de conferir via REST evita ler o
     Firestore enquanto a mutação ainda está na fila de sincronização. */
  async function waitForRemoteAck(page, timeoutMs = 60_000) {
    const disponivel = await page.evaluate(() => typeof window.db?.waitForPendingWrites === 'function');
    if (!disponivel) return;
    await page.evaluate(async (limite) => {
      await Promise.race([
        window.db.waitForPendingWrites(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('waitForPendingWrites excedeu o limite')), limite)
        ),
      ]);
    }, timeoutMs);
  }

  const assetCard = (page, name) => page.locator('#investGrid .asset-card', { hasText: name });

  const institutionCard = (page, key) =>
    page.locator(`#investGrid .institution-card[data-institution-key="${key}"]`);

  function fillMoney(page, selector, value) {
    return page.fill(selector, String(Math.round(value * 100)));
  }

  async function openNewAsset(page) {
    await sim(page).actions.openPanel('#fabAdd', '#panelInvest', 15_000);
  }

  /* Criação pelo fluxo real de UI da aba invest (mesmos seletores usados pela
     suíte de CRUD de investimentos). */
  async function saveAsset(page, { name, type, institution = '', value = 0 }) {
    await page.fill('#iNome', name);
    await page.selectOption('#iTipo', type);
    if (type === 'Renda Fixa') {
      await page.fill('#iInstituicao', institution);
      await fillMoney(page, '#iValorSimples', value);
    }
    await sim(page).actions.clickGuarded('#iSalvar');
    await sim(page).actions.waitPanelClosed('#panelInvest.open', 25_000);
    await expect(assetCard(page, name)).toBeVisible({ timeout: 15_000 });
  }

  /* Limpeza do que o teste criou. Exclui pela UI quando o card existe (fluxo
     real) e confirma via REST, removendo qualquer resíduo de uma criação
     parcial que não chegou a renderizar. */
  async function expandAllInstitutionGroups(page) {
    for (let attempt = 0; attempt < 15; attempt += 1) {
      const buttons = page.locator('.institution-view-all');
      const count = await buttons.count();
      let expanded = false;
      for (let i = 0; i < count; i += 1) {
        const button = buttons.nth(i);
        const label = (await button.textContent()) || '';
        if (label.includes('Ver investimentos')) {
          await button.click();
          expanded = true;
        }
      }
      if (!expanded) break;
    }
  }

  async function removerAtivo(page, name) {
    await expandAllInstitutionGroups(page);
    const card = assetCard(page, name);
    if (await card.count()) {
      await card.first().locator('button[aria-label="Excluir"]').click();
      await expect(card, `ativo ${name} removido da UI`).toHaveCount(0, { timeout: 20_000 });
    }
    await waitForRemoteAck(page).catch(() => {});
    await expect
      .poll(
        async () => {
          const rest = await sessionFromPage(page);
          const docs = await listCollection(rest.uid, rest.idToken, rest.projectId, 'investments');
          const restantes = docs.filter((doc) => doc.fields.name === name);
          for (const doc of restantes) await deleteDoc(rest.uid, rest.idToken, rest.projectId, doc.path);
          return restantes.length;
        },
        { timeout: 45_000, intervals: [500, 1000, 2000, 5000], message: `ativo ${name} removido do Firestore` }
      )
      .toBe(0);
  }

  test('agrupamento: institution-card agrupa investimentos e preserva resumo', async ({ page }) => {
    test.setTimeout(180_000);
    const creds = skipSemCredencial();
    await startPage(page, creds);

    await app.openTab(page, 'invest');
    await expect(page.locator('#investBalanceStrip .balance-card.total')).toBeVisible({ timeout: 20_000 });
    await page.locator('#viewInvest [data-invest-view="wallet"]').click();
    await expect(page.locator('#investGrid')).toBeVisible();

    const cards = page.locator('#investGrid .institution-card');
    const baselineCards = await cards.count();

    // Sufixo único por run: a instituição criada não colide com dados residuais.
    const sufixo = Date.now().toString(36);
    const nome = `${NOME_PREFIXO}_${sufixo}`;
    const instituicao = `${INST_PREFIXO} ${sufixo}`;
    const chave = instituicao.trim().toLowerCase();
    const cardCriado = page.locator('#investGrid .institution-card').filter({ hasText: nome });
    await expect(cardCriado, 'instituição nova antes da criação').toHaveCount(0);

    try {
      await openNewAsset(page);
      await saveAsset(page, { name: nome, type: 'Renda Fixa', institution: instituicao, value: VALOR_ATIVO });

      // Agrupamento: um institution-card com chave não vazia e o asset-card criado.
      await expect(cardCriado, 'institution-card do ativo criado').toHaveCount(1, { timeout: 20_000 });
      const chaveRenderizada = await cardCriado.getAttribute('data-institution-key');
      expect(String(chaveRenderizada || '').trim(), 'data-institution-key não vazio').not.toBe('');
      await expect(cardCriado.locator('.asset-card', { hasText: nome })).toBeVisible();
      await expect(cardCriado.locator('.institution-summary')).toBeVisible();
      await expect(page.locator('#investBalanceStrip .balance-card.total .amount')).not.toBeEmpty();
    } finally {
      await removerAtivo(page, nome);
    }

    // Após a limpeza o estado precisa voltar ao baseline registrado no início.
    await expect(cardCriado, 'instituição criada não persiste após a limpeza').toHaveCount(0, { timeout: 20_000 });
    await expect
      .poll(async () => cards.count(), { timeout: 20_000, message: 'institution-card volta ao baseline' })
      .toBe(baselineCards);
  });

  test('agrupamento: estado vazio e coerência entre investimentos e institution-card', async ({ page }) => {
    const creds = skipSemCredencial();
    await startPage(page, creds);

    await app.openTab(page, 'invest');
    await expect(page.locator('#investBalanceStrip .balance-card.total')).toBeVisible({ timeout: 20_000 });
    await page.locator('#viewInvest [data-invest-view="wallet"]').click();
    await expect(page.locator('#investGrid')).toBeVisible();

    const rest = await sessionFromPage(page);
    const investimentos = await listCollection(rest.uid, rest.idToken, rest.projectId, 'investments');
    const cards = page.locator('#investGrid .institution-card');
    const assetCards = page.locator('#investGrid .institution-card .asset-card');
    const vazio = page.locator('#investGrid .empty');

    if (investimentos.length === 0) {
      // Conta vazia: estado vazio explícito, sem institution-card fantasma.
      await expect(vazio, 'conta vazia mostra o estado vazio').toBeVisible();
      await expect(cards, 'conta vazia não renderiza institution-card').toHaveCount(0);
      await expect(assetCards).toHaveCount(0);
    } else {
      // Conta com dados: há investimentos ⇔ há cards, e nenhum estado vazio.
      await expect(vazio, 'conta com investimentos não mostra estado vazio').toHaveCount(0);
      await expect(cards.first(), 'há pelo menos um institution-card').toBeVisible();
      expect(await assetCards.count(), 'há pelo menos um asset-card').toBeGreaterThan(0);
      const chaves = await cards.evaluateAll((els) => els.map((el) => el.getAttribute('data-institution-key')));
      expect(chaves.length, 'todo institution-card tem chave').toBeGreaterThan(0);
      for (const chave of chaves) {
        expect(String(chave || '').trim(), 'nenhum institution-card sem chave').not.toBe('');
      }
    }
  });
  test('workspace: pesquisa, filtros e detalhe interno do ativo', async ({ page }) => {
    const creds = skipSemCredencial();
    await startPage(page, creds);
    await app.openTab(page, 'invest');

    await expect(page.locator('#investMainView')).toBeVisible();
    await expect(page.locator('#investBalanceStrip .balance-card.total')).toBeVisible();
    await expect(page.locator('#investWorkspaceMetrics')).toBeVisible();
    await expect(page.locator('#investWorkspaceMetrics')).toContainText('Rendimentos no período');
    await expect(page.locator('#investWorkspaceMetrics')).toContainText('Ativos cadastrados');
    const secondary = page.locator('#viewInvest .invest-secondary-panel');
    await expect(secondary).toHaveCount(2);
    await secondary.nth(0).locator('summary').click();
    await expect(page.locator('#investActivityList')).toBeVisible();
    await secondary.nth(1).locator('summary').click();
    await expect(page.locator('#investMaturitiesList')).toBeVisible();

    await page.locator('#viewInvest [data-invest-view="wallet"]').click();
    await expect(page.locator('#investGrid')).toBeVisible();
    await expect(page.locator('#investWorkspaceSearch')).toBeVisible();
    await expect(page.locator('#investWorkspaceType')).toBeVisible();
    await expect(page.locator('#investWorkspaceSort')).toHaveValue('value');

    const suffix = Date.now().toString(36);
    const name = `CODE_TEST_INVWORKSPACE_${suffix}`;
    const institution = `Instituição Workspace ${suffix}`;
    try {
      await openNewAsset(page);
      await saveAsset(page, { name, type: 'Renda Fixa', institution, value: VALOR_ATIVO });

      const distributionBeforeFilter = await page.locator('#investDistribution').innerText();
      expect(distributionBeforeFilter).toContain('Renda Fixa');
      await page.fill('#investWorkspaceSearch', '__sem_resultado_e2e__');
      await expect(page.locator('#investGrid .invest-workspace-empty')).toContainText('Nenhum investimento corresponde');
      await expect(page.locator('#investDistribution')).toContainText('Renda Fixa');
      expect(await page.locator('#investDistribution').innerText()).toBe(distributionBeforeFilter);
      await page.fill('#investWorkspaceSearch', name);
      await expect(assetCard(page, name)).toBeVisible();

      await page.selectOption('#investWorkspaceType', 'Renda Fixa');
      await expect(assetCard(page, name)).toBeVisible();
      await page.selectOption('#investWorkspaceSort', 'name');
      await expect(assetCard(page, name)).toBeVisible();

      await assetCard(page, name).locator('button.asset-open-detail').click();
      await expect(page.locator('#investMainView')).toBeHidden();
      await expect(page.locator('#investDetailView')).toBeVisible();
      await expect(page.locator('#investDetailView .pocket-detail-heading h3')).toContainText(name);
      await expect(page.locator('#investDetailView .pocket-operation-button')).toHaveCount(4);

      await page.locator('#investDetailView .pocket-back-button').click();
      await expect(page.locator('#investMainView')).toBeVisible();
      await expect(assetCard(page, name)).toBeVisible();
    } finally {
      await removerAtivo(page, name);
    }
  });

});
