'use strict';

const { defineModule } = require('../../sim/api.cjs');

module.exports = defineModule({
  name: 'inicio',
  title: 'Início',
  scenarios: [
    {
      name: 'gestos-e-paineis',
      gestures: ['tap', 'doubleTap', 'longPress', 'swipe', 'scroll'],
      async run({ page, touch, actions, assertions, step }) {
        await step('abrir Início', async () => {
          await actions.openTab('inicio');
          const activeTab = await actions.activeTab();
          if (activeTab !== 'viewInicio') throw new Error(`aba ativa esperada=viewInicio obtida=${activeTab}`);
        });

        if (await page.locator('#btnTogglePeriodBar').isVisible()) {
          await step('expandir barra de período', async () => {
            const before = await page.getAttribute('#universalPeriodBar', 'class');
            await touch.tap('#btnTogglePeriodBar');
            await page.waitForFunction((prev) => document.getElementById('universalPeriodBar')?.className !== prev, before, { timeout: 5_000 });
          });

          await step('recolher barra de período', async () => {
            const before = await page.getAttribute('#universalPeriodBar', 'class');
            await touch.tap('#btnTogglePeriodBar');
            await page.waitForFunction((prev) => document.getElementById('universalPeriodBar')?.className !== prev, before, { timeout: 5_000 });
          });
        }

        if (await page.locator('[data-open-budget]').first().isVisible()) {
          await step('abrir orçamento', async () => {
            await touch.tap('[data-open-budget]');
            await assertions.visible('#panelOrcamento.open');
          });
          await step('fechar orçamento', async () => {
            await touch.tap('#panelOrcamento .modal-close');
            await actions.closePanels();
            await assertions.hidden('#panelOrcamento.open');
          });
        }

        const spark = 'main > .inicio-patrimony-evolution .balance-symbol';
        if (await page.locator(spark).first().isVisible()) {
          const initial = await page.getAttribute(spark, 'aria-expanded');
          await step('tap sparkline', async () => {
            await touch.tap(spark);
            await page.waitForFunction(([sel, prev]) => document.querySelector(sel)?.getAttribute('aria-expanded') !== prev, [spark, initial], { timeout: 5_000 });
          });
          await step('restaurar sparkline', async () => {
            await touch.tap(spark);
            await page.waitForFunction(([sel, prev]) => document.querySelector(sel)?.getAttribute('aria-expanded') === prev, [spark, initial], { timeout: 5_000 });
          });
          await step('double tap sparkline', async () => {
            await touch.doubleTap(spark);
            await page.waitForFunction(([sel, prev]) => document.querySelector(sel)?.getAttribute('aria-expanded') === prev, [spark, initial], { timeout: 5_000 });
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
