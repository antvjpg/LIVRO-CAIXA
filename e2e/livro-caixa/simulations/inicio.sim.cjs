'use strict';

const { defineModule } = require('../../sim/api.cjs');

module.exports = defineModule({
  name: 'inicio',
  title: 'Início',
  scenarios: [{
    name: 'resumo-menu-e-rolagem',
    gestures: ['tap', 'swipe', 'scroll'],
    async run({ page, touch, actions, assertions, step }) {
      await step('abrir Início', async () => {
        await actions.openTab('inicio');
        if (await actions.activeTab() !== 'viewInicio') throw new Error('viewInicio esperado');
        await assertions.visible('#viewInicio .inicio-grid');
      });

      await step('validar os três blocos principais', async () => {
        for (const selector of [
          '.advanced-dashboard-card',
          '.dashboard-next-payment-card',
          '.inicio-budget-card',
          '#inicioBudgets',
        ]) await assertions.visible('#viewInicio ' + selector);
      });

      if (await page.locator('#inicioBudgets [data-open-budget]').first().isVisible()) {
        await step('abrir e fechar orçamento', async () => {
          await touch.tap('#inicioBudgets [data-open-budget]');
          await assertions.visible('#viewBudget');
          await touch.tap('#viewBudget .management-page-back');
          await assertions.hidden('#viewBudget');
        });
      }

      await step('abrir e fechar Menu', async () => {
        await actions.openDrawer();
        await assertions.visible('#viewMenu');
        await assertions.visible('#menuMainContent');
        await actions.closeDrawer();
        await assertions.visible('#viewInicio');
      });

      if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 10)) {
        await step('rolar Início', async () => {
          await touch.swipe('body', { dy: -240, steps: 6, durationMs: 220 });
          if (!(await actions.scrollTop() > 0)) throw new Error('scrollY não avançou');
          await page.evaluate(() => scrollTo(0, 0));
        });
      }
    },
  }],
});
