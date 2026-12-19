/* C.O.D.E. — E2E (Orçamento).
   Cobertura: criação, edição, exclusão, persistência, reload, Firestore,
   status sem emoji, troca de conta, tema claro/escuro, viewport mobile. */
'use strict';

const { test, expect } = require('@playwright/test');
const assert = require('node:assert');
const app = require('../../api.cjs').helpers.app;
const { watchPage } = require('../../helpers/console-watch');
const { resolveCredentials } = require('../../helpers/env');
const qa = require('../../helpers/qa-account');
const { signIn, listCollection } = require('../../helpers/firestore-rest');

test.describe('Orçamento — UX finalizada', () => {
  let watchAtual = null;
  test.afterEach(async ({ page }, testInfo) => {
    watchAtual?.attach(testInfo);
    watchAtual = null;
  });

  async function openProfileBudget(page) {
    await app.openTab(page, 'profile');
    await expect(page.locator('#viewMenu')).toHaveClass(/active/);
    await expect(page.locator('#viewProfile')).toBeVisible();
    await page.locator('.menu-profile-tabs [data-profile-tab="budget"]').click();
    await page.locator('#btnOpenBudgetModal').click();
    await expect(page.locator('#panelOrcamento')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('#featureBudgetRows')).toBeVisible({ timeout: 10000 });
  }

  async function getBudgetRows(page) {
    return page.locator('#featureBudgetRows .feature-budget-row');
  }

  async function getBudgetStatus(page, categoryName) {
    const row = page.locator('#featureBudgetRows .feature-budget-row', { hasText: categoryName });
    const label = row.locator('label');
    const status = row.locator('.budget-status');
    return { label: await label.textContent(), status: await status.textContent() };
  }

  /* Sessão REST somente-leitura na PRÓPRIA conta QA, para comparar UI ×
     Firestore. Falha de credencial vira BLOCKED, não FAIL. */
  async function restSession(creds) {
    try {
      return await signIn(creds.email, creds.password);
    } catch (err) {
      if (err.code === 'CODE_BLOCKED') test.skip(true, `BLOCKED: sessão REST QA indisponível — ${err.message}`);
      throw err;
    }
  }

  async function categoryIdByName(rest, name) {
    const cats = await listCollection(rest.uid, rest.idToken, rest.projectId, 'categories');
    const cat = cats.map((d) => d.fields).find((c) => c.name === name);
    if (!cat) throw new Error(`categoria "${name}" não encontrada no Firestore`);
    return cat.id;
  }

  /* Valor persistido do orçamento da categoria (0 quando o documento não
     existe): o app grava um doc por categoria com id bud_{categoryId}. */
  async function storedBudget(rest, categoryId) {
    const docs = await listCollection(rest.uid, rest.idToken, rest.projectId, 'budgets');
    const fields = docs.map((d) => d.fields);
    /* O app grava id bud_{categoryId}; o fallback por categoryId cobre
       documentos legados sem o campo id. */
    const doc = fields.find((b) => b.id === `bud_${categoryId}`) || fields.find((b) => b.categoryId === categoryId);
    return doc ? Number(doc.amount) : 0;
  }

  const POLL = { timeout: 20_000, intervals: [500, 1000, 2000] };

  /* Contraste real WCAG 2.x: relação (L1 + 0.05) / (L2 + 0.05) a partir da
     luminância relativa. Implementado aqui porque o repo não tem utilitário
     equivalente (não duplicar algo inexistente). */
  function srgbChannel(v) {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }
  function relativeLuminance(c) {
    return 0.2126 * srgbChannel(c.r) + 0.7152 * srgbChannel(c.g) + 0.0722 * srgbChannel(c.b);
  }
  function contrastRatio(fg, bg) {
    const l1 = relativeLuminance(fg);
    const l2 = relativeLuminance(bg);
    const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
    return (hi + 0.05) / (lo + 0.05);
  }
  function rgbText(c) {
    return `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`;
  }

  /* Cor efetiva do texto e do primeiro fundo OPAQUE ancestral (o fundo do
     status pode vir de uma camada acima; rgba parcial não é o que o usuário
     enxerga). */
  async function effectiveColors(el) {
    return el.evaluate((node) => {
      const parse = (value) => {
        const m = /rgba?\(([^)]+)\)/.exec(value || '');
        if (!m) return null;
        const p = m[1].split(',').map(Number);
        return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
      };
      const fg = parse(getComputedStyle(node).color);
      for (let n = node; n; n = n.parentElement) {
        const bg = parse(getComputedStyle(n).backgroundColor);
        if (bg && bg.a >= 1) return { fg, bg };
      }
      return { fg, bg: null };
    });
  }

  test('criar orçamento → persistir → reload → manter valor', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(true, `BLOCKED: sem sessão QA — ${sessao.error}`);
    }
    await app.waitForDataReady(page);

    await openProfileBudget(page);

    const testCategory = 'Alimentação';
    const rest = await restSession(creds);
    const catId = await categoryIdByName(rest, testCategory);

    const input = app.budgetInput(page, testCategory);
    await input.fill('1.500,00');
    await input.blur();

    /* 'Salvo ✓' é exibido só depois de persistAll()/persistProfileSettings()
       resolverem (commit confirmado pelo Firestore): não há mais o que esperar
       antes do reload. */
    await expect(page.locator('#profileSettingsStatus')).toHaveText(/Salvo/, { timeout: 5000 });
    /* Prova independente da UI: o documento realmente chegou ao Firestore. */
    await expect.poll(() => storedBudget(rest, catId), POLL).toBe(1500);

    await page.reload();
    await app.waitForDataReady(page);
    await openProfileBudget(page);

    const inputAfter = app.budgetInput(page, testCategory);
    await expect(inputAfter).toHaveValue(/1\.500/);
    expect(await storedBudget(rest, catId), 'Firestore após reload').toBe(1500);
  });

  test('editar orçamento → alterar limite → persistir', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') { test.skip(true, `BLOCKED: ${sessao.error}`); }
    await app.waitForDataReady(page);

    await openProfileBudget(page);

    const rest = await restSession(creds);
    const catId = await categoryIdByName(rest, 'Alimentação');

    const input = app.budgetInput(page, 'Alimentação');
    await input.fill('2.000,00');
    await input.blur();
    await expect(page.locator('#profileSettingsStatus')).toHaveText(/Salvo/, { timeout: 5000 });
    await expect.poll(() => storedBudget(rest, catId), POLL).toBe(2000);

    await page.reload();
    await app.waitForDataReady(page);
    await openProfileBudget(page);
    await expect(input).toHaveValue(/2\.000/);
    expect(await storedBudget(rest, catId), 'Firestore após reload').toBe(2000);
  });

  test('excluir orçamento (limpar campo) → persistir → reload → campo vazio', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') { test.skip(true, `BLOCKED: ${sessao.error}`); }
    await app.waitForDataReady(page);

    await openProfileBudget(page);

    const rest = await restSession(creds);
    const catId = await categoryIdByName(rest, 'Transporte');

    const input = app.budgetInput(page, 'Transporte');
    await input.fill('1.200,00');
    await input.blur();
    await expect.poll(() => storedBudget(rest, catId), POLL).toBe(1200);

    await input.fill('');
    await input.blur();
    /* Exclusão real: o diff de persistência apaga o documento da coleção. */
    await expect.poll(() => storedBudget(rest, catId), POLL).toBe(0);

    await page.reload();
    await app.waitForDataReady(page);
    await openProfileBudget(page);
    await expect(input).toHaveValue('');
  });

  test('status textual sem emoji no label da categoria (Normal/Atenção/Excedido)', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') { test.skip(true, `BLOCKED: ${sessao.error}`); }
    await app.waitForDataReady(page);

    await openProfileBudget(page);

    const rows = await getBudgetRows(page);
    const count = await rows.count();
    
    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      const label = row.locator('label');
      const labelText = await label.textContent();
      
      assert.ok(!labelText.includes('🟢'), `Label contém emoji verde: ${labelText}`);
      assert.ok(!labelText.includes('🟡'), `Label contém emoji amarelo: ${labelText}`);
      assert.ok(!labelText.includes('🔴'), `Label contém emoji vermelho: ${labelText}`);
      
      const status = row.locator('.budget-status');
      if (await status.count() > 0) {
        const statusText = await status.textContent();
        assert.ok(['Normal', 'Atenção', 'Excedido'].includes(statusText.trim()), 
          `Status inválido: ${statusText}`);
      }
    }
  });

  test('Dashboard: orçamento exibe badge textual + barra de progresso', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') { test.skip(true, `BLOCKED: ${sessao.error}`); }
    await app.waitForDataReady(page);

    await app.openTab(page, 'dashboard');
    await expect(page.locator('#viewDashboard')).toHaveClass(/active/);
    await expect(page.locator('#advancedDashboard')).toBeVisible({ timeout: 10000 });

    const budgetRows = page.locator('.dashboard-budgets .budget-summary-row');
    const count = await budgetRows.count();
    
    for (let i = 0; i < count; i++) {
      const row = budgetRows.nth(i);
      const status = row.locator('.budget-status');
      if (await status.count() > 0) {
        const statusText = await status.textContent();
        assert.ok(['Normal', 'Atenção', 'Excedido'].includes(statusText.trim()));
      }
    }
  });

  test('tema claro e escuro: cores de status legíveis', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') { test.skip(true, `BLOCKED: ${sessao.error}`); }
    await app.waitForDataReady(page);

    await openProfileBudget(page);

    /* Semeia um orçamento para garantir que exista status renderizado: sem
       isso o laço abaixo passaria vazio (asserção vacuamente verdadeira). */
    const seed = app.budgetInput(page, 'Alimentação');
    await seed.fill('100,00');
    await seed.blur();
    await expect(page.locator('#featureBudgetRows .budget-status').first()).toBeVisible({ timeout: 10000 });

    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') {
        await page.evaluate(() => document.body.classList.add('dark-mode'));
      } else {
        await page.evaluate(() => document.body.classList.remove('dark-mode'));
      }
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

      const statusElements = page.locator('#featureBudgetRows .budget-status');
      const count = await statusElements.count();
      expect(count, `tema ${theme}: nenhum status renderizado`).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        const el = statusElements.nth(i);
        const texto = ((await el.textContent()) || '').trim();
        const { fg, bg } = await effectiveColors(el);
        assert.ok(fg && bg, `tema ${theme} (${texto}): texto/fundo não resolvidos`);
        const ratio = contrastRatio(fg, bg);
        assert.ok(
          ratio >= 4.5,
          `tema ${theme} (${texto}): contraste ${ratio.toFixed(2)} < 4.5 — ${rgbText(fg)} sobre ${rgbText(bg)}`
        );
      }
    }
  });

  test('viewport mobile 375px: layout do orçamento sem overflow + status visível', async ({ page }, testInfo) => {
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') { test.skip(true, `BLOCKED: ${sessao.error}`); }
    await app.waitForDataReady(page);

    await page.setViewportSize({ width: 375, height: 667 });
    await openProfileBudget(page);

    /* Semeia para garantir status renderizado na primeira linha. */
    const seed = app.budgetInput(page, 'Alimentação');
    await seed.fill('100,00');
    await seed.blur();

    const row = page.locator('#featureBudgetRows .feature-budget-row').first();
    const label = row.locator('label');
    const status = row.locator('.budget-status');

    await expect(label).toBeVisible();
    await expect(status).toBeVisible({ timeout: 10000 });

    const labelText = await label.textContent();
    assert.ok(!labelText.includes('🟢'));
    assert.ok(!labelText.includes('🟡'));
    assert.ok(!labelText.includes('🔴'));

    /* Layout real em 375px (não só "elemento existe"): o grid da linha de
       entrada continua com 2 trilhas e nada estoura na horizontal. */
    const layout = await row.locator('.budget-row-line1').evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        display: cs.display,
        columns: cs.gridTemplateColumns,
        width: el.getBoundingClientRect().width,
      };
    });
    expect(layout.display).toBe('grid');
    const tracks = layout.columns.trim().split(/\s+/).map(parseFloat);
    expect(tracks.length, `gridTemplateColumns=${layout.columns}`).toBe(2);
    expect(tracks.every((t) => Number.isFinite(t)), `trilhas inválidas: ${layout.columns}`).toBe(true);
    expect(tracks.reduce((s, t) => s + t, 0), `trilhas ${layout.columns} estouram ${layout.width}px`).toBeLessThanOrEqual(layout.width + 1);

    const overflow = await row.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(overflow.scroll, `linha estoura: scrollWidth ${overflow.scroll} > clientWidth ${overflow.client}`).toBeLessThanOrEqual(overflow.client + 1);

    const box = await seed.boundingBox();
    expect(box.x + box.width, `input termina em ${box.x + box.width}px > viewport 375px`).toBeLessThanOrEqual(376);
  });

  test('troca de conta: orçamentos isolados por conta', async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const creds = resolveCredentials();
    const dialogs = app.attachDialogHandler(page);
    const watch = watchPage(page);
    watchAtual = watch;

    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') { test.skip(true, `BLOCKED: ${sessao.error}`); }
    await app.waitForDataReady(page);

    await openProfileBudget(page);
    const restA = await restSession(creds);
    const catIdA = await categoryIdByName(restA, 'Alimentação');
    const input1 = app.budgetInput(page, 'Alimentação');
    await input1.fill('1.000,00');
    await input1.blur();
    await expect.poll(() => storedBudget(restA, catIdA), POLL).toBe(1000);

    await page.evaluate(() => { if (window.firebase?.auth) return window.firebase.auth().signOut(); });
    /* signOut dispara onAuthStateChanged, que reexibe o overlay de login. */
    await page.waitForFunction(() => !document.getElementById('authOverlay')?.classList.contains('hidden'), null, { timeout: 10_000 });

    const creds2 = { ...creds, email: creds.email.replace('@', '+2@') };
    const sessao2 = await qa.ensureSecondaryAccount(page, creds2);
    if (sessao2.status !== 'ok') { test.skip(true, `BLOCKED: ${sessao2.error}`); }
    await app.waitForDataReady(page);

    await openProfileBudget(page);
    const input2 = app.budgetInput(page, 'Alimentação');

    /* Isolamento provado dos dois lados: o Firestore da conta B não tem o
       orçamento semeado em A e a UI de B não exibe o valor de A. */
    const restB = await restSession(creds2);
    const catIdB = await categoryIdByName(restB, 'Alimentação');
    await expect.poll(() => storedBudget(restB, catIdB), POLL).toBe(0);
    await expect.poll(() => input2.inputValue(), POLL).toBe('');
    await expect(
      page.locator('#featureBudgetRows .feature-budget-row', { hasText: 'Alimentação' }).locator('.budget-status')
    ).toHaveCount(0);

    /* E a conta B não alterou o dado da conta A. */
    expect(await storedBudget(restA, catIdA), 'orçamento de A mudou após entrar em B').toBe(1000);
  });
});