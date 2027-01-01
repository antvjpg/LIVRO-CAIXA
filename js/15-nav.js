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
  let VIEW_PERIOD_KEY;
  let viewPeriod;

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


