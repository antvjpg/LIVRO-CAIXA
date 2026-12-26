'use strict';

/* Valores a Receber — criação, persistência Firestore, reload na aba e
   alteração de status via delegação segura (data-recv-action).
   Oráculo independente: e2e/livro-caixa/oracles/receivable.js. */

const { test, expect } = require('@playwright/test');
const app = require('../../api.cjs').helpers.app;
const qa = require('../../helpers/qa-account');
const { watchPage } = require('../../helpers/console-watch');
const { resolveCredentials, guardReasonText } = require('../../helpers/env');
const { signIn, listCollection, deleteDoc } = require('../../helpers/firestore-rest');
const { receivableAmount, receivableIsPending, receivableIsReceived } = require('../oracles/receivable');
const { formatBRL } = require('../oracles/money');

test.describe.serial('Valores a receber — criação, reload e status', () => {
  let watchAtual = null;

  test.afterEach(async ({ page }, testInfo) => {
    watchAtual?.attach(testInfo);
    watchAtual = null;
  });

  function skipSemCredencial() {
    const creds = resolveCredentials();
    if (!creds) test.skip(true, `BLOCKED: credenciais QA indisponíveis — ${guardReasonText() || 'sem credencial'}`);
    return creds;
  }

  async function startPage(page, creds) {
    const sessao = await qa.ensureUiSession(page, creds);
    if (sessao.status !== 'ok') {
      test.skip(true, `BLOCKED: sessão QA indisponível — ${sessao.error} | ${sessao.hint || ''}`);
    }
    await app.waitForDataReady(page);
    await app.openTab(page, 'receivables');
  }

  test('cria, persiste, sobrevive ao reload e marca como recebido', async ({ page }) => {
    const creds = skipSemCredencial();
    watchAtual = watchPage(page);

    const desc = `CODE_TEST_RECV_${Date.now()}`;
    const amount = 100;
    let rest = null;
    let createdId = null;

    try {
      await startPage(page, creds);

      const today = await page.evaluate(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      });

      await page.click('#btnNewReceivable');
      await expect(page.locator('#panelReceivable')).toBeVisible();
      await page.fill('#recvPessoa', 'QA');
      await page.fill('#recvDesc', desc);
      await page.fill('#recvValor', String(Math.round(amount * 100)));
      await page.fill('#recvDataRegistro', today);
      await page.fill('#recvDataPrevista', today);
      await page.selectOption('#recvStatus', 'pendente');
      await page.click('#recvSalvar');
      await expect(page.locator('#panelReceivable')).toBeHidden({ timeout: 30_000 });

      const row = page.locator('#receivablesList .receivable-item', { hasText: desc });
      await expect(row).toBeVisible({ timeout: 30_000 });
      await expect(row).toContainText(formatBRL(amount));

      await page.fill('#receivableSearch', desc);
      await expect(row).toBeVisible();
      await page.locator('[data-recv-filter="pendente"]').click();
      await expect(row).toBeVisible();
      await page.fill('#receivableSearch', '');

      rest = await signIn(creds.email, creds.password);
      const docs = await listCollection(rest.uid, rest.idToken, rest.projectId, 'receivables');
      const saved = docs.find((d) => d.fields.desc === desc);
      expect(saved, 'recebível persistido no Firestore').toBeTruthy();
      createdId = saved.path;
      const savedData = { id: saved.path.split('/').pop(), ...saved.fields };
      expect(receivableAmount(savedData)).toBe(amount);
      expect(receivableIsPending(savedData)).toBe(true);

      /* AVR-02: após reload na própria aba, a lista deve ser renderizada
         pela sincronização, sem precisar trocar de aba manualmente. */
      await page.reload();
      await app.waitForDataReady(page);
      await expect(page.locator('#viewReceivables')).toHaveClass(/active/);
      await expect(page.locator('#receivablesList .receivable-item', { hasText: desc })).toBeVisible({ timeout: 30_000 });

      /* AVR-04: ações vêm de data-recv-action, não de onclick com id cru. */
      await page.locator('#receivablesList .receivable-item', { hasText: desc })
        .locator('[data-recv-action="received"]').click();
      await expect(page.locator('#receivablesList .receivable-item', { hasText: desc }))
        .toContainText('Recebido', { timeout: 30_000 });
      await page.locator('[data-recv-filter="recebido"]').click();
      await expect(page.locator('#receivablesList .receivable-item', { hasText: desc })).toBeVisible();

      /* O texto "Recebido" vem do snapshot otimista do onSnapshot (hasPendingWrites)
         antes do ack do commit. Sondar o Firestore até o status DURÁVEL virar
         'recebido' evita ler o backend enquanto a escrita ainda está em voo. */
      await expect.poll(async () => {
        const atual = await listCollection(rest.uid, rest.idToken, rest.projectId, 'receivables');
        const d = atual.find((x) => x.path === createdId);
        return d ? receivableIsReceived(d.fields) : false;
      }, { timeout: 20_000, message: 'recebível persistido como recebido no Firestore' }).toBe(true);

      expect(watchAtual.pageErrors(), 'erros não tratados na página').toHaveLength(0);
    } finally {
      if (createdId && rest) {
        await deleteDoc(rest.uid, rest.idToken, rest.projectId, createdId).catch(() => {});
      }
    }
  });
});
