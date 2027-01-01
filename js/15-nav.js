/* LIVRO-CAIXA · js/15-nav.js — persistência de aba/sub-aba (estado de navegação). Conteúdo preservado; navegação real em 99-init.js. */


  // Persistência de aba/sub-aba (última tela)
  let LAST_TAB_STORAGE_KEY = 'livrocaixa_last_tab';
  let LAST_PROFILE_SECTION_STORAGE_KEY = 'livrocaixa_last_profile_section';

  let TAB_NAMES = ['dash', 'dashboard', 'contas', 'invest', 'pockets', 'cards', 'receivables', 'bills', 'goals', 'inicio', 'menu'];

  let currentTab;

  let lastTabRestored;


  function normalizeLastTab(tab) {
    if (tab === 'profile') return 'menu';
    if (tab === 'caixa') return 'contas';
    return tab;
  }

  function persistLastTab(tab) {
    try {
      if (tab && TAB_NAMES.includes(tab)) sessionStorage.setItem(LAST_TAB_STORAGE_KEY, tab);
    } catch (e) {}
  }

  function getLastTab() {
    try {
      const savedTab = normalizeLastTab(sessionStorage.getItem(LAST_TAB_STORAGE_KEY));
      if (savedTab && TAB_NAMES.includes(savedTab)) return savedTab;
    } catch (e) {}
    return '';
  }

  function persistLastProfileSection(section) {
    try {
      if (section) sessionStorage.setItem(LAST_PROFILE_SECTION_STORAGE_KEY, section);
      else sessionStorage.removeItem(LAST_PROFILE_SECTION_STORAGE_KEY);
    } catch (e) {}
  }

  function getLastProfileSection() {
    try { return sessionStorage.getItem(LAST_PROFILE_SECTION_STORAGE_KEY) || ''; } catch (e) { return ''; }
  }

  // Período de visão (estado/persistência/UI) — canônico aqui (nav/estado de visão)
  let VIEW_PERIOD_KEY = 'livrocaixa_view_period_v18_08';
  let viewPeriod = { mode: 'month', month: (typeof currentMonthYM === 'function' ? currentMonthYM() : '') };

  function loadViewPeriod() {
    try {
      const saved = JSON.parse(localStorage.getItem(VIEW_PERIOD_KEY) || 'null');
      if (saved && (saved.mode === 'all' || /^\d{4}-\d{2}$/.test(String(saved.month || '')))) {
        viewPeriod = { mode: saved.mode === 'all' ? 'all' : 'month', month: saved.month || currentMonthYM() };
      }
    } catch (err) { viewPeriod = { mode:'month', month:currentMonthYM() }; }
  }
  function saveViewPeriod() { try { localStorage.setItem(VIEW_PERIOD_KEY, JSON.stringify(viewPeriod)); } catch (err) {} }
  function updatePeriodUI() {
    const label = periodLabel();
    const activeTop = document.getElementById('periodActiveLabelTop');
    const input = document.getElementById('periodMonthInput');
    const picker = document.getElementById('btnPeriodPicker');
    if (activeTop) activeTop.textContent = viewPeriod.mode === 'all' ? 'Todo o histórico' : label;
    if (picker) picker.setAttribute('aria-label', viewPeriod.mode === 'all' ? 'Escolher mês (todo o histórico selecionado)' : `Escolher mês: ${label}`);
    if (input) input.value = viewPeriod.mode === 'all' ? '' : viewPeriod.month;
  }
  function setViewPeriod(mode, month = currentMonthYM(), rerender = true) {
    viewPeriod = { mode: mode === 'all' ? 'all' : 'month', month: String(month || currentMonthYM()).slice(0,7) };
    saveViewPeriod(); updatePeriodUI();
    if (rerender) { renderCategorySummary(); renderLedger(); renderInvestments(); renderPocketBalances(); renderPockets(); renderPeriodSummaries(); if (typeof renderContasMovements === 'function' && !document.getElementById('contasMovementsView')?.hidden) renderContasMovements(); }
  }
  function shiftViewPeriod(delta) {
    if (viewPeriod.mode === 'all') return;
    const [year, month] = viewPeriod.month.split('-').map(Number);
    const date = new Date(year, month - 1 + delta, 1);
    setViewPeriod('month', `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`);
  }
  window.shiftViewPeriod = shiftViewPeriod;
  window.setViewPeriod = setViewPeriod;

  const MENU_TABS = new Set(['dash', 'dashboard', 'goals', 'bills', 'cards', 'receivables']);
  function goBackToPreviousTab() {
    const activeTab = (document.body.dataset.tab || 'inicio');
    if (activeTab === 'inicio') return false;
    // Abas acessadas pelo Menu voltam ao Menu.
    if (MENU_TABS.has(activeTab) && typeof window.switchTab === 'function') {
      try { window.switchTab('menu', { fromBack: true }); return true; } catch (_) {}
    }
    const h = window.tabHistory || [];
    while (h.length && (h[h.length - 1] === activeTab)) h.pop();
    const prev = h.pop();
    if (prev && prev !== activeTab && typeof window.switchTab === 'function') {
      try { window.switchTab(prev, { fromBack: true }); return true; } catch (_) {}
    }
    try { window.switchTab('inicio'); return true; } catch (_) { return false; }
  }
  window.goBackTab = goBackToPreviousTab;

  function syncPeriodSelectorPlacement(tabName) {
    const targetByTab = {
      inicio: '#viewInicio .inicio-header .inicio-header-title-row',
      contas: '#contasHeader .contas-header-title-row',
      pockets: '#viewPockets .pockets-header-title-row',
      invest: '#viewInvest .invest-header-title-row'
    };
    const selector = targetByTab[tabName] || null;
    if (typeof placePeriodSelector === 'function') {
      placePeriodSelector(selector);
      return;
    }
    const bar = document.getElementById('universalPeriodBar');
    if (!bar) return;
    const target = selector ? document.querySelector(selector) : null;
    if (target && bar.parentElement !== target) target.appendChild(bar);
    bar.classList.toggle('section-hidden', !target);
  }

  function bindPeriodPickerUI() {
    const prev = document.getElementById('btnPeriodPrev');
    const next = document.getElementById('btnPeriodNext');
    const picker = document.getElementById('btnPeriodPicker');
    const input = document.getElementById('periodMonthInput');
    const all = document.getElementById('btnPeriodAll');
    if (prev) prev.addEventListener('click', () => { if (window.shiftViewPeriod) window.shiftViewPeriod(-1); });
    if (next) next.addEventListener('click', () => { if (window.shiftViewPeriod) window.shiftViewPeriod(1); });
    if (picker) picker.addEventListener('click', () => { if (input) input.showPicker(); });
    if (input) input.addEventListener('change', () => { if (input.value && window.setViewPeriod) window.setViewPeriod('month', input.value); });
    if (all) all.addEventListener('click', () => {
      const isAll = all.getAttribute('aria-pressed') === 'true';
      if (window.setViewPeriod) window.setViewPeriod(isAll ? 'month' : 'all');
    });
  }

  function initPeriodBarUI() {
    bindPeriodPickerUI();
    document.getElementById('universalPeriodBar')?.addEventListener('click', (event) => {
      if (event.target && typeof event.target.closest === 'function' && event.target.closest('.period-controls')) return;
      const bar = document.getElementById('universalPeriodBar');
      const btn = document.getElementById('btnTogglePeriodBar');
      if (!bar || !btn) return;
      bar.classList.toggle('is-collapsed');
      const collapsed = bar.classList.contains('is-collapsed');
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
    const src = document.getElementById('periodActiveLabel');
    const top = document.getElementById('periodActiveLabelTop');
    if (src && top) {
      const mo = new MutationObserver(() => { top.textContent = src.textContent; });
      mo.observe(src, { childList: true, characterData: true, subtree: true });
      top.textContent = src.textContent;
    }
  }
  window.initPeriodBarUI = initPeriodBarUI;

  function initFabUI() {
    const todayLabelEl = document.getElementById('todayLabel');
    if (todayLabelEl) todayLabelEl.textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
    const fab = document.getElementById('fabAdd');
    if (fab) fab.onclick = () => {
      const activeTab = document.body.dataset.tab || (typeof currentTab !== 'undefined' ? currentTab : 'inicio');
      if (activeTab === 'dashboard') { if (typeof openModal === 'function') openModal('panelAiChat'); return; }
      if (activeTab === 'bills') { if (typeof openBillModal === 'function') openBillModal(); }
      else if (activeTab === 'receivables') { if (typeof openReceivableModal === 'function') openReceivableModal(); }
      else if (activeTab === 'invest') { if (typeof openNewInvestModal === 'function') openNewInvestModal(); }
      else if (activeTab === 'pockets') { if (typeof openNewPocketModal === 'function') openNewPocketModal(); }
      else if (activeTab === 'cards') { if (typeof openNewCardModal === 'function') openNewCardModal(); }
      else if (activeTab === 'goals') { if (typeof openNewGoalModal === 'function') openNewGoalModal(); }
      else { if (typeof openNewEntryModal === 'function') openNewEntryModal(); }
    };
    if (typeof updateFabAriaLabel === 'function') updateFabAriaLabel(document.body.dataset.tab || (typeof currentTab !== 'undefined' ? currentTab : 'inicio'));
  }
  window.initFabUI = initFabUI;

  // ESC + navegação de Voltar (extraído de js/99-init.js)
  function initBackNav() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (document.body.classList.contains('pocket-detail-open') && typeof window.closePocketDetail === 'function') {
          window.closePocketDetail();
          return;
        }
        closeAllPanels();
      }
    });

    /* Navegação interna do botão/gesto Voltar: fecha modais primeiro;
       se não houver modal aberto, volta para a aba inicial "Caixa";
       na raiz, deixa o sistema tratar a saída normalmente. */
    const appBackState = { livrocaixa: true };
    const hasOpenBackOverlay = () => Boolean(
      document.getElementById('modalOverlay')?.classList.contains('open') ||
      document.querySelector('.panel.open') ||
      document.getElementById('emojiFloatOverlay')?.classList.contains('open') ||
      document.getElementById('bill-day-panel')
    );
    const subpaginaVisivel = (id) => {
      const el = document.getElementById(id);
      return !!el && !el.hidden;
    };
    const goBackInsideApp = () => {
      /* Ordem: modal/painel por cima, depois subpáginas da mais interna para a
         mais externa, e por fim a aba principal. */
      if (hasOpenBackOverlay()) {
        try { closeAllPanels(); } catch (_) {}
        return true;
      }
      if (subpaginaVisivel('contasMovementsView') && typeof window.closeContasMovements === 'function') {
        window.closeContasMovements();
        return true;
      }
      if (subpaginaVisivel('pocketMovementsView') && typeof window.closePocketMovements === 'function') {
        window.closePocketMovements();
        return true;
      }
      if (document.body.classList.contains('pocket-detail-open') && typeof window.closePocketDetail === 'function') {
        window.closePocketDetail();
        return true;
      }
      if (document.body.classList.contains('investment-detail-open') && typeof window.closeInvestmentDetail === 'function') {
        window.closeInvestmentDetail();
        return true;
      }
      if (document.body.classList.contains('invest-wallet-open') && typeof window.closeInvestWallet === 'function') {
        window.closeInvestWallet();
        return true;
      }
      const managementVoltar = document.querySelector('#menuProfileHost .management-page-panel:not([hidden]) .management-page-back');
      if (managementVoltar) { managementVoltar.click(); return true; }
      const menuVoltar = document.querySelector('.menu-profile-subview:not([hidden]) .menu-profile-back')
        || document.querySelector('#viewLabs:not([hidden]) [data-labs-back]')
        || document.querySelector('#viewLog:not([hidden]) [data-log-back]');
      if (menuVoltar) {
        menuVoltar.click();
        return true;
      }
      if (goBackToPreviousTab()) return true;
      return false;
    };
    window.addEventListener('popstate', () => {
      if (!goBackInsideApp()) return; // na raiz: deixa o sistema fechar o app
      try { history.pushState(appBackState, ''); } catch (_) {}
    });
    // Entrada extra para consumir a primeira ação de Voltar dentro do app
    try { history.pushState(appBackState, ''); } catch (_) {}
  }
  window.initBackNav = initBackNav;

  function initTabBoot() {
    currentTab = 'inicio';
    lastTabRestored = false;
    try { document.body.dataset.tab = currentTab; } catch (e) {}
    /* sessionStorage (e não localStorage): a aba vale só durante a sessão —
       sobrevive a F5/atualização, mas some ao fechar o app (volta no Livro-Caixa). */
    try { localStorage.removeItem(LAST_TAB_STORAGE_KEY); } catch (e) {}
    /* Exportado: o patch de Metas (scripts externos) roda FORA deste closure do
       DOMContentLoaded e precisa salvar a aba 'goals' pelo guard typeof. */
    window.persistLastTab = persistLastTab;
  }
  window.initTabBoot = initTabBoot;

  function initTabNav() {
    /* [JS 09] EVENTOS / INTERAÇÕES / MODAIS */
    window.tabScrollPositions = window.tabScrollPositions || {};
    const tabScrollPositions = window.tabScrollPositions;
    window.tabHistory = window.tabHistory || [];
    document.querySelectorAll('.mobile-bottom-nav button').forEach((button) => {
      button.addEventListener('click', () => {
        if (!button.dataset.destination) return;
        switchTab(button.dataset.destination);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    window.switchTabOriginal = function(tabName, opts = {}) {
      if (tabName === 'caixa') tabName = 'contas';
      /* Reabrir Menu pela navegação principal sempre retorna à lista de áreas. */
      const menuNavState = window.menuNav?.state || {};
      const menuOverlayOpen = !!menuNavState.activeMenuSubview || (menuNavState.refs?.menuSubviews || []).some(view => !view.hidden);
      if (menuOverlayOpen) window.closeMenuProfile?.(false);
      const previousTab = currentTab;
      const sameTab = previousTab === tabName;
      if (!sameTab && previousTab && !opts.fromBack && !opts.skipHistory) {
        const h = window.tabHistory;
        if (h[h.length - 1] !== previousTab) h.push(previousTab);
        if (h.length > 30) h.splice(0, h.length - 30);
      }
      if (previousTab && previousTab !== tabName) tabScrollPositions[previousTab] = window.scrollY;
      if (tabName !== 'pockets' && typeof window.closePocketDetail === 'function') window.closePocketDetail();
      currentTab = tabName;
      persistLastTab(tabName);
      try { document.body.dataset.tab = tabName || 'inicio'; } catch (e) {}
      if (tabName !== 'invest') document.body.classList.remove('invest-wallet-open');
      document.body.classList.add('tab-changing');
      window.setTimeout(() => document.body.classList.remove('tab-changing'), 240);
      updateNavIndicator(tabName);
      document.getElementById('tabBtnDash')?.classList.toggle('active', tabName === 'dash');
      document.getElementById('tabBtnContas')?.classList.toggle('active', tabName === 'contas');
      document.getElementById('tabBtnInvest')?.classList.toggle('active', tabName === 'invest');
      document.getElementById('tabBtnPockets')?.classList.toggle('active', tabName === 'pockets');
      document.getElementById('tabBtnCards')?.classList.toggle('active', tabName === 'cards');
      document.getElementById('tabBtnReceivables')?.classList.toggle('active', tabName === 'receivables');
      document.getElementById('viewDashboard')?.classList.toggle('active', tabName === 'dash');
      document.getElementById('viewContas')?.classList.toggle('active', tabName === 'contas');
      document.getElementById('viewInvest')?.classList.toggle('active', tabName === 'invest');
      document.getElementById('viewPockets')?.classList.toggle('active', tabName === 'pockets');
      document.getElementById('viewCards')?.classList.toggle('active', tabName === 'cards');
      document.getElementById('viewReceivables')?.classList.toggle('active', tabName === 'receivables');
      document.getElementById('viewBills')?.classList.toggle('active', tabName === 'bills');
      document.getElementById('viewGoals')?.classList.toggle('active', tabName === 'goals');
      document.getElementById('viewInicio')?.classList.toggle('active', tabName === 'inicio');
      document.getElementById('viewMenu')?.classList.toggle('active', tabName === 'menu');
      document.getElementById('balanceStrip')?.classList.toggle('section-hidden', tabName !== 'inicio');
      syncPeriodSelectorPlacement(tabName);
      if (tabName === 'bills') renderBills();
      if (tabName === 'cards') renderCards();
      if (tabName === 'receivables') renderReceivables();
      if (tabName === 'invest') { renderInvestments(); refreshStaleInvestmentQuotes(); }
      if (tabName === 'goals') {
        document.getElementById('modalOverlay')?.classList.remove('open');
        document.querySelectorAll('.panel.open').forEach(panel => panel.classList.remove('open'));
        if (typeof renderGoalsList === 'function') { try { renderGoalsList(); } catch (e) { console.warn(e); } }
        if (typeof initMoneyMasks === 'function') { try { initMoneyMasks(); } catch (e) {} }
      }
      const inicioBudgetRows = tabName === 'inicio' && typeof dashBudgetRows === 'function' ? dashBudgetRows() : null;
      if (tabName === 'dashboard' || tabName === 'dash') {
        renderDashboardViews();
      } else if (tabName === 'inicio') {
        renderAdvancedDashboard({ budgetRows: inicioBudgetRows });
      }
      if (tabName === 'inicio' && typeof renderInicioBudgets === 'function') {
        renderInicioBudgets(inicioBudgetRows);
      }
      // C6-INICIO-02 — a faixa muda entre Início e Livro-Caixa; reconstruí-la
      // após a troca mantém o card Patrimônio Total apenas em caixa.
      if (tabName === 'inicio' || tabName === 'contas') {
        if (typeof renderBalances === 'function') renderBalances();
      } else if (typeof syncPatrimonySparklines === 'function') {
        syncPatrimonySparklines(!!currentUser && !!firstLoadDone);
      }
      if (tabName === 'contas') renderCategorySummary();
      const navEl = document.querySelector('.mobile-bottom-nav');
      const navActive = navEl?.dataset.active || tabName;
      navEl?.querySelectorAll('button').forEach(button => button.classList.toggle('is-active', button.dataset.destination === navActive));
      if (sameTab) window.scrollTo(0, 0);
      else if (tabScrollPositions[tabName] != null) {
        const target = tabScrollPositions[tabName];
        requestAnimationFrame(() => window.scrollTo(0, target));
      }
      if (typeof updateFabAriaLabel === 'function') updateFabAriaLabel(tabName);
    };
    // Base da navegação: BNI e onclick usam switchTab
    if (typeof window.switchTab !== 'function') {
      window.switchTab = window.switchTabOriginal;
    }
    /* Restaura a última aba de forma síncrona no bootstrap para evitar o "flash":
       abrir no Livro-Caixa e só, após o carregamento assíncrono do Firebase, voltar
       para a aba anterior. Chama switchTab (não apenas dataset.tab) para que as
       classes .active das views e a pílula da barra inferior sejam atualizadas.
       Executado aqui (depois de switchTabOriginal e window.switchTab definidos)
       para que o patch de metas e o switch original estejam disponíveis. */
    let bootTab = currentTab || 'inicio';
    try {
      const savedTab = (typeof getLastTab === 'function') ? getLastTab() : normalizeLastTab(sessionStorage.getItem(LAST_TAB_STORAGE_KEY));
      if (savedTab && TAB_NAMES.includes(savedTab) && typeof window.switchTab === 'function') {
        bootTab = savedTab;
        currentTab = savedTab;
        lastTabRestored = true;
        document.body.dataset.tab = savedTab;
        window.switchTab(savedTab);
      } else {
        document.body.dataset.tab = bootTab;
      }
    } catch (e) {}
    /* Posicionamento inicial do seletor de período: o HTML o coloca no host de Contas,
       mas a aba ativa pode ser outra (padrão: Início). Sincroniza sempre no boot. */
    syncPeriodSelectorPlacement(bootTab);

    // Drawer actions (dependem de tabScrollPositions)
    document.querySelectorAll('[data-drawer-action]').forEach(button => button.addEventListener('click', () => {
      const action = button.dataset.drawerAction;
      const scrollTo = id => document.getElementById(id)?.scrollIntoView({ behavior:'smooth', block:'start' });
      if (action === 'inicio') { tabScrollPositions.inicio = 0; window.switchTab('inicio'); window.scrollTo({ top:0, behavior:'smooth' }); }
      if (action === 'overview') { tabScrollPositions.contas = 0; window.switchTab('contas'); window.scrollTo({ top:0, behavior:'smooth' }); }
      if (action === 'dash') { tabScrollPositions.dash = 0; window.switchTab('dash'); window.scrollTo({ top:0, behavior:'smooth' }); }
      if (action === 'entries') { window.switchTab('contas'); setTimeout(() => scrollTo('ledgerBody'), 20); }
      if (action === 'bills') window.switchTab('bills');
      if (action === 'receivables') window.switchTab('receivables');
      if (action === 'cards') window.switchTab('cards');
      if (action === 'novoLog') window.openMenuLog?.();
      if (action === 'logout') {
        if (confirm('Deseja realmente sair da sua conta? Seus dados continuam salvos na nuvem — só a sessão neste aparelho é encerrada.')) { simpleLog?.info?.('auth.session', 'Logout solicitado (menu).'); auth.signOut(); }
      }
      if (action === 'lab') openFeatureProfile();
      if (action === 'reports') { window.switchTab('contas'); setTimeout(() => scrollTo('categorySummary'), 20); }
      if (action === 'pockets') window.switchTab('pockets');
      if (action === 'goals') window.switchTab('goals');
      if (action === 'investments') window.switchTab('invest');
      if (action === 'banks') openBankManagementPanel();
      if (action === 'categories') document.getElementById('btnCategoria')?.click();
      if (action === 'theme') document.getElementById('btnThemeToggle')?.click();
      if (action === 'profile') window.openMenuProfile?.(button.dataset.profileSection || 'account', button);
      if (action === 'budget') openBudgetModal();
    }));
  }
  window.initTabNav = initTabNav;


