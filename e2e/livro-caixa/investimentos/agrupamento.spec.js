'use strict';

const { test, expect } = require('@playwright/test');
const app = require('../../api.cjs').helpers.app;
const { createLivroCaixaAdapter } = require('../../adapters/livro-caixa-sim.cjs');
const sim = (page) => createLivroCaixaAdapter(page);
const qa = require('../../helpers/qa-account');
const { watchPage } = require('../../helpers/console-watch');
const { resolveCredentials, guardReasonText } = require('../../helpers/env');
const { listCollection, deleteDoc } = require('../../helpers/firestore-rest');

/* Investimentos — carteira em lista única e workspace.
   A carteira lista os ativos diretamente em #investGrid (sem agrupamento visível
   por instituição) e o workspace concentra busca, filtros e o detalhe do ativo.

   E2E-06: cada teste é autocontido. O primeiro cria um investimento (nome e
   instituição únicos por run), valida a lista única e limpa o que criou. O segundo
   decide entre o estado vazio e o estado com dados a partir do Firestore. O
   terceiro exercita busca, filtros e o detalhe interno. */

const NOME_PREFIXO = 'CODE_TEST_INVAGRUP_RF';
const INST_PREFIXO = 'Agrupamento CODE';
const VALOR_ATIVO = 100;

test.describe.serial('Investimentos — carteira em lista única e workspace', () => {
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
    /* Regra de produto: o FAB fica oculto na carteira; criar ativo é na visão geral. */
    const voltar = page.locator('#viewInvest .invest-wallet-back');
    if (await voltar.isVisible()) await voltar.click();
    await sim(page).actions.openPanel('#fabAdd', '#panelInvest', 15_000);
  }

  async function abrirCarteira(page) {
    const carteira = page.locator('#viewInvest [data-invest-view="wallet"]');
    if (await carteira.isVisible()) await carteira.click();
    await expect(page.locator('#investGrid')).toBeVisible();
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
    await abrirCarteira(page);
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

  test('carteira: lista única de ativos e total preservado', async ({ page }) => {
    test.setTimeout(180_000);
    const creds = skipSemCredencial();
    await startPage(page, creds);

    await app.openTab(page, 'invest');
    await expect(page.locator('#investBalanceStrip .balance-card.total')).toBeVisible({ timeout: 20_000 });
    await page.locator('#viewInvest [data-invest-view="wallet"]').click();
    await expect(page.locator('#investGrid')).toBeVisible();

    const sufixo = Date.now().toString(36);
    const nome = `${NOME_PREFIXO}_${sufixo}`;
    const instituicao = `${INST_PREFIXO} ${sufixo}`;
    const cardCriado = page.locator('#investGrid .asset-card').filter({ hasText: nome });
    await expect(cardCriado, 'ativo novo antes da criação').toHaveCount(0);

    try {
      await openNewAsset(page);
      await saveAsset(page, { name: nome, type: 'Renda Fixa', institution: instituicao, value: VALOR_ATIVO });

      await expect(cardCriado, 'asset-card criado').toHaveCount(1, { timeout: 20_000 });
      await expect(cardCriado.locator('.asset-card-name')).toContainText(nome);
      /* Lista única: o card é filho direto do grid e o cabeçalho de instituição fica oculto. */
      expect(await cardCriado.evaluate((el) => el.parentElement?.id)).toBe('investGrid');
      await expect(page.locator('#investGrid .institution-card-header')).toBeHidden();
      await expect(page.locator('#investBalanceStrip .balance-card.total .amount')).not.toBeEmpty();
    } finally {
      await removerAtivo(page, nome);
    }

    await expect(cardCriado, 'ativo removido não persiste').toHaveCount(0, { timeout: 20_000 });
  });

  test('carteira: estado vazio coerente com o Firestore', async ({ page }) => {
    const creds = skipSemCredencial();
    await startPage(page, creds);

    await app.openTab(page, 'invest');
    await expect(page.locator('#investBalanceStrip .balance-card.total')).toBeVisible({ timeout: 20_000 });
    await page.locator('#viewInvest [data-invest-view="wallet"]').click();
    await expect(page.locator('#investGrid')).toBeVisible();

    const rest = await sessionFromPage(page);
    const investimentos = await listCollection(rest.uid, rest.idToken, rest.projectId, 'investments');
    const assetCards = page.locator('#investGrid .asset-card');
    const vazio = page.locator('#investGrid .empty');

    if (investimentos.length === 0) {
      await expect(vazio, 'conta vazia mostra o estado vazio').toBeVisible();
      await expect(assetCards).toHaveCount(0);
    } else {
      await expect(vazio, 'conta com investimentos não mostra estado vazio').toHaveCount(0);
      expect(await assetCards.count(), 'há pelo menos um asset-card').toBeGreaterThan(0);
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

    const suffix = Date.now().toString(36);
    const name = `CODE_TEST_INVWORKSPACE_${suffix}`;
    const institution = `Instituição Workspace ${suffix}`;
    try {
      await openNewAsset(page);
      await saveAsset(page, { name, type: 'Renda Fixa', institution, value: VALOR_ATIVO });

      /* A distribuição vive na visão geral; a carteira é a página de detalhe. */
      await page.locator('#viewInvest .invest-wallet-back').click();
      await expect(page.locator('#investDistribution')).toContainText('Renda Fixa');

      await abrirCarteira(page);
      await expect(page.locator('#investWorkspaceSearch')).toBeVisible();
      await expect(page.locator('#investWorkspaceType')).toBeVisible();

      await page.fill('#investWorkspaceSearch', '__sem_resultado_e2e__');
      await expect(page.locator('#investGrid .invest-workspace-empty')).toContainText('Nenhum investimento corresponde');
      await page.fill('#investWorkspaceSearch', name);
      await expect(assetCard(page, name)).toBeVisible();

      await page.selectOption('#investWorkspaceType', 'Renda Fixa');
      await expect(assetCard(page, name)).toBeVisible();

      await page.click('#investWorkspaceFilterBtn');
      await expect(page.locator('#investWorkspaceSort')).toBeVisible();
      await page.selectOption('#investWorkspaceSort', 'name');
      await expect(assetCard(page, name)).toBeVisible();

      await assetCard(page, name).locator('button.asset-open-detail').click();
      await expect(page.locator('#investMainView')).toBeHidden();
      await expect(page.locator('#investDetailView')).toBeVisible();
      await expect(page.locator('#investDetailView .pocket-detail-heading h3')).toContainText(name);

      await page.locator('#investDetailView .pocket-back-button').click();
      await expect(page.locator('#investMainView')).toBeVisible();
      await expect(assetCard(page, name)).toBeVisible();
    } finally {
      await removerAtivo(page, name);
    }
  });

});
