'use strict';

const { defineModule } = require('../../sim/api.cjs');

module.exports = defineModule({
  name: 'caixa',
  title: 'Livro Caixa',
  scenarios: [
    {
      name: 'paineis-e-gestos',
      gestures: ['tap', 'longPress', 'swipe', 'scroll'],
      async run({ page, touch, actions, assertions, step }) {
        await step('abrir Livro Caixa', async () => {
          await actions.openTab('caixa');
          const activeTab = await actions.activeTab();
          if (activeTab !== 'viewCaixa') throw new Error(`aba ativa esperada=viewCaixa obtida=${activeTab}`);
        });

        if (await page.locator('#balanceStrip .bank-summary-card').first().isVisible()) {
          await step('abrir banco', async () => {
            await touch.tap('#balanceStrip .bank-summary-card');
            await assertions.visible('#panelBanco.open');
          });
          await step('fechar banco', async () => {
            await touch.tap('#panelBanco .modal-close');
            await assertions.hidden('#panelBanco.open');
          });
        }

        await step('abrir filtros', async () => {
          await touch.tap('#btnOpenFilters');
          await assertions.visible('#modalOverlay.open');
        });
        await step('fechar filtros', async () => {
          await touch.tap('#panelFiltros .modal-close');
          await assertions.hidden('#modalOverlay.open');
        });

        await step('expandir período', async () => {
          const before = await page.getAttribute('#universalPeriodBar', 'class');
          await touch.tap('#btnTogglePeriodBar');
          await page.waitForFunction((prev) => document.getElementById('universalPeriodBar')?.className !== prev, before, { timeout: 5_000 });
        });
        await step('recolher período', async () => {
          const before = await page.getAttribute('#universalPeriodBar', 'class');
          await touch.tap('#btnTogglePeriodBar');
          await page.waitForFunction((prev) => document.getElementById('universalPeriodBar')?.className !== prev, before, { timeout: 5_000 });
        });

        await step('abrir novo lançamento', async () => {
          await actions.tapFab();
          await assertions.visible('#panelNovo.open');
        });
        await step('fechar novo lançamento', async () => {
          await touch.tap('#panelNovo .modal-close');
          await actions.closePanels();
          await assertions.hidden('#panelNovo.open');
        });

        if (await page.locator('.card-lancamento .action-btn.edit').first().isVisible()) {
          await step('abrir edição de lançamento', async () => {
            await touch.tap('.card-lancamento .action-btn.edit');
            await assertions.visible('#panelNovo.open');
          });
          await step('fechar edição de lançamento', async () => {
            await touch.tap('#panelNovo .modal-close');
            await actions.closePanels();
            await assertions.hidden('#panelNovo.open');
          });
        }

        await step('long press no menu', async () => {
          await touch.longPress('#btnToggleNavMenu', 650);
        });
        if (await page.locator('#navMenuOverlay.is-open').count()) await actions.closeDrawer();

        await step('swipe vertical', async () => {
          await touch.swipe('body', { dy: -260, steps: 6, durationMs: 220 });
        });
        await step('confirmar rolagem', async () => {
          const y = await actions.scrollTop();
          if (!(y > 0)) throw new Error(`esperado scrollY > 0; obtido ${y}`);
        });
        await page.evaluate(() => window.scrollTo(0, 0));
      },
    },
  ],
});
