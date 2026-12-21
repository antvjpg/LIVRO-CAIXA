'use strict';

const { defineModule } = require('../../sim/api.cjs');

module.exports = defineModule({
  name: 'pockets',
  title: 'Caixinhas',
  scenarios: [{
    name: 'lista-detalhe-e-movimentacoes',
    gestures: ['tap', 'swipe', 'scroll'],
    async run({ page, touch, actions, assertions, step }) {
      await step('abrir Caixinhas', async () => {
        await actions.openTab('pockets');
        if (await actions.activeTab() !== 'viewPockets') throw new Error('viewPockets esperado');
        for (const selector of ['#pocketsHeading', '#pocketBalanceStrip', '#pocketListView', '#pocketGrid']) {
          await assertions.visible(selector);
        }
      });

      if (await page.locator('#pocketGrid .pockets-item').first().isVisible()) {
        await step('abrir tela interna', async () => {
          await touch.tap('#pocketGrid .pockets-item');
          for (const selector of [
            '#pocketDetailView:not([hidden])',
            '#pocketDetailView .pocket-detail-balance',
            '#pocketDetailView .pocket-detail-history',
          ]) await assertions.visible(selector);
        });

        if (await page.locator('#pocketDetailView .pocket-operation-button').first().isVisible()) {
          await step('abrir operação sem confirmar', async () => {
            await touch.tap('#pocketDetailView .pocket-operation-button');
            await assertions.visible('#panelPocketMovement.open');
            await actions.closePanels();
          });
        }

        if (await page.locator('#pocketDetailView .pocket-movements-open').isVisible()) {
          await step('abrir histórico completo', async () => {
            await touch.tap('#pocketDetailView .pocket-movements-open');
            await assertions.visible('#pocketMovementsView:not([hidden])');
            await assertions.visible('#pocketMovementsList');
            await touch.tap('#pocketMovementsView .pocket-movements-back');
            await assertions.visible('#pocketDetailView:not([hidden])');
          });
        }

        await step('voltar à lista', async () => {
          await touch.tap('#pocketDetailView .pocket-back-button');
          await assertions.visible('#pocketListView');
        });
      }

      if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 10)) {
        await step('rolar Caixinhas', async () => {
          await touch.swipe('body', { dy: -240, steps: 6, durationMs: 220 });
          if (!(await actions.scrollTop() > 0)) throw new Error('scrollY não avançou');
          await page.evaluate(() => scrollTo(0, 0));
        });
      }
    },
  }],
});
