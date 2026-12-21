'use strict';

const { defineModule } = require('../../sim/api.cjs');

module.exports = defineModule({
  name: 'profile',
  title: 'Conta e configurações',
  scenarios: [
    {
      name: 'aparencia-avatares-categorias',
      gestures: ['tap', 'swipe', 'scroll'],
      async run({ page, touch, actions, assertions, step }) {
        await step('abrir Conta pelo Menu', async () => {
          await actions.openTab('profile');
          const activeTab = await actions.activeTab();
          if (activeTab !== 'viewMenu') throw new Error(`view principal esperada=viewMenu obtida=${activeTab}`);
          await assertions.visible('#viewProfile:not([hidden])');
          await assertions.visible('#viewProfile .profile-shell');
        });

        await step('abrir Preferências', async () => {
          await touch.tap('#viewMenu button[data-profile-section="preferences"]');
        });

        await step('abrir Aparência', async () => {
          await touch.tap('#btnAparencia');
          await assertions.visible('#panelThemePicker.open');
        });

        await step('aplicar tema escuro 2', async () => {
          await touch.tap('#panelThemePicker .dark-theme-option[data-theme="2"]');
          await page.waitForFunction(() => document.body.classList.contains('dark-mode') && document.body.dataset.darkTheme === '2', null, { timeout: 5_000 });
        });

        await step('restaurar tema claro 1', async () => {
          await touch.tap('#panelThemePicker .light-theme-option[data-theme="1"]');
          await page.waitForFunction(() => !document.body.classList.contains('dark-mode') && document.body.dataset.lightTheme === '1', null, { timeout: 5_000 });
        });

        await step('fechar Aparência', async () => {
          await touch.tap('#panelThemePicker .modal-close');
          await actions.closePanels();
          await assertions.hidden('#panelThemePicker.open');
        });

        await step('abrir avatares', async () => {
          await touch.tap('#btnOpenAvatarGrid');
          await assertions.visible('#panelAvatar.open');
        });
        await step('fechar avatares', async () => {
          await touch.tap('#panelAvatar .modal-close');
          await actions.closePanels();
          await assertions.hidden('#panelAvatar.open');
        });

        await step('abrir Categorias', async () => {
          await touch.tap('#btnCategoria');
          await assertions.visible('#panelCategoria.open');
        });
        await step('fechar Categorias', async () => {
          await touch.tap('#panelCategoria .modal-close');
          await actions.closePanels();
          await assertions.hidden('#panelCategoria.open');
        });

        await step('swipe vertical', async () => {
          await touch.swipe('body', { dy: -240, steps: 6, durationMs: 220 });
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
