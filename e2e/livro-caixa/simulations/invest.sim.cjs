'use strict';

const { defineModule } = require('../../sim/api.cjs');

module.exports = defineModule({
  name: 'invest',
  title: 'Investimentos',
  scenarios: [{
    name: 'visao-geral-carteira-e-detalhe',
    gestures: ['tap', 'swipe', 'scroll'],
    async run({ page, touch, actions, assertions, step }) {
      await step('abrir Investimentos', async () => {
        await actions.openTab('invest');
        if (await actions.activeTab() !== 'viewInvest') throw new Error('viewInvest esperado');
        for (const selector of ['#investMainView', '#investBalanceStrip', '#investDistribution', '#investWalletTopCards']) {
          await assertions.visible(selector);
        }
      });

      await step('abrir Minha carteira', async () => {
        await touch.tap('#viewInvest .invest-wallet-entry');
        for (const selector of [
          '#viewInvest [data-invest-panel="wallet"]:not([hidden])',
          '#investWorkspaceSearch',
          '#investWorkspaceType',
          '#investGrid',
        ]) await assertions.visible(selector);
      });

      if (await page.locator('#investGrid [data-investment-open]').first().isVisible()) {
        await step('abrir detalhe do ativo', async () => {
          await touch.tap('#investGrid [data-investment-open]');
          for (const selector of [
            '#investDetailView:not([hidden])',
            '#investDetailView .invest-detail-balance',
            '#investDetailView .pocket-detail-history',
          ]) await assertions.visible(selector);
          await touch.tap('#investDetailView .pocket-back-button');
          await assertions.visible('#viewInvest [data-invest-panel="wallet"]:not([hidden])');
        });
      }

      await step('voltar à visão geral', async () => {
        await touch.tap('#viewInvest .invest-wallet-back');
        await assertions.visible('#viewInvest [data-invest-panel="overview"]:not([hidden])');
      });

      await step('abrir e fechar Menu', async () => {
        await actions.openDrawer();
        await assertions.visible('#viewMenu');
        await actions.closeDrawer();
        await assertions.visible('#viewInvest');
      });

      if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 10)) {
        await step('rolar Investimentos', async () => {
          await touch.swipe('body', { dy: -240, steps: 6, durationMs: 220 });
          if (!(await actions.scrollTop() > 0)) throw new Error('scrollY não avançou');
          await page.evaluate(() => scrollTo(0, 0));
        });
      }
    },
  }],
});
