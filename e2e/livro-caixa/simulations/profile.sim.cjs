'use strict';

const { defineModule } = require('../../sim/api.cjs');

module.exports = defineModule({
  name: 'profile',
  title: 'Perfil',
  scenarios: [{
    name: 'menu-conta-preferencias-e-categorias',
    gestures: ['tap', 'swipe', 'scroll'],
    async run({ page, touch, actions, assertions, step }) {
      await step('abrir Conta pelo Menu', async () => {
        await actions.openTab('profile');
        if (await actions.activeTab() !== 'viewMenu') throw new Error('viewMenu esperado');
        await assertions.visible('#viewAccount:not([hidden])');
        await assertions.visible('#profile-section-account:not([hidden])');
      });

      await step('abrir e fechar avatar', async () => {
        await touch.tap('#btnOpenAvatarGrid');
        await assertions.visible('#panelAvatar.open');
        await touch.tap('#panelAvatar .modal-close');
        await actions.closePanels();
      });

      await step('abrir Preferências', async () => {
        await touch.tap('.menu-profile-subview:not([hidden]) .menu-profile-back');
        await assertions.visible('#menuMainContent');
        await touch.tap('#viewMenu button[data-profile-section="preferences"]');
        await assertions.visible('#profile-section-preferences:not([hidden])');
      });

      await step('abrir e fechar Aparência', async () => {
        await touch.tap('#btnAparencia');
        await assertions.visible('#panelThemePicker.open');
        await touch.tap('#panelThemePicker .modal-close');
        await actions.closePanels();
      });

      await step('abrir e fechar Categorias', async () => {
        await touch.tap('#btnCategoria');
        await assertions.visible('#viewCategory');
        await touch.tap('#viewCategory .management-page-back');
        await actions.closePanels();
      });

      await step('retornar ao Menu', async () => {
        await touch.tap('.menu-profile-subview:not([hidden]) .menu-profile-back');
        await assertions.visible('#menuMainContent');
      });

      if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 10)) {
        await step('rolar Menu', async () => {
          await touch.swipe('body', { dy: -240, steps: 6, durationMs: 220 });
          if (!(await actions.scrollTop() > 0)) throw new Error('scrollY não avançou');
          await page.evaluate(() => scrollTo(0, 0));
        });
      }
    },
  }],
});
