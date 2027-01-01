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


