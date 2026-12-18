'use strict';

const { defineModule } = require('../../sim/api.cjs');

module.exports = defineModule({
  name: 'invest',
  title: 'Investimento',
  scenarios: [
    {
      name: 'total-movimentacoes-e-rolagem',
      gestures: ['tap', 'swipe', 'scroll'],
      async run({ page, touch, actions, assertions, step }) {
        await step('abrir Investimentos', async () => {
          await actions.openTab('invest');
          const activeTab = await actions.activeTab();
          if (activeTab !== 'viewInvest') throw new Error(`aba ativa esperada=viewInvest obtida=${activeTab}`);
        });

        if (await page.locator('#investGrid .asset-card').count()) {
          await step('expandir total investido', async () => {
            const before = await page.getAttribute('#btnExpandInvestTotal', 'aria-expanded');
            await touch.tap('#btnExpandInvestTotal');
            await page.waitForFunction((prev) => document.getElementById('btnExpandInvestTotal')?.getAttribute('aria-expanded') !== prev, before, { timeout: 5_000 });
          });
          await step('recolher total investido', async () => {
            const before = await page.getAttribute('#btnExpandInvestTotal', 'aria-expanded');
            await touch.tap('#btnExpandInvestTotal');
            await page.waitForFunction((prev) => document.getElementById('btnExpandInvestTotal')?.getAttribute('aria-expanded') !== prev, before, { timeout: 5_000 });
          });
        }

        if (await page.locator('#investGrid .asset-card .action-btn.move').first().isVisible()) {
          await step('abrir movimentações do investimento', async () => {
            await touch.tap('#investGrid .asset-card .action-btn.move');
            await assertions.visible('#panelInvestMovement.open');
          });
          await step('fechar movimentações do investimento', async () => {
            await touch.tap('#panelInvestMovement .modal-close');
            await actions.closePanels();
            await assertions.hidden('#panelInvestMovement.open');
          });
        }

        if (await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 10)) {
          await step('swipe vertical', async () => {
            await touch.swipe('body', { dy: -240, steps: 6, durationMs: 220 });
          });
          await step('confirmar rolagem', async () => {
            const y = await actions.scrollTop();
            if (!(y > 0)) throw new Error(`esperado scrollY > 0; obtido ${y}`);
          });
          await page.evaluate(() => window.scrollTo(0, 0));
        }
      },
    },
  ],
});
