/* LIVRO-CAIXA · js/18-views.js — shell UI: closeAllPanels e inits de views/filtros/busca. */

  // Filtros/ledger/resumo de categorias/orçamentos: extraído para js/43-ledger.js

  // closeAllPanels: canônico aqui (UI/modais). Deps globais/DOM: closeFilterChoice/closeCategoryPicker,
  // pendingBillLaunch (25-bills), returnToEntryAfterCategory (10-state), window.closeBillDayPanel.
  window.closeAllPanels = function() {
    closeFilterChoice();
    closeCategoryPicker();
    /* Limpa o estado do painel de lançamento de conta; sem isso, cancelar o
       showConfirm interno de launchBill deixava pendingBillLaunch stale. */
    pendingBillLaunch = null;
    /* Painel "compromissos do dia" é um .modal-overlay dinâmico (#bill-day-panel).
       Sem removê-lo aqui, um Escape (handler global em keydown) escondia só o
       .panel.open interno e mantinha o overlay escuro preso na tela — deadlock
       com botão × inacessível, exigindo reload. closeBillDayPanel remove o overlay. */
    window.closeBillDayPanel?.();
    const overlay = document.getElementById('modalOverlay');
    overlay.classList.remove('open');
    document.querySelectorAll('.panel.open, .panel').forEach(p => p.classList.remove('open'));
    returnToEntryAfterCategory = false;

    /* Restaura o foco ao gatilho original somente se ele ainda pertence ao
       documento e continua visível/habilitado. Em logout/teardown, elementos
       removidos ou ocultos não recebem foco. */
    const returnFocus = window.__a11yModalReturnFocus;
    window.__a11yModalReturnFocus = null;
    const authOverlay = document.getElementById('authOverlay');
    const authenticatedUiVisible = !authOverlay || authOverlay.classList.contains('hidden');
    if (authenticatedUiVisible && returnFocus && returnFocus.isConnected && !returnFocus.disabled
      && returnFocus.getClientRects().length > 0
      && !returnFocus.closest('[hidden], [aria-hidden="true"], [inert]')
      && getComputedStyle(returnFocus).visibility !== 'hidden') {
      try { returnFocus.focus({ preventScroll: true }); }
      catch { try { returnFocus.focus(); } catch (_) {} }
    }
  };

  // Fechamento global por clique no backdrop (extraído de 99-init.js)
  document.getElementById('modalOverlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeAllPanels();
  });

  function initSingleActionGuard() {
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-single-action="1"]');
      if (!btn) return;
      const now = Date.now();
      const lockedUntil = Number(btn.dataset.actionLockedUntil || 0);
      if (now < lockedUntil) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      btn.dataset.actionLockedUntil = String(now + 1200);
      btn.classList.add('single-action-locked');
      setTimeout(() => {
        if (Number(btn.dataset.actionLockedUntil || 0) <= Date.now()) {
          btn.classList.remove('single-action-locked');
        }
      }, 1250);
    }, true);
  }
  window.initSingleActionGuard = initSingleActionGuard;

  function initViewsListeners() {
    const catChartBreakpoint = window.matchMedia('(max-width: 680px)');
    if (typeof catChartBreakpoint.addEventListener === 'function') {
      catChartBreakpoint.addEventListener('change', () => { if (catChartInstances.out || catChartInstances.in) renderCategorySummary(); });
    } else if (typeof catChartBreakpoint.addListener === 'function') {
      catChartBreakpoint.addListener(() => { if (catChartInstances.out || catChartInstances.in) renderCategorySummary(); });
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !currentUser) return;
      refreshFinancialIndicators();
    });
  }
  window.initViewsListeners = initViewsListeners;

  function initSearchNotifUI() {
    document.getElementById('btnNotifications')?.addEventListener('click', openNotifications);
    document.getElementById('btnUniversalSearch')?.addEventListener('click', openUniversalSearch);
    document.getElementById('btnOpenMenuPage')?.addEventListener('click', () => window.switchTab('menu'));
    document.querySelector('[data-close-search]')?.addEventListener('click', closeUniversalSearch);
    document.getElementById('universalSearchInput')?.addEventListener('input', event => renderUniversalSearchResults(event.target.value || ''));
    document.getElementById('universalSearchOverlay')?.addEventListener('click', event => { if (event.target.id === 'universalSearchOverlay') closeUniversalSearch(); });
    document.getElementById('universalSearchResults')?.addEventListener('click', event => {
      const item = event.target.closest('[data-search-kind]');
      if (item) universalSearchGo(item.dataset.searchKind, item.dataset.searchId);
    });
    document.querySelector('[data-close-notifications]')?.addEventListener('click', closeNotifications);
    document.getElementById('notificationOverlay')?.addEventListener('click', event => { if (event.target.id === 'notificationOverlay') closeNotifications(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeNotifications(); closeUniversalSearch(); } });
  }
  window.initSearchNotifUI = initSearchNotifUI;

  function initFilterUI() {
    const btnOpenFilters = document.getElementById('btnOpenFilters');
    if (btnOpenFilters) btnOpenFilters.onclick = () => { closeFilterChoice(); openModal('panelFiltros'); };
    document.getElementById('filterBankTrigger').onclick = () => openFilterChoice('bank');
    document.getElementById('filterCategoryTrigger').onclick = () => openFilterChoice('category');
    document.getElementById('filterChoiceClose').onclick = closeFilterChoice;
    document.getElementById('filterChoiceConfirm').onclick = closeFilterChoice;
    document.getElementById('filterChoiceSearch').addEventListener('input', event => { filterChoiceSearchTerm = event.target.value || ''; renderFilterChoiceList(); });
    document.getElementById('fCategoriaTrigger').onclick = () => openCategoryPicker();
    document.getElementById('catPickerClose').onclick = closeCategoryPicker;
    document.getElementById('catPickerSearch').addEventListener('input', event => { catPickerSearchTerm = event.target.value || ''; renderCatPickerList(); });
    document.getElementById('btnApplyFilters').onclick = () => { closeFilterChoice(); refreshFilteredViews(); closeAllPanels(); };

    document.getElementById('btnClearFilters').onclick = () => {
      document.getElementById('filterFlow').value = '';
      document.getElementById('filterDateStart').value = '';
      document.getElementById('filterDateEnd').value = '';
      clearSelectedFilterValues('filterBank');
      clearSelectedFilterValues('filterCategory');
      document.getElementById('filterText').value = '';
      refreshFilterChoiceSummaries();
      if (activeFilterChoice) renderFilterChoiceList();
      refreshFilteredViews();
    };
  }
  window.initFilterUI = initFilterUI;
