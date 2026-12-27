'use strict';

const { defineModule } = require('../../sim/api.cjs');

module.exports = defineModule({
  name: 'caixa',
  title: 'Contas',
  scenarios: [{
    name: 'saldo-lancamentos-detalhes-e-filtros',
    gestures: ['tap', 'swipe', 'scroll'],
    async run({ page, touch, actions, assertions, step }) {
      await step('abrir Contas', async () => {
        await actions.openTab('caixa');
        if (await actions.activeTab() !== 'viewContas') throw new Error('viewContas esperado');
        for (const selector of ['#contasBankBalance .balance-card', '#contasPeriodSummary', '#ledgerBody']) {
          await assertions.visible(selector);
        }
      });

      if (await page.locator('#ledgerBody .movement-detail-trigger').first().isVisible()) {
        await step('detalhes e edição de movimentação', async () => {
          await touch.tap('#ledgerBody .movement-detail-trigger');
          for (const selector of [
            '#panelEntryDetails.open',
            '#panelEntryDetails .entry-details-summary',
            '#panelEntryDetails .entry-details-history',
            '#panelEntryDetails .entry-details-edit',
            '#panelEntryDetails .entry-details-delete',
          ]) await assertions.visible(selector);

          await touch.tap('#panelEntryDetails .entry-details-edit');
          await assertions.visible('#panelNovo.open');
          await touch.tap('#panelNovo .modal-close');
          await actions.closePanels();
        });
      }

      if (await page.locator('#ledgerMore').isVisible()) {
        await step('lista completa e filtros', async () => {
          await touch.tap('#ledgerMore');
          await assertions.visible('#contasMovementsView:not([hidden])');
          await assertions.visible('#contasMovementsList');

          if (await page.locator('#contasMovementsList .movement-detail-trigger').first().isVisible()) {
            await touch.tap('#contasMovementsList .movement-detail-trigger');
            await assertions.visible('#panelEntryDetails.open');
            await actions.closePanels();
          }

          await touch.tap('#contasMovementsFilter');
          await assertions.visible('#panelFiltros.open');
          await actions.closePanels();
          await page.evaluate(() => window.closeContasMovements?.());
        });
      }

      await step('abrir e fechar novo lançamento', async () => {
        await actions.tapFab();
        await assertions.visible('#panelNovo.open');
        await touch.tap('#panelNovo .modal-close');
        await actions.closePanels();
      });

      await step('abrir e fechar Menu', async () => {
        await actions.openDrawer();
        await assertions.visible('#viewMenu');
        await actions.closeDrawer();
        await assertions.visible('#viewContas');
      });

      if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 10)) {
        await step('rolar Contas', async () => {
          await touch.swipe('body', { dy: -240, steps: 6, durationMs: 220 });
          if (!(await actions.scrollTop() > 0)) throw new Error('scrollY não avançou');
          await page.evaluate(() => scrollTo(0, 0));
        });
      }
    },
  }],
});
