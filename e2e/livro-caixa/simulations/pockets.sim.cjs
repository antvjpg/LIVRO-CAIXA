'use strict';

const { defineModule } = require('../../sim/api.cjs');

module.exports = defineModule({
  name: 'pockets',
  title: 'Caixinha',
  scenarios: [
    {
      name: 'painel-e-rolagem',
      gestures: ['tap', 'drag', 'swipe', 'scroll'],
      async run({ page, touch, actions, assertions, step }) {
        await step('abrir Caixinhas', async () => {
          await actions.openTab('pockets');
          const activeTab = await actions.activeTab();
          if (activeTab !== 'viewPockets') throw new Error(`aba ativa esperada=viewPockets obtida=${activeTab}`);
        });

        if (await page.locator('.pocket-box .action-btn.move').first().isVisible()) {
          await step('abrir movimentações da caixinha', async () => {
            await touch.tap('.pocket-box .action-btn.move');
            await assertions.visible('#panelPocketMovement.open');
          });
          await step('fechar movimentações da caixinha', async () => {
            await touch.tap('#panelPocketMovement .modal-close');
            await actions.closePanels();
            await assertions.hidden('#panelPocketMovement.open');
          });
        }

        if (await page.locator('#pocketGrid .pocket-box').count() >= 2) {
          await step('arrastar caixinha', async () => {
            const before = await page.evaluate(() => [...document.querySelectorAll('#pocketGrid .pocket-box')].map((e) => e.dataset.itemId));
            await touch.drag('#pocketGrid .pocket-box .drag-handle', '#pocketGrid .pocket-box:nth-of-type(2)');
            await page.waitForFunction((prev) => {
              const now = [...document.querySelectorAll('#pocketGrid .pocket-box')].map((e) => e.dataset.itemId);
              return now.join('|') !== prev.join('|');
            }, before, { timeout: 5_000 });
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
