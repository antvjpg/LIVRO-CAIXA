// [PATCH] Metas — isolamento de aba / switchTab
// Menus contextuais Contas ("•••") vivem em js/25-bills-receivables.js (fonte única).
/* Metas como aba própria — resolve switchTabOriginal em tempo de chamada (nunca captura undefined) */
(function () {
  function runOriginalSwitchTab(tab, ctx, args) {
    var original = window.switchTabOriginal;
    if (typeof original !== 'function') {
      console.error('[Metas] switchTabOriginal indisponível');
      try {
        if (typeof logError === 'function') {
          logError('Sistema', 'erro de interface', 'Falha', 'switchTabOriginal indefinido ao navegar para ' + tab);
        }
      } catch (e) {}
      return;
    }
    return original.apply(ctx, args);
  }

  window.switchTab = function(tab) {
    if (tab === 'goals') {
      // Usa o fluxo original para manter invariantes (histórico/scroll/pocket/period selector/render base).
      var result = runOriginalSwitchTab(tab, this, arguments);

      // Preserva layout especial de Metas acessada pelo Menu (Menu + Metas ativos).
      document.querySelectorAll('.tab-content').forEach(function(view) {
        view.classList.remove('active');
      });
      document.querySelectorAll('.nav-tab').forEach(function(button) {
        button.classList.remove('active');
      });

      var menuView = document.getElementById('viewMenu');
      var goalsView = document.getElementById('viewGoals');
      var goalsButton = document.getElementById('tabBtnGoals');
      var goalsOverlay = document.getElementById('modalOverlay');
      if (goalsOverlay) goalsOverlay.classList.remove('open');
      document.querySelectorAll('.panel.open').forEach(function(panel) {
        panel.classList.remove('open');
      });

      if (menuView) menuView.classList.add('active');
      if (goalsView) goalsView.classList.add('active');
      if (goalsButton) goalsButton.classList.add('active');

      try { document.body.dataset.tab = 'goals'; } catch (e) {}
      if (typeof currentTab !== 'undefined') currentTab = 'goals';
      if (typeof persistLastTab === 'function') persistLastTab('goals');

      document.querySelectorAll('.mobile-bottom-nav button').forEach(function(button) {
        button.classList.remove('is-active');
      });
      var goalsNav = document.querySelector('.mobile-bottom-nav');
      if (goalsNav) goalsNav.removeAttribute('data-active');

      if (typeof renderGoalsList === 'function') {
        try { renderGoalsList(); } catch (e) { console.warn(e); }
      }
      if (typeof initMoneyMasks === 'function') {
        try { initMoneyMasks(); } catch (e) {}
      }

      return result;
    }

    // Saindo de Metas
    var goalsView = document.getElementById('viewGoals');
    var goalsButton = document.getElementById('tabBtnGoals');
    if (goalsView) goalsView.classList.remove('active');
    if (goalsButton) goalsButton.classList.remove('active');

    var result = runOriginalSwitchTab(tab, this, arguments);

    // Reforço da pílula BNI — usa a aba já resolvida por updateNavIndicator
    // (fonte única: mapeia 'dash'→'dashboard' e abas secundárias→'caixa'),
    // em vez do nome cru de 'tab', que não casa com nenhum destino da nav.
    var nav = document.querySelector('.mobile-bottom-nav');
    var navActive = (nav && nav.dataset.active) || tab || 'inicio';
    document.querySelectorAll('.mobile-bottom-nav button').forEach(function(button) {
      button.classList.toggle('is-active', button.dataset.destination === navActive);
    });
    if (nav) nav.dataset.active = navActive;

    // Garantir que o body não fique preso em goals
    if (document.body.dataset.tab === 'goals') {
      document.body.dataset.tab = tab || 'inicio';
    }

    return result;
  };

  document.addEventListener('click', function(event) {
    var item = event.target.closest('[data-drawer-action="goals"]');
    if (!item) return;
    event.preventDefault();
    window.switchTab('goals');
    var menu = document.getElementById('navMenuOverlay');
    if (menu) {
      menu.classList.remove('is-open');
      menu.setAttribute('aria-hidden', 'true');
      document.getElementById('btnToggleNavMenu')?.setAttribute('aria-expanded', 'false');
    }
  });
})();
