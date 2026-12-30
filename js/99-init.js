/* LIVRO-CAIXA · js/99-init.js — dispatcher DOMContentLoaded: fiiação (listeners, handlers e chamadas) extraída de app.js (app.js: 457-15501). Separação por responsabilidade; conteúdo preservado. */
/* [JS 10] INICIALIZAÇÃO / BOOTSTRAP */
document.addEventListener('DOMContentLoaded', () => {
  // Diagnóstico (Log): captura erros globais para o log local (sem dados sensíveis).
  if (!window.__lcGlobalLogInstalled) {
    window.__lcGlobalLogInstalled = true;
    window.addEventListener('error', (ev) => {
      try { simpleLog?.error?.('app.error', 'Erro global não tratado.', ev?.error || ev?.message || 'erro', { origem: ev?.filename ? String(ev.filename).split('/').pop() : undefined, linha: ev?.lineno || undefined }); } catch {}
    });
    window.addEventListener('unhandledrejection', (ev) => {
      try { const r = ev?.reason; simpleLog?.error?.('app.promise', 'Promise rejeitada sem tratamento.', r, { tipo: r?.name || typeof r }); } catch {}
    });
  }
  /* As áreas internas do Menu são páginas próprias, abrigadas em menuProfileHost. */
  const profileViewIds = ['viewAccount', 'viewPreferences', 'viewSecurity', 'viewReconciliation', 'viewIntelligence'];
  const profileViews = profileViewIds.map(id => document.getElementById(id)).filter(Boolean);
  const profileViewBySection = {
    account: document.getElementById('viewAccount'),
    preferences: document.getElementById('viewPreferences'),
    security: document.getElementById('viewSecurity'),
    reconciliation: document.getElementById('viewReconciliation'),
    intelligence: document.getElementById('viewIntelligence'),
  };
  const profileHost = document.getElementById('menuProfileHost');
  const menuMainContent = document.getElementById('menuMainContent');
  const menuLogView = document.getElementById('viewLog');
  const menuLabsView = document.getElementById('viewLabs');
  const menuLabsBack = menuLabsView?.querySelector('[data-labs-back]');
  const managementPanels = ['viewBank', 'viewCategory', 'viewBudget'].map(id => document.getElementById(id)).filter(Boolean);
  const LAST_MANAGEMENT_PAGE_KEY = 'livrocaixa_last_management_page';
  /* Único dono da visibilidade das subviews internas do Menu (uma por vez). */
  const menuSubviews = [...profileViews, menuLogView, menuLabsView, ...managementPanels].filter(Boolean);
  let activeMenuSubview = null;
  function setMenuSubview(target = null, opts = {}) {
    menuSubviews.forEach(view => { view.hidden = view !== target; });
    if (menuMainContent) menuMainContent.hidden = !!target;
    document.body.classList.toggle('menu-account-open', !!target && opts.kind !== 'management');
    document.body.classList.toggle('menu-management-open', !!target && opts.kind === 'management');
    activeMenuSubview = target || null;
    /* No máximo uma chave persistida por vez: a view aberta é a única lembrada. */
    if (typeof persistLastProfileSection === 'function') persistLastProfileSection('');
    try { sessionStorage.removeItem(LAST_MANAGEMENT_PAGE_KEY); } catch (e) {}
    if (opts.persist === 'profile' && typeof persistLastProfileSection === 'function') persistLastProfileSection(opts.section || '');
    else if (opts.persist === 'management' && opts.id) {
      try { sessionStorage.setItem(LAST_MANAGEMENT_PAGE_KEY, opts.id); } catch (e) {}
    }
    if (opts.scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function closeMenuSubview() {
    activeProfileEntry?.setAttribute('aria-expanded', 'false');
    activeProfileEntry = null;
    setMenuSubview(null, { scroll: true });
  }
  window.setMenuSubview = setMenuSubview;
  let activeProfileEntry = null;
  let managementReturnToEntry = false;
  function closeManagementPage(opts = {}) {
    managementReturnToEntry = false;
    if (activeMenuSubview && managementPanels.includes(activeMenuSubview)) {
      let kept = null;
      if (opts.keepPersisted) { try { kept = sessionStorage.getItem(LAST_MANAGEMENT_PAGE_KEY); } catch (e) {} }
      closeMenuSubview();
      if (kept) { try { sessionStorage.setItem(LAST_MANAGEMENT_PAGE_KEY, kept); } catch (e) {} }
    } else if (!opts.keepPersisted) { try { sessionStorage.removeItem(LAST_MANAGEMENT_PAGE_KEY); } catch (e) {} }
  }
  function openManagementPage(id, options = {}) {
    const panel = document.getElementById(id);
    if (!panel || !profileHost) return;
    /* No cadastro rápido, fecha apenas a camada visual do lançamento:
       os valores digitados permanecem no DOM para restaurar o formulário. */
    if (options.returnToEntry && typeof window.closeAllPanels === 'function') window.closeAllPanels();
    if ((document.body.dataset.tab || currentTab) !== 'menu') window.switchTab('menu');
    setMenuSubview(panel, { kind: 'management', persist: 'management', id, scroll: true });
    if (!panel.dataset.managementBackReady) {
      const back = document.createElement('button');
      back.type = 'button'; back.className = 'menu-profile-back management-page-back';
      back.innerHTML = '<span aria-hidden="true">‹</span> Voltar ao Menu';
      back.addEventListener('click', () => closeManagementPage());
      const anchor = panel.querySelector('.management-page-header') || panel.querySelector('h3');
      anchor?.insertAdjacentElement('beforebegin', back);
      panel.dataset.managementBackReady = 'true';
    }
    managementReturnToEntry = !!options.returnToEntry;
  }
  managementPanels.forEach(panel => {
    panel.hidden = true;
    profileHost?.appendChild(panel);
    panel.querySelector('.modal-close')?.remove();
  });
  window.openManagementPage = openManagementPage;
  window.closeManagementPage = closeManagementPage;
  const menuLogBack = menuLogView?.querySelector('[data-log-back]');
  if (menuLogView && profileHost) { menuLogView.classList.remove('panel'); menuLogView.hidden = true; profileHost.appendChild(menuLogView); }
  if (menuLabsView && profileHost) { menuLabsView.classList.remove('panel'); menuLabsView.hidden = true; profileHost.appendChild(menuLabsView); }
  profileViews.forEach(view => {
    if (!profileHost) return;
    profileHost.appendChild(view);
    view.setAttribute('role', 'region');
    view.hidden = true;
  });

  /* Rede de segurança: registrada NO INÍCIO do handler para que qualquer erro
     posterior em inicialização não impeça o registro. Se a sessão não resolver
     em 8s (callback Firebase pendurado ou erro antes do auth), revela o login
     em vez de deixar o loader preso. Se a sessão chegar depois do timeout,
     o fluxo normal esconde o login e segue. */
  window.authResolved = false;
  setTimeout(() => {
    const loginOv = document.getElementById('authOverlay');
    const loaderOv = document.getElementById('syncOverlay');
    const loaderPendente = loaderOv && !loaderOv.classList.contains('hidden');
    if (window.authResolved && !loaderPendente) return;
    if (loaderOv) loaderOv.classList.add('hidden');
    if (loginOv && !window.currentUser) loginOv.classList.remove('hidden');
  }, 8000);

  // PWA: registra o Service Worker e disponibiliza a instalação quando o navegador permitir.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js?v=20-02').then(reg => {
      console.log('[PWA] Service Worker registrado:', reg.scope);
    }).catch(err => { console.warn('[PWA] Falha ao registrar Service Worker:', err); });
  }

    document.querySelectorAll('.mobile-bottom-nav button').forEach((button) => {
      button.addEventListener('click', () => {
        if (!button.dataset.destination) return;
        switchTab(button.dataset.destination);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  banks = [];
  categories = [];
  entries = [];
  investments = [];
  pockets = [];
  yieldsLog = [];
  recurringBills = [];
  receivables = [];
  budgets = [];
  goals = [];
  invoiceLaunches = [];
  cards = [];
  purchases = [];
  editingCardId = null;
  editingPurchaseId = null;
  pendingImport = [];
  FEATURE_SETTINGS_KEY = 'livrocaixa-feature-settings';
  featureSettings = { reminders: true, projectionMonths: 6, reminderAdvanceDays: 3, monthlySavingsGoal: 0, pushNotifications: false, lockOnOpen: true, lockGraceMinutes: 5 };
  FCM_TOKEN_KEY = 'livrocaixa-fcm-token';
  pushForegroundBound = false;
  pendingImportSource = '';
  currentType = 'in';
  editingEntryId = null;
  pendingOperations = {}; // Rastreador de operações pendentes por ID
  window.pendingOperations = pendingOperations; // Tornar acessível para outros módulos
  initialisationComplete = false; // Será definido após a inicialização completa
  initialisationState = 'loading'; // Estados: 'loading', 'ready', 'error'
  // Inicia o rastreamento de uma operação assíncrona
  function trackOperation(operationId) {
    pendingOperations[operationId] = { startedAt: Date.now(), userId: currentUser?.uid };
  }
  // Remove o rastro de uma operação ao concluí-la
  function finishOperation(operationId) {
    delete pendingOperations[operationId];
  }
  // Invalida todas as operações de um usuário diferente
  function invalidateUserOperations(uid) {
    Object.keys(pendingOperations).forEach(id => {
      if (pendingOperations[id].userId && pendingOperations[id].userId !== uid) {
        delete pendingOperations[id];
      }
    });
  }

// Atualizar interface de Proteção Local após featuresettings estar inicializado

  let returnToEntryAfterCategory = false;
  editingInvestId = null;
  editingPocketId = null;
  investmentMovementTarget = null;
  catChartInstances = { out: null, in: null };
  catChartOutsideClickHandler = null;

  const catChartBreakpoint = window.matchMedia('(max-width: 680px)');
  if (typeof catChartBreakpoint.addEventListener === 'function') {
    catChartBreakpoint.addEventListener('change', () => { if (catChartInstances.out || catChartInstances.in) renderCategorySummary(); });
  } else if (typeof catChartBreakpoint.addListener === 'function') {
    catChartBreakpoint.addListener(() => { if (catChartInstances.out || catChartInstances.in) renderCategorySummary(); });
  }
  normalizeMoney = (n) => {
    const v = Number(n);
    if (!Number.isFinite(v)) return 0;
    // evita -0,00 por resíduo de ponto flutuante; não mascara déficits reais
    return Math.abs(v) < 0.005 ? 0 : v;
  };
  fmt = (n) => {
    const v = normalizeMoney(n);
    return MONEY_FORMATTER.format(v);
  };
  fmtPrecise = (n) => {
    const v = Number(n);
    if (!Number.isFinite(v) || v === 0 || Math.abs(v) >= 0.01) return fmt(v);
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 4,
      maximumFractionDigits: 8
    }).format(v);
  };
  /* Formatação monetária única em BRL para entradas, relatórios e gráficos. */
  MONEY_FORMATTER = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const FONT_STORAGE_KEY = 'livrocaixa_display_font';
  const DISPLAY_FONTS = ['plus-jakarta', 'inter', 'roboto', 'open-sans', 'space-grotesk', 'manrope', 'outfit', 'sora'];
  const savedFont = localStorage.getItem(FONT_STORAGE_KEY);
  if (savedFont && DISPLAY_FONTS.includes(savedFont)) document.body.dataset.font = savedFont;
  todayISO = () => {
    const d = new Date();
    const offset = d.getTimezoneOffset();
    return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
  };
  currentMonthYM = () => todayISO().slice(0, 7);
  FINANCIAL_CYCLE_STORAGE_KEY = 'livrocaixa_financial_cycle_start_day';
  BUDGET_ALERT_STORAGE_KEY = 'livrocaixa_budget_alerts_shown';
  BACKUP_SCHEMA_VERSION = 4;
  SESSION_IDLE_MS = 30 * 60 * 1000;
  sessionIdleTimer = null;
  sessionLastActivity = Date.now();
  sessionSecurityStarted = false;


  // Proteção contra toques/cliques duplicados muito rápidos.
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
  themeBtn = document.getElementById('btnThemeToggle');
  themeColorMeta = document.querySelector('meta[name="theme-color"]');

  const lightThemePicker = document.getElementById('lightThemePicker');
  lightThemeOptions = Array.from(document.querySelectorAll('.light-theme-option'));
  LIGHT_THEME_STORAGE_KEY = 'livro-caixa-light-theme';
  LIGHT_THEME_COLORS = {
    '1': '#F7F5EF',
    '2': '#F8F7F2',
    '3': '#FAF9F6',
    '4': '#FBF6EF',
    '5': '#F9F9F9'
  };

  const darkThemePicker = document.getElementById('darkThemePicker');
  darkThemeOptions = Array.from(document.querySelectorAll('.dark-theme-option'));
  DARK_THEME_STORAGE_KEY = 'livro-caixa-dark-theme';
  DARK_THEME_COLORS = {
    '1': '#1A1917',
    '2': '#121212',
    '3': '#0F1712',
    '4': '#141410',
    '5': '#000000'
  };
  THEME_IDS_MIGRATED_KEY = 'livro-caixa-theme-ids-v2';


  if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
    setThemeToggleIcon(true);
    applyDarkTheme(getSavedDarkTheme());
  } else applyLightTheme(getSavedLightTheme());
  lightThemeOptions.forEach(option => {
    option.addEventListener('click', () => {
      /* Permite escolher uma paleta clara mesmo quando o app está em modo
         escuro: primeiro sai do dark-mode, depois aplica o tema claro. */
      if (document.body.classList.contains('dark-mode')) {
        document.body.classList.remove('dark-mode');
        setThemeToggleIcon(false);
        localStorage.setItem('theme', 'light');
      }
      applyLightTheme(option.dataset.theme);
      renderCategorySummary();
      renderInvestments();
      renderPockets();
      renderPocketBalances();
      window.__skipValueRefresh = true;
      renderBalances();
      window.__skipValueRefresh = false;
      requestAnimationFrame(() => syncPatrimonySparklines(!!currentUser && !!firstLoadDone));
    });
  });
  darkThemeOptions.forEach(option => {
    option.addEventListener('click', () => {
      /* Permite escolher uma paleta escura mesmo quando o app está em modo
         claro: primeiro entra no dark-mode, depois aplica o tema escuro. */
      if (!document.body.classList.contains('dark-mode')) {
        document.body.classList.add('dark-mode');
        setThemeToggleIcon(true);
        localStorage.setItem('theme', 'dark');
      }
      applyDarkTheme(option.dataset.theme);
      renderCategorySummary();
      renderInvestments();
      renderPockets();
      renderPocketBalances();
      window.__skipValueRefresh = true;
      renderBalances();
      window.__skipValueRefresh = false;
      requestAnimationFrame(() => syncPatrimonySparklines(!!currentUser && !!firstLoadDone));
    });
  });

  try { localStorage.removeItem('livro-caixa-oliva-sec'); } catch (e) {}
  themeBtn.onclick = () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    // Flaticon permanece fixo no botão; não substituir por SVG.
    themeBtn?.querySelector('.fi')?.setAttribute('aria-hidden', 'true');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    if (isDark) applyDarkTheme(getSavedDarkTheme());
    else applyLightTheme(getSavedLightTheme());
    renderCategorySummary();
    renderInvestments();
    renderPockets();
    renderPocketBalances();
    window.__skipValueRefresh = true;
    renderBalances();
    window.__skipValueRefresh = false;
    requestAnimationFrame(() => syncPatrimonySparklines(!!currentUser && !!firstLoadDone));
    renderDashboardTab();
  };

  // Perfil → Aparência: abre modal de tema e paleta
  document.getElementById('btnAparencia')?.addEventListener('click', () => {
    if (typeof openModal === 'function') openModal('panelThemePicker');
  });

  // Suporte a tecla ESC para fechar modais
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
  LAST_TAB_STORAGE_KEY = 'livrocaixa_last_tab';
  PATRIMONY_SPARK_STORAGE_KEY = 'livro-caixa-patrimony-spark';
  patrimonySparkVisible = localStorage.getItem(PATRIMONY_SPARK_STORAGE_KEY) !== '0';
  TAB_NAMES = ['dash', 'dashboard', 'contas', 'invest', 'pockets', 'cards', 'receivables', 'bills', 'goals', 'inicio', 'menu'];
  currentTab = 'inicio';
  lastTabRestored = false;

  try { document.body.dataset.tab = currentTab; } catch (e) {}
  /* sessionStorage (e não localStorage): a aba vale só durante a sessão —
     sobrevive a F5/atualização, mas some ao fechar o app (volta no Livro-Caixa). */
  try { localStorage.removeItem(LAST_TAB_STORAGE_KEY); } catch (e) {}
  /* Exportado: o patch de Metas (scripts externos) roda FORA deste closure do
     DOMContentLoaded e precisa salvar a aba 'goals' pelo guard typeof. */
  window.persistLastTab = persistLastTab;

  document.getElementById('universalPeriodBar')?.addEventListener('click', (event) => {
    if (event.target && typeof event.target.closest === 'function' && event.target.closest('.period-controls')) return;
    const bar = document.getElementById('universalPeriodBar');
    const btn = document.getElementById('btnTogglePeriodBar');
    if (!bar || !btn) return;
    bar.classList.toggle('is-collapsed');
    const collapsed = bar.classList.contains('is-collapsed');
    btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  });
  // sync top label with main period label when updated
  (function syncPeriodTopLabel(){
    const src = document.getElementById('periodActiveLabel');
    const top = document.getElementById('periodActiveLabelTop');
    if (!src || !top) return;
    const mo = new MutationObserver(() => { top.textContent = src.textContent; });
    mo.observe(src, { childList:true, characterData:true, subtree:true });
    top.textContent = src.textContent;
  })();

  /* Period picker handlers (v18-12) */
  (function bindPeriodPicker(){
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
  })();

  /* [JS 09] EVENTOS / INTERAÇÕES / MODAIS */
  const tabScrollPositions = {};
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
  window.tabHistory = window.tabHistory || [];
  window.switchTabOriginal = function(tabName, opts = {}) {
    if (tabName === 'caixa') tabName = 'contas';
    /* Reabrir Menu pela navegação principal sempre retorna à lista de áreas. */
    const menuOverlayOpen = !!activeMenuSubview || menuSubviews.some(view => !view.hidden);
    if (menuOverlayOpen) closeMenuProfile(false);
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
    let savedTab = sessionStorage.getItem(LAST_TAB_STORAGE_KEY);
    if (savedTab === 'profile') {
      savedTab = 'menu';
      sessionStorage.setItem(LAST_TAB_STORAGE_KEY, 'menu');
    }
    if (savedTab === 'caixa') {
      savedTab = 'contas';
      sessionStorage.setItem(LAST_TAB_STORAGE_KEY, 'contas');
    }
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
  COLLECTIONS = ['banks', 'categories', 'entries', 'investments', 'pockets', 'yieldsLog', 'recurringBills', 'receivables', 'budgets', 'goals', 'cards', 'purchases', 'invoiceLaunches'];
  lastSynced = { banks: {}, categories: {}, entries: {}, investments: {}, pockets: {}, yieldsLog: {}, recurringBills: {}, receivables: {}, budgets: {}, goals: {}, invoiceLaunches: {}, cards: {}, purchases: {} };
  realtimeUnsubscribers = [];

  window.moveInvestment = (id, direction) => moveDisplayItem('investments', id, direction);
  window.movePocket = (id, direction) => moveDisplayItem('pockets', id, direction);

  window.addEventListener('error', event => {
    const error = event.error || new Error(event.message || 'Erro de interface');
    if (!error.__livroCaixaLogged) { error.__livroCaixaLogged = true; console.error('erro de interface', error); }
  });
  window.addEventListener('unhandledrejection', event => {
    console.error('rejeição assíncrona', event.reason || new Error('Promise rejeitada sem motivo informado'));
  });
  VIEW_PERIOD_KEY = 'livrocaixa_view_period_v18_08';
  viewPeriod = { mode: 'month', month: currentMonthYM() };
  /* INVEST_TOTAL_*_KEY são `const` globais em js/18-render-core.js (mesmo valor).
     Atribuí-los aqui lançava "TypeError: Assignment to constant variable" no
     DOMContentLoaded, abortando todo o restante da inicialização (inclusive o
     bindAuthHandlers do botão Google). Ler a chave já declarada basta. */
  investTotalViewMode = 'asset';
  CATEGORY_PALETTE = ['#93584B', '#386D54', '#B89034', '#426980', '#593553', '#AA825A', '#678974', '#AC5E88'];
  CATEGORY_ICON_RULES = [
    [/aliment|restaur|mercado|comida/i, '🍔'], [/transporte|uber|ônibus|combust/i, '🚗'],
    [/moradia|casa|aluguel|luz|água/i, '🏠'], [/salário|renda|receb|trabalho/i, '💰'],
    [/invest|cripto|cdb|renda fixa/i, '📈'], [/lazer|jogo|cinema|stream/i, '🎮'],
    [/compra|loja/i, '🛒'], [/saúde|farmácia|médic/i, '❤️'], [/educa|curso|livro/i, '📚'], [/transfer/i, '↔️']
  ];
  categoryColorMap = new Map();
  normalizeTextKey = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('pt-BR');
  EMOJI_CATALOG = window.LC_EMOJI_CATALOG || [];
  emojiFloatPending = null;
  categoryIconTouched = false;
  categoryIconSuggested = null;

  initCategoryEmojiPicker();
  updateNavIndicator(currentTab);
  SATS_PER_BTC = 100000000;

  window.updateInvestFormLayout = function() {
    const type = document.getElementById('iTipo').value;
    const cryptoBox = document.getElementById('cryptoFields');
    const rendaFixaBox = document.getElementById('rendaFixaFields');
    const simplesBox = document.getElementById('valorSimplesField');
    const unidadesInput = document.getElementById('iUnidades');
    const unidadesLabel = document.getElementById('iUnidadesLabel');
    const cotacaoLabel = document.getElementById('iCotacaoLabel');
    cryptoBox.style.display = 'none';
    rendaFixaBox.style.display = 'none';
    simplesBox.style.display = 'none';
    if (isCryptoType(type)) {
      cryptoBox.style.display = 'contents';
      if (isBitcoinType(type)) {
        unidadesLabel.textContent = editingInvestId ? 'Saldo Inicial em SATS' : 'Saldo Inicial em SATS';
        unidadesInput.step = '1';
        unidadesInput.placeholder = 'Ex: 2000';
        cotacaoLabel.textContent = 'Cotação (R$ por BTC)';
        document.getElementById('iUnidadesAtualLabel').textContent = 'Saldo Final em SATS';
        document.getElementById('iUnidadesAtual').step = '1';
      } else {
        unidadesLabel.textContent = 'Saldo Inicial';
        unidadesInput.step = '0.00000001';
        unidadesInput.placeholder = 'Ex: 50.00';
        cotacaoLabel.textContent = 'Cotação (R$ por unidade)';
        document.getElementById('iUnidadesAtualLabel').textContent = 'Saldo Final';
        document.getElementById('iUnidadesAtual').step = '0.00000001';
      }
      updateInvestmentMainValue();
    } else if (type === 'Renda Fixa') {
      rendaFixaBox.style.display = 'contents';
      simplesBox.style.display = 'contents';
    } else {
      simplesBox.style.display = 'contents';
    }
    if (type === 'Renda Fixa') updateFixedIncomeFormCurrent();
  };
  priceChartInstances = {};
  unitsWarningLogged = new Set();
  activeFilterChoice = null;
  filterChoiceSearchTerm = '';
  FINANCIAL_INDICATORS_DOC_FIELD = 'financialIndicators';
  financialIndicatorsPersistedJson = '';
  financialIndicatorsOwnerUid = '';
  financialIndicatorsWarnedNoClient = false;
  financialIndicatorsLastError = '';


  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !currentUser) return;
    refreshFinancialIndicators();
  });

  pinUnlocked = false;
  lastPinActivity = {};

  document.addEventListener('pointerdown', () => { if (pinUnlocked && typeof markPinActivity === 'function') markPinActivity(); }, { passive: true });
  document.addEventListener('keydown', () => { if (pinUnlocked && typeof markPinActivity === 'function') markPinActivity(); }, { passive: true });
  window.addEventListener('pagehide', () => { if (pinUnlocked && hasLocalPin()) markPinActivity(); persistPinActivity(); });
  setInterval(() => {
    if (!pinUnlocked || !currentUser || !hasLocalPin() || featureSettings.lockOnOpen === false) return;
    const grace = pinGraceMs();
    if (grace > 0 && (!currentUser?.uid || Date.now() - (lastPinActivity?.[currentUser.uid] || 0) >= grace)) lockPinNow();
  }, 20000);
  loadFeatureSettings();
  loadViewPeriod();
  setupPushForegroundHandler();
  initGoalsForm();

  dashboardIncomeCatChartInstance = null;
  dashboardMonthlyFlowChartInstance = null;
  DASH_FILTERS_KEY = 'livrocaixa_dashboard_filters_v1';
  DASH_SCHEMA_VERSION = 1;
  DASH_DAYS_PER_MONTH = 30.4375;
  DASH_PERIODS = {
    '7d':  { label: '7 dias',  days: 7,   bucket: 'day'   },
    '30d': { label: '30 dias', days: 30,  bucket: 'chunk' },
    '3m':  { label: '3 meses', months: 3, bucket: 'month' },
    '6m':  { label: '6 meses', months: 6, bucket: 'month' },
    '1y':  { label: '1 ano',   months: 12, bucket: 'month' }
  };
  dashFilters = { period: '30d', account: '', compare: true, customStart: '', customEnd: '' };
  dashCommitmentsExpanded = false;


  dashLoadFilters();

  function renderDashboardViews() {
    renderAdvancedDashboard();
    if (currentTab === 'dash') {
      renderDashboardTab();
    } else {
      dashSyncFilterUI(buildDashboardSummary());
    }
  }

  window.LivroCaixaDashboard = {
    schemaVersion: DASH_SCHEMA_VERSION,
    buildSummary: buildDashboardSummary,
    refresh: renderDashboardTab,
    refreshAll: renderDashboardViews
  };
  dashFlowChartInstance = null;


  window.toggleDashCommitments = function() {
    dashCommitmentsExpanded = !dashCommitmentsExpanded;
    renderDashboardTab();
  };

  (function bindDashboardFilters() {
    const bar = document.getElementById('dashFilterBar');
    if (!bar) return;

    bar.querySelectorAll('[data-dash-period]').forEach(button => {
      button.addEventListener('click', () => {
        const period = button.dataset.dashPeriod;
        if (period === 'custom') {
          openCustomPeriodModal();
          return;
        }
        if (!DASH_PERIODS[period]) return;
        dashFilters.period = period;
        dashSaveFilters();
        renderDashboardViews();
      });
    });

    const select = document.getElementById('dashAccountFilter');
    select?.addEventListener('change', () => {
      dashFilters.account = select.value;
      dashSaveFilters();
      renderDashboardViews();
    });

    const compare = document.getElementById('dashCompare');
    compare?.addEventListener('change', () => {
      dashFilters.compare = Boolean(compare.checked);
      dashSaveFilters();
      renderDashboardViews();
    });
  })();
  featureSettingsAutosaveTimer = 0;
  isSaving = false;

  const FEATURE_AUTOSAVE_IDS = [
    'featureReminders', 'featureReminderAdvanceDays',
    'featureSavingsGoalAmount', 'chkLockOnOpen', 'featureLockGrace'
  ];
  FEATURE_AUTOSAVE_IDS.forEach(id => document.getElementById(id)?.addEventListener('change', scheduleFeatureSettingsAutosave));
  document.getElementById('featureBudgetRows')?.addEventListener('change', scheduleFeatureSettingsAutosave);
  document.getElementById('featureBudgetRows')?.addEventListener('input', scheduleFeatureSettingsAutosave);
  compoundCalcChartInstance = null;

document.getElementById('btnRunAnomalyScan')?.addEventListener('click', () => {
  /* Checklist 17: anomalias + diagnóstico de consistência aparecem juntos
     no card de resultado (.analysis-result-card). O status fica com uma
     linha curta (região aria-live) — o detalhe vive só no card. */
  const anomalies = runAnomalyScan();
  const issues = runDiagnostics();
  const card = document.getElementById('profileAnalysisCard');
  const body = document.getElementById('profileAnalysisCardBody');
  const results = document.getElementById('diagnosticResults');
  const status = document.getElementById('profileAnalysisStatus');
  if (results) results.innerHTML = '';
  if (card && body) {
    card.hidden = false;
    const itemHTML = (title, detail) => `<div class="analysis-item"><strong>${escapeHTML(title)}:</strong><span>${escapeHTML(detail)}</span></div>`;
    const anomaliesHTML = anomalies.length
      ? anomalies.slice(0, 5).map(item => itemHTML(item.category, `${fmt(item.value)} no mês atual, contra média de ${fmt(item.average)}.`)).join('')
      : itemHTML('Sem anomalias', 'Nenhuma anomalia estatística encontrada com pelo menos dois meses de histórico.');
    const issuesHTML = issues.length
      ? issues.map(i => itemHTML(i.title, i.detail)).join('')
      : itemHTML('Tudo certo', 'Nenhuma inconsistência encontrada.');
    body.innerHTML = `<strong>Anomalias</strong>${anomaliesHTML}<strong>Diagnóstico de consistência</strong>${issuesHTML}`;
  }
  if (status) status.innerHTML = 'Análise concluída · resultado no cartão abaixo.';
});
  document.getElementById('btnGenerateMonthlyReview')?.addEventListener('click', generateMonthlyReview);
  document.getElementById('btnRunCompoundCalc')?.addEventListener('click', runCompoundInterest);
  document.getElementById('ciBenchCustom')?.addEventListener('change', (event) => {
    const rate = document.getElementById('ciBenchmarkRate');
    if (event.target.checked && rate && !rate.value) rate.value = compoundRateInputValue(compoundBenchmarkRatePct('cdi'));
  });
  document.getElementById('ciTermUnit')?.addEventListener('change', (event) => {
    const months = document.getElementById('ciMonths');
    if (months) months.max = event.target.value === 'd' ? '18000' : '600';
  });
  document.getElementById('ciRatePeriod')?.addEventListener('change', (event) => {
    const rate = document.getElementById('ciRate');
    if (!rate) return;
    const cdiMode = event.target.value === 'c';
    rate.placeholder = cdiMode ? '100' : '0,80';
    if (cdiMode && (rate.value === '' || rate.value === '0,8')) rate.value = '100';
    if (!cdiMode && rate.value === '100') rate.value = '0,8';
  });

  let pendingReconciliation = null;
  document.getElementById('btnBiometricUnlock')?.addEventListener('click', async () => {
    const error = document.getElementById('pinUnlockError');
    const btn = document.getElementById('btnBiometricUnlock');
    const opId = `bio_unlock_${Date.now()}`;
    trackOperation(opId);
    if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
    try {
      const ok = await unlockWithBiometric();
      if (!ok) { if (error) error.textContent = 'Biometria não concluída. Ative em Perfil → Proteção local ou use o PIN.'; return; }
      if (error) error.textContent = '';
    } catch (err) {
      if (error) error.textContent = 'Biometria cancelada ou falhou. Use o PIN.';
    } finally {
      if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
      finishOperation(opId);
    }
  });
  document.getElementById('btnLockNow')?.addEventListener('click', () => { if (!hasLocalPin()) { const status = document.getElementById('pinSettingsStatus'); if (status) status.textContent = 'Ative um PIN antes de bloquear o aplicativo.'; return; } pinUnlocked = false; clearPinActivity(); closeAllPanels(); showPinOverlay(); });

  // Autosave para PIN (debounce 1s ao sair do campo)


  let pendingEnableLockOnOpen = false;
  let pinSetupMode = 'create'; // 'create' | 'change'

  function openPinSetupModal(mode = 'create') {
    pinSetupMode = mode === 'change' ? 'change' : 'create';
    const title = document.getElementById('pinSetupTitle');
    const hint = document.getElementById('pinSetupHint');
    const input = document.getElementById('pinSetupInput');
    const error = document.getElementById('pinSetupError');
    const saveBtn = document.getElementById('pinSetupSave');
    const isChange = pinSetupMode === 'change';
    if (title) title.childNodes[0].textContent = (isChange ? 'Alterar PIN ' : 'Configurar PIN ');
    if (hint) hint.textContent = isChange
      ? 'Digite um novo PIN local de 4 a 8 dígitos.'
      : 'Crie um PIN local de 4 a 8 dígitos para proteger o acesso neste dispositivo.';
    if (saveBtn) { saveBtn.textContent = isChange ? 'Salvar novo PIN' : 'Salvar PIN'; saveBtn.disabled = false; saveBtn.removeAttribute('aria-busy'); }
    if (input) { input.value = ''; }
    if (error) error.textContent = '';
    if (typeof openModal === 'function') openModal('panelPinSetup');
    setTimeout(() => { try { input?.focus(); } catch {} }, 60);
  }

  function closePinSetupModal() {
    const error = document.getElementById('pinSetupError');
    const input = document.getElementById('pinSetupInput');
    if (error) error.textContent = '';
    if (input) input.value = '';
    if (typeof window.closeAllPanels === 'function') window.closeAllPanels();
    else if (typeof closeAllPanels === 'function') closeAllPanels();
  }

  // Wiring modal PIN setup
  document.getElementById('pinSetupCancel')?.addEventListener('click', () => {
    pendingEnableLockOnOpen = false;
    closePinSetupModal();
    updateProtectionLocalUI();
  });
  document.querySelector('[data-pin-setup-close]')?.addEventListener('click', (e) => {
    e.preventDefault();
    pendingEnableLockOnOpen = false;
    closePinSetupModal();
    updateProtectionLocalUI();
  });
  // Se fechar clicando no backdrop/Escape, não deixar pendência de "ativar ao abrir" armada.
  document.getElementById('modalOverlay')?.addEventListener('click', (e) => {
    if (e.target !== e.currentTarget) return;
    const pinPanel = document.getElementById('panelPinSetup');
    if (pinPanel && pinPanel.classList.contains('open')) pendingEnableLockOnOpen = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const pinPanel = document.getElementById('panelPinSetup');
    if (pinPanel && pinPanel.classList.contains('open')) pendingEnableLockOnOpen = false;
  });
  document.getElementById('pinSetupSave')?.addEventListener('click', async () => {
    const input = document.getElementById('pinSetupInput');
    const error = document.getElementById('pinSetupError');
    const saveBtn = document.getElementById('pinSetupSave');
    const pin = String(input?.value || '').trim();
    if (!/^\d{4,8}$/.test(pin)) {
      if (error) error.textContent = 'PIN deve ter 4 a 8 dígitos numéricos.';
      input?.focus();
      return;
    }
    if (saveBtn) { saveBtn.disabled = true; saveBtn.setAttribute('aria-busy', 'true'); }
    if (error) error.textContent = '';
    try {
      if (pinSetupMode === 'change') {
        await changeLocalPin(pin);
      } else {
        await saveLocalPin(pin);
      }
      const enableLock = pendingEnableLockOnOpen;
      if (enableLock) {
        pendingEnableLockOnOpen = false;
        featureSettings = normalizeFeatureSettings({ ...featureSettings, lockOnOpen: true });
        persistFeatureSettings();
        persistProfileSettings().catch(err => console.error(err));
        render();
      }
      closePinSetupModal();
      updateProtectionLocalUI();
      const status = document.getElementById('pinSettingsStatus');
      if (status) status.textContent = pinSetupMode === 'change'
        ? 'PIN alterado com sucesso.'
        : (enableLock ? 'PIN ativado e bloqueio ao abrir/retornar ligado.' : 'PIN ativado. Você pode vincular a biometria neste aparelho.');
    } catch (err) {
      if (error) error.textContent = err.message || 'Não foi possível salvar o PIN.';
    } finally {
      if (saveBtn) { saveBtn.disabled = false; saveBtn.removeAttribute('aria-busy'); }
    }
  });

  // === Atualização dinâmica da interface de Proteção Local ===
  function updateProtectionLocalUI(opts = {}) {
    const focusPinSetup = !!opts.focusPinSetup;
    const lockOnOpen = featureSettings.lockOnOpen === true;
    const lockGrace = featureSettings.lockGraceMinutes || 0;
    const hasPin = hasLocalPin();
    const hasBio = hasBiometric();
    const supportsWa = supportsWebAuthn();

// Bloco: Bloqueio do aplicativo — controle real, acessível e único.
    const lockOnInput = document.getElementById('block-lock-on-open');
    if (lockOnInput) {
      lockOnInput.checked = hasPin && lockOnOpen;
      lockOnInput.disabled = false;
    }

// Bloco: PIN de segurança
    const pinStatusEl = document.getElementById('block-pin-status');
    const pinActionsEl = document.getElementById('block-pin-buttons');
    if (pinStatusEl) pinStatusEl.innerHTML = '';
    if (pinActionsEl) pinActionsEl.innerHTML = '';

    if (hasPin) {
      // PIN configurado - Estado B
      if (pinStatusEl) {
        const text = document.createTextNode('PIN configurado');
        pinStatusEl.appendChild(text);
      }
      if (pinActionsEl) {
        const btnChange = document.createElement('button');
        btnChange.className = 'btn-pin primary';
        btnChange.textContent = 'Alterar PIN';
        btnChange.addEventListener('click', () => openPinSetupModal('change'));
        pinActionsEl.appendChild(btnChange);

        const btnRemove = document.createElement('button');
        btnRemove.className = 'btn-pin secondary';
        btnRemove.textContent = 'Remover PIN';
        btnRemove.addEventListener('click', async () => {
          if (!confirm('Remover o PIN também desvincula a biometria deste dispositivo. Deseja continuar?')) return;
          const status = document.getElementById('pinSettingsStatus');
          btnRemove.disabled = true;
          btnRemove.setAttribute('aria-busy', 'true');
          try {
            await removeLocalPin();
            updateProtectionLocalUI();
            if (status) status.textContent = 'PIN removido deste dispositivo.';
          } catch (err) {
            updateProtectionLocalUI();
            if (status) status.textContent = (err && err.message) ? ('PIN removido localmente, mas houve falha ao desvincular biometria no servidor: ' + err.message) : 'PIN removido localmente, mas houve falha ao desvincular biometria no servidor.';
          } finally {
            btnRemove.disabled = false;
            btnRemove.removeAttribute('aria-busy');
          }
        });
        pinActionsEl.appendChild(btnRemove);
      }
    } else {
      // Sem PIN - Estado A
      if (pinStatusEl) {
        const text = document.createTextNode('Configure um PIN antes de vincular a biometria.');
        pinStatusEl.appendChild(text);
      }
      if (pinActionsEl) {
        const btnSetPin = document.createElement('button');
        btnSetPin.className = 'btn-pin primary';
        btnSetPin.textContent = 'Configurar PIN';
        btnSetPin.addEventListener('click', () => openPinSetupModal('create'));
        pinActionsEl.appendChild(btnSetPin);
        if (focusPinSetup) {
          openPinSetupModal('create');
        }
      }
    }

    // Bloco: Biometria
    const bioStatusEl = document.getElementById('block-bio-status');
    if (bioStatusEl) bioStatusEl.innerHTML = '';

    if (hasPin) {
      // PIN configurado
      if (supportsWa && hasBio) {
        // Estado C - Biometria vinculada
        if (bioStatusEl) {
          const indicator = document.createElement('span');
          indicator.textContent = 'Vinculada';
          bioStatusEl.appendChild(indicator);
          const btnUnlink = document.createElement('button');
          btnUnlink.textContent = 'Desvincular biometria';
          btnUnlink.className = 'btn-primary small';
          btnUnlink.addEventListener('click', async () => {
            btnUnlink.disabled = true;
            btnUnlink.setAttribute('aria-busy', 'true');
            try {
              await removeBiometric();
              updateProtectionLocalUI();
              const status = document.getElementById('pinSettingsStatus');
              if (status) status.textContent = 'Biometria desvinculada deste dispositivo.';
            } catch (err) {
              const status = document.getElementById('pinSettingsStatus');
              if (status) status.textContent = (err && err.message) ? err.message : 'Não foi possível desvincular a biometria.';
            } finally {
              btnUnlink.disabled = false;
              btnUnlink.removeAttribute('aria-busy');
            }
          });
          bioStatusEl.appendChild(btnUnlink);
        }
        // Informar que PIN continua disponível
        const pinNote = document.createElement('div');
        pinNote.className = 'block-bio-note';
        pinNote.textContent = 'PIN continua disponível como alternativa';
        bioStatusEl.appendChild(pinNote);
      } else if (hasPin && !supportsWa) {
        // Sem suporte WebAuthn
        if (bioStatusEl) {
          const text = document.createTextNode('Indisponível neste aparelho. O desbloqueio por PIN continua disponível.');
          bioStatusEl.appendChild(text);
        }
      } else {
        // PIN configurado, biometria não vinculada
        if (bioStatusEl) {
          const text = document.createTextNode('Não vinculada');
          bioStatusEl.appendChild(text);
          const btnLink = document.createElement('button');
          btnLink.textContent = 'Vincular biometria';
          btnLink.className = 'btn-primary small';
          btnLink.addEventListener('click', async () => {
            btnLink.disabled = true;
            btnLink.setAttribute('aria-busy', 'true');
            try {
              await registerBiometric();
              updateProtectionLocalUI();
            } catch (err) {
              const status = document.getElementById('pinSettingsStatus');
              if (status) status.textContent = err.message || 'Não foi possível vincular a biometria.';
            } finally {
              btnLink.disabled = false;
              btnLink.removeAttribute('aria-busy');
            }
          });
          bioStatusEl.appendChild(btnLink);
          // J4: confirmar disponibilidade real da plataforma (async, sem bloquear render)
          if (window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) {
            window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then((available) => {
              if (available === false && bioStatusEl && !hasBiometric()) {
                bioStatusEl.innerHTML = '';
                bioStatusEl.appendChild(document.createTextNode('Indisponível neste aparelho. O desbloqueio por PIN continua disponível.'));
              }
            }).catch(() => {});
          }
        }
      }
    } else {
      // Sem PIN - Estado A
      if (bioStatusEl) {
        const text = document.createTextNode('Configure um PIN antes de vincular a biometria.');
        bioStatusEl.appendChild(text);
      }
    }

    // Intervalo de tolerância: opções estáticas, estado derivado e listener único.
    const autoLockSelect = document.getElementById('block-autolock-select');
    const autoLockStatus = document.getElementById('block-autolock-status');
    if (autoLockSelect) {
      if (!autoLockSelect.dataset.optionsReady) {
        autoLockSelect.innerHTML = '';
        [['0', 'Sem tolerância'], ['1', '1 minuto'], ['5', '5 minutos'], ['10', '10 minutos']].forEach(([value, label]) => {
          const option = document.createElement('option');
          option.value = value;
          option.textContent = label;
          autoLockSelect.appendChild(option);
        });
        autoLockSelect.dataset.optionsReady = 'true';
      }
      autoLockSelect.value = String(lockGrace);
      autoLockSelect.disabled = !hasPin || !lockOnOpen;
      if (autoLockStatus) {
        autoLockStatus.textContent = !hasPin
          ? 'Configure um PIN para ativar o bloqueio.'
          : !lockOnOpen
            ? 'Ative a solicitação de desbloqueio para configurar o intervalo.'
            : lockGrace > 0
              ? 'Novo desbloqueio após ' + lockGrace + ' minuto' + (lockGrace > 1 ? 's' : '') + ' de inatividade.'
              : 'O aplicativo será bloqueado sempre que for aberto ou retomado.';
      }
      if (!autoLockSelect.dataset.changeBound) {
        autoLockSelect.addEventListener('change', () => {
          if (!hasLocalPin() || featureSettings.lockOnOpen !== true) {
            updateProtectionLocalUI();
            return;
          }
          featureSettings = normalizeFeatureSettings({
            ...featureSettings,
            lockGraceMinutes: Number.parseInt(autoLockSelect.value, 10) || 0
          });
          persistFeatureSettings();
          persistProfileSettings().catch(err => console.error(err));
          updateProtectionLocalUI();
        });
        autoLockSelect.dataset.changeBound = 'true';
      }
    }
  }

  // Controle de bloqueio ao abrir (checkbox presente no HTML).
  document.getElementById('block-lock-on-open')?.addEventListener('change', event => {
    if (event.target.checked && !hasLocalPin()) {
      event.target.checked = false;
      pendingEnableLockOnOpen = true;
      updateProtectionLocalUI({ focusPinSetup: true });
      const status = document.getElementById('pinSettingsStatus');
      if (status) status.textContent = 'Crie um PIN para ativar o bloqueio ao abrir ou retornar.';
      return;
    }
    pendingEnableLockOnOpen = false;
    featureSettings = normalizeFeatureSettings({ ...featureSettings, lockOnOpen: event.target.checked });
    persistFeatureSettings();
    persistProfileSettings().catch(err => console.error(err));
    render();
    updateProtectionLocalUI();
  });

  // Recuperação explícita: remove somente dados locais corrompidos após login válido.
  const resetLocalBtn = document.getElementById('btnResetLocalProtection');
  let resetLocalArmed = false;
  let resetLocalTimer = null;
  resetLocalBtn?.addEventListener('click', async () => {
    const status = document.getElementById('pinUnlockError');
    if (!resetLocalArmed) {
      resetLocalArmed = true;
      if (resetLocalBtn) resetLocalBtn.textContent = 'Confirmar redefinição local';
      if (status) status.textContent = 'Isso removerá o PIN e a biometria deste aparelho. O login da conta continua ativo. Toque novamente para confirmar.';
      clearTimeout(resetLocalTimer);
      resetLocalTimer = setTimeout(() => { resetLocalArmed = false; if (resetLocalBtn) resetLocalBtn.textContent = 'Redefinir proteção local'; }, 6000);
      return;
    }
    clearTimeout(resetLocalTimer);
    resetLocalArmed = false;
    if (resetLocalBtn) resetLocalBtn.textContent = 'Redefinir proteção local';
    resetLocalBtn.disabled = true;
    resetLocalBtn.setAttribute('aria-busy', 'true');
    let serverBioError = null;
    try {
      await removeLocalPin();
    } catch (err) {
      serverBioError = err;
    }
    try {
      featureSettings = normalizeFeatureSettings({ ...featureSettings, lockOnOpen: false, lockGraceMinutes: 0 });
      persistFeatureSettings();
      persistProfileSettings().catch(err => console.error(err));
      pinUnlocked = true;
      hidePinOverlay();
      updateProtectionLocalUI();
      if (status) status.textContent = serverBioError ? ('Proteção local removida neste aparelho, mas houve falha ao desvincular biometria no servidor: ' + (serverBioError.message || serverBioError)) : '';
    } finally {
      resetLocalBtn.disabled = false;
      resetLocalBtn.removeAttribute('aria-busy');
    }
  });

  // Executar na inicialização
  updateProtectionLocalUI();
  const APP_VERSION_LABEL = 'Livro-Caixa V.20-02 (opencode)';

  document.getElementById('profileAppVersion') && (document.getElementById('profileAppVersion').textContent = APP_VERSION_LABEL);


  // Acessibilidade: elementos com role=button precisam responder a Enter/Espaço.
  document.querySelectorAll('.menu-profile-subview .profile-item[role="button"]').forEach(item => {
    item.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      item.click();
    });
  });


  document.addEventListener('click', (e) => {
    const title = e.target.closest('.card-title');
    if (!title || e.target.closest('button, a')) return;
    title.classList.toggle('is-expanded');
  });
  const profileReminders = document.getElementById('featureReminders');
  profileReminders?.addEventListener('change', () => {
    featureSettings = normalizeFeatureSettings({ ...featureSettings, reminders: profileReminders.checked });
    persistFeatureSettings();
    persistProfileSettings().catch(err => console.error(err));
    render();
  });
  const profilePush = document.getElementById('featurePushNotifications');
  profilePush?.addEventListener('change', () => { setPushNotifications(profilePush.checked); });
  const profileLockOnOpen = document.getElementById('chkLockOnOpen');
  profileLockOnOpen?.addEventListener('change', () => {
    featureSettings = normalizeFeatureSettings({ ...featureSettings, lockOnOpen: profileLockOnOpen.checked });
    persistFeatureSettings();
    persistProfileSettings().catch(err => console.error(err));
  });
  const profileReminderAdvance = document.getElementById('featureReminderAdvanceDays');
  profileReminderAdvance?.addEventListener('change', () => {
    featureSettings = normalizeFeatureSettings({ ...featureSettings, reminderAdvanceDays: profileReminderAdvance.value });
    persistFeatureSettings();
    persistProfileSettings().catch(err => console.error(err));
    render();
  });
  const profileFont = document.getElementById('profileFont');
  if (profileFont) {
    if (document.body.dataset.font) profileFont.value = document.body.dataset.font;
    profileFont.addEventListener('change', () => {
      document.body.dataset.font = profileFont.value;
      localStorage.setItem(FONT_STORAGE_KEY, profileFont.value);
    });
  }


  /* Foto de perfil — 25 robôs expressivos (SVG local) */
  const avatarGeometricos = [
    { id: 'avatar-geometry-01', nome: 'Robô Dual', arquivo: 'assets/avatars/avatar-geometry-01.svg' },
    { id: 'avatar-geometry-02', nome: 'Robô Feliz', arquivo: 'assets/avatars/avatar-geometry-02.svg' },
    { id: 'avatar-geometry-03', nome: 'Robô Calmo', arquivo: 'assets/avatars/avatar-geometry-03.svg' },
    { id: 'avatar-geometry-04', nome: 'Robô Mal-humorado', arquivo: 'assets/avatars/avatar-geometry-04.svg' },
    { id: 'avatar-geometry-05', nome: 'Robô Piscando', arquivo: 'assets/avatars/avatar-geometry-05.svg' },
    { id: 'avatar-geometry-06', nome: 'Robô Animado', arquivo: 'assets/avatars/avatar-geometry-06.svg' },
    { id: 'avatar-geometry-07', nome: 'Robô Sonolento', arquivo: 'assets/avatars/avatar-geometry-07.svg' },
    { id: 'avatar-geometry-08', nome: 'Robô Surpreso', arquivo: 'assets/avatars/avatar-geometry-08.svg' },
    { id: 'avatar-geometry-09', nome: 'Robô Estrela', arquivo: 'assets/avatars/avatar-geometry-09.svg' },
    { id: 'avatar-geometry-10', nome: 'Robô Coração', arquivo: 'assets/avatars/avatar-geometry-10.svg' },
    { id: 'avatar-geometry-11', nome: 'Robô Descolado', arquivo: 'assets/avatars/avatar-geometry-11.svg' },
    { id: 'avatar-geometry-12', nome: 'Robô Amor', arquivo: 'assets/avatars/avatar-geometry-12.svg' },
    { id: 'avatar-geometry-13', nome: 'Robô Curioso', arquivo: 'assets/avatars/avatar-geometry-13.svg' },
    { id: 'avatar-geometry-14', nome: 'Robô Sonhador', arquivo: 'assets/avatars/avatar-geometry-14.svg' },
    { id: 'avatar-geometry-15', nome: 'Robô Sol', arquivo: 'assets/avatars/avatar-geometry-15.svg' },
    { id: 'avatar-geometry-16', nome: 'Robô Bravo', arquivo: 'assets/avatars/avatar-geometry-16.svg' },
    { id: 'avatar-geometry-17', nome: 'Robô Nervoso', arquivo: 'assets/avatars/avatar-geometry-17.svg' },
    { id: 'avatar-geometry-18', nome: 'Robô Fone', arquivo: 'assets/avatars/avatar-geometry-18.svg' },
    { id: 'avatar-geometry-19', nome: 'Robô Óculos', arquivo: 'assets/avatars/avatar-geometry-19.svg' },
    { id: 'avatar-geometry-20', nome: 'Robô Monóculo', arquivo: 'assets/avatars/avatar-geometry-20.svg' },
    { id: 'avatar-geometry-21', nome: 'Robô Pixel', arquivo: 'assets/avatars/avatar-geometry-21.svg' },
    { id: 'avatar-geometry-22', nome: 'Robô Animador', arquivo: 'assets/avatars/avatar-geometry-22.svg' },
    { id: 'avatar-geometry-23', nome: 'Robô Neutro', arquivo: 'assets/avatars/avatar-geometry-23.svg' },
    { id: 'avatar-geometry-24', nome: 'Robô Convencido', arquivo: 'assets/avatars/avatar-geometry-24.svg' },
    { id: 'avatar-geometry-25', nome: 'Robô Rindo', arquivo: 'assets/avatars/avatar-geometry-25.svg' }
  ];
  const avatarGrid = document.getElementById('avatarGrid');
  const avatarHeading = document.querySelector('#viewAccount .profile-avatar');
  const avatarLocalUrl = (arquivo) => `./${arquivo}`;
  function isLocalAvatar(id) {
    return id.startsWith('avatar-geometry-');
  }
  function getAvatarSrc(id) {
    if (isLocalAvatar(id)) {
      const geo = avatarGeometricos.find(g => g.id === id);
      return geo ? avatarLocalUrl(geo.arquivo) : '';
    }
    return '';
  }
  function applyProfileAvatar(id) {
    const src = getAvatarSrc(id);
    const img = `<img src="${src}" alt="Foto de perfil">`;
    if (avatarHeading) avatarHeading.innerHTML = img;
    if (localStorage.getItem('lc_profile_avatar') !== id) localStorage.setItem('lc_profile_avatar', id);
  }
  if (avatarGrid && avatarHeading) {
    const todosAvatares = [
      ...avatarGeometricos.map(g => ({ id: g.id, nome: g.nome, tipo: 'local' }))
    ];
    avatarGrid.innerHTML = todosAvatares.map((a, i) => `
      <button type="button" class="avatar-option${i === 0 ? ' is-active' : ''}" data-seed="${a.id}" aria-label="${a.nome}">
        <img src="${getAvatarSrc(a.id)}" alt="${a.nome}">
      </button>
    `).join('');
    avatarGrid.querySelectorAll('.avatar-option').forEach(opt => {
      opt.addEventListener('click', () => {
        avatarGrid.querySelectorAll('.avatar-option').forEach(o => o.classList.remove('is-active'));
        opt.classList.add('is-active');
        applyProfileAvatar(opt.dataset.seed);
      });
    });
    avatarHeading.addEventListener('click', () => {
      if (typeof openModal === 'function') openModal('panelAvatar');
    });
    const saved = localStorage.getItem('lc_profile_avatar');
    if (saved) {
      const opt = avatarGrid.querySelector(`[data-seed="${saved}"]`);
      if (opt) {
        avatarGrid.querySelectorAll('.avatar-option').forEach(o => o.classList.remove('is-active'));
        opt.classList.add('is-active');
      }
      applyProfileAvatar(saved);
    } else if (todosAvatares.length > 0) {
      // Seleciona o primeiro avatar por padrão se não houver salvo
      const primeiro = todosAvatares[0];
      const opt = avatarGrid.querySelector(`[data-seed="${primeiro.id}"]`);
      if (opt) opt.classList.add('is-active');
      applyProfileAvatar(primeiro.id);
    }
  }
  document.getElementById('btnRecEnableReminders')?.addEventListener('click', () => {
    document.getElementById('featureReminders')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.getElementById('btnRunDiagnostic')?.addEventListener('click', renderDiagnosticResults);

  // Console técnico global: o Perfil reutiliza exatamente o mesmo
  // painel e o mesmo histórico usado durante a autenticação.
  document.getElementById('btnOpenTechnicalDiagnostic')?.addEventListener('click', event => {
    event.preventDefault();

    if (typeof window.toggleLoginDiagnostic === 'function') {
      window.toggleLoginDiagnostic(event);
    }
  });

  inputProjectionMonths = document.getElementById('featureProjectionMonths');

  let projectionSaveTimer = null;

  async function saveProjectionMonthsAutomatically() {
    if (!inputProjectionMonths) return;

    const value = Math.min(24, Math.max(1, Number(inputProjectionMonths.value) || 6));

    inputProjectionMonths.value = value;
    featureSettings = normalizeFeatureSettings({
      ...featureSettings,
      projectionMonths: value
    });

    persistFeatureSettings();

    try {
      await persistProfileSettings();
      const status = document.getElementById('profileSettingsStatus') || document.getElementById('labsStatus');
      if (status) status.textContent = 'Meses de projeção salvos automaticamente.';
    } catch (err) {
      const status = document.getElementById('profileSettingsStatus') || document.getElementById('labsStatus');
      if (status) status.textContent = 'Projeção salva localmente; sincronização remota falhou.';
      logSyncError('meses de projeção', err);
    }
  }

  if (inputProjectionMonths) {
    inputProjectionMonths.addEventListener('change', saveProjectionMonthsAutomatically);

    inputProjectionMonths.addEventListener('blur', () => {
      clearTimeout(projectionSaveTimer);
      projectionSaveTimer = setTimeout(() => {
        saveProjectionMonthsAutomatically();
      }, 150);
    });
  }

  const inputFinancialCycleDay = document.getElementById('inputFinancialCycleDay');
  if (inputFinancialCycleDay) {
    inputFinancialCycleDay.value = getFinancialCycleStartDay();
    inputFinancialCycleDay.addEventListener('change', () => {
      setFinancialCycleStartDay(inputFinancialCycleDay.value);
      inputFinancialCycleDay.value = getFinancialCycleStartDay();
      persistProfileSettings().catch(err => console.error(err));
      renderFeatureProfile();
      renderAdvancedDashboard();
      renderDashboardTab();
    });
  }
  document.getElementById('btnPinUnlock')?.addEventListener('click', async () => {
    try {
      await attemptPinUnlock({ showIncomplete: true });
    } catch (err) {
      const error = document.getElementById('pinUnlockError');
      if (error) error.textContent = 'Não foi possível validar o PIN.';
      console.error(err);
    }
  });
  let pinAutoUnlockTimer = 0;
  document.getElementById('pinUnlockInput')?.addEventListener('input', (event) => {
    const sanitized = String(event.target.value || '').replace(/\D/g, '').slice(0, 8);
    if (sanitized !== event.target.value) event.target.value = sanitized;
    clearTimeout(pinAutoUnlockTimer);
    pinAutoUnlockTimer = setTimeout(() => {
      attemptPinUnlock({ showIncomplete: false });
    }, 160);
  });
  (function bindPinUnlockKeys() {
    const input = document.getElementById('pinUnlockInput');
    if (!input) return;
    const isSubmitKey = (event) => event.key === 'Enter' || event.key === 'Go' || event.key === 'Send' || event.key === 'Done' || event.key === 'Search' || event.code === 'Enter' || event.keyCode === 13;
    let lastTriggerAt = 0;
    const trigger = (event) => {
      if (!isSubmitKey(event)) return;
      event.preventDefault();
      const now = Date.now();
      if (now - lastTriggerAt < 900) return;
      lastTriggerAt = now;
      document.getElementById('btnPinUnlock')?.click();
    };
    input.addEventListener('keydown', trigger);
    input.addEventListener('keyup', trigger);
  })();
  document.getElementById('btnPinLogout')?.addEventListener('click', () => { simpleLog?.info?.('auth.session', 'Logout solicitado (tela de PIN).'); auth.signOut(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (pinUnlocked && hasLocalPin()) markPinActivity(); persistPinActivity(); return; }
    if (currentUser && hasLocalPin() && featureSettings.lockOnOpen !== false) {
      const grace = pinGraceMs();
      if (grace > 0 && pinUnlocked && currentUser?.uid && Date.now() - (lastPinActivity?.[currentUser.uid] || 0) < grace) return;
      lockPinNow();
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && currentUser) refreshStaleInvestmentQuotes(); });
  document.getElementById('btnNewBudget')?.addEventListener('click', () => { if (typeof window.openBudgetForm === 'function') window.openBudgetForm(); });
  document.getElementById('btnAddBudget')?.addEventListener('click', () => { if (typeof window.addBudgetLimit === 'function') window.addBudgetLimit(); });
  document.getElementById('btnRunReconciliation')?.addEventListener('click', () => {
    const bankId = document.getElementById('reconcileBank')?.value;
    const reported = readMoneyInput('reconcileReported');
    const calculated = bankBalance(bankId);
    const difference = reported - calculated;

    if (!bankId) {
      const result = document.getElementById('reconciliationResult');
      if (result) result.textContent = 'Selecione um banco para conciliar.';
      return;
    }

    if (reported <= 0) {
      const result = document.getElementById('reconciliationResult');
      if (result) result.textContent = 'Informe o saldo do extrato bancário.';
      return;
    }

    const differenceAbs = Math.abs(difference);
    const isMatch = differenceAbs <= 0.005;

    // Update reconciliation status badge
    const badge = document.getElementById('reconciliationStatusBadge');
    if (badge) {
      badge.hidden = false;
      badge.textContent = isMatch ? 'Conciliado' : 'Diferença detectada';
      badge.className = 'reconciliation-badge ' + (isMatch ? 'ok' : 'warning');
    }

    // Show balances comparison
    const balancesDiv = document.getElementById('reconciliationBalances');
    if (balancesDiv) balancesDiv.hidden = false;

    const calculatedEl = document.getElementById('reconciliationCalculated');
    if (calculatedEl) calculatedEl.textContent = fmt(calculated);

    const reportedEl = document.getElementById('reconciliationReportedValue');
    if (reportedEl) reportedEl.textContent = fmt(reported);

    const diffEl = document.getElementById('differenceAmount');
    const diffLabel = document.getElementById('differenceLabel');

    if (diffEl) {
      diffEl.textContent = fmt(differenceAbs);
      diffEl.className = 'difference-amount ' + (difference > 0 ? 'positive' : (difference < 0 ? 'negative' : 'zero'));
    }

    if (diffLabel) {
      if (isMatch) {
        diffLabel.textContent = 'Saldo conferido — nenhuma diferença';
        diffLabel.style.color = 'var(--color-green)';
      } else if (difference > 0) {
        diffLabel.textContent = 'O extrato bancário informa mais que o calculado';
        diffLabel.style.color = 'var(--color-gold)';
      } else {
        diffLabel.textContent = 'O saldo calculado é maior que o informado';
        diffLabel.style.color = 'var(--color-red)';
      }
    }

    // Show/hide apply button
    const applyBtn = document.getElementById('btnApplyReconciliation');
    if (applyBtn) applyBtn.hidden = Math.abs(difference) <= 0.005;

    // Update result text
    const result = document.getElementById('reconciliationResult');
    if (result) {
      if (isMatch) {
        result.textContent = `Conciliação conferida: ${fmt(calculated)}. Nenhum ajuste necessário.`;
      } else {
        result.textContent = `Saldo calculado: ${fmt(calculated)} · informado: ${fmt(reported)} · diferença sugerida: ${fmt(difference)}.`;
      }
    }

    // Store for apply action
    pendingReconciliation = isMatch ? null : { bankId, reported, calculated, difference };

    // Add to history
    addReconciliationToHistory(bankId, calculated, reported, difference, isMatch);
  });

  document.getElementById('btnApplyReconciliation')?.addEventListener('click', async () => {
    if (!pendingReconciliation) return;
    const bank = banks.find(item => item.id === pendingReconciliation.bankId);
    if (!bank) return;
    const amount = Math.abs(pendingReconciliation.difference);
    const category = categories.find(item => item.name === 'Outros') || categories[0];
    entries.push({
      id: 'e' + Date.now() + Math.random().toString(36).slice(2, 7),
      date: todayISO(),
      desc: 'Ajuste de conciliação',
      bank: bank.id,
      category: category?.id || '',
      amount,
      type: pendingReconciliation.difference > 0 ? 'in' : 'out',
      isReconciliationAdjustment: true
    });
    try {
      await persistAll();
      window.logEvent('INFO', 'Lançamento', 'Ajuste de conciliação', 'Ajuste de saldo aplicado.', { 
        bankId: bank.id, 
        amount: amount, 
        type: pendingReconciliation.difference > 0 ? 'in' : 'out',
        reported: pendingReconciliation.reported,
        calculated: pendingReconciliation.calculated,
        difference: pendingReconciliation.difference
      });
      if (window.recordAuditEvent) {
        window.recordAuditEvent({
          entityType: 'entry',
          entityId: 'e' + Date.now(),
          action: 'Ajuste de conciliação',
          result: 'Sucesso',
          details: { bankId: bank.id, amount: amount, type: pendingReconciliation.difference > 0 ? 'in' : 'out', difference: pendingReconciliation.difference }
        });
      }
    } catch (err) {
      console.error(err);
    }
    pendingReconciliation = null;
    document.getElementById('btnApplyReconciliation').hidden = true;
    document.getElementById('reconciliationResult').textContent = 'Ajuste aplicado e incorporado ao Livro-Caixa.';
    render();
  });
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
    if (action === 'novoLog') openMenuLog();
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
    if (action === 'profile') openMenuProfile(button.dataset.profileSection || 'account', button);
    if (action === 'budget') openBudgetModal();
  }));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeNotifications(); closeUniversalSearch(); } });
  /* Telas internas do Menu: cada entrada abre sua própria página view*. */
  const profileBacks = new Map();
  profileViews.forEach(view => {
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'menu-profile-back';
    back.innerHTML = '<span aria-hidden="true">‹</span> Voltar ao Menu';
    back.addEventListener('click', () => closeMenuProfile(true));
    const heading = view.querySelector('.profile-heading');
    if (heading) heading.insertAdjacentElement('beforebegin', back);
    profileBacks.set(view, back);
  });
  function openMenuProfile(section = 'account', entry = null) {
    if (!menuMainContent) return;
    const selected = profileViewBySection[section] ? section : 'account';
    const target = profileViewBySection[selected];
    window.switchTab('menu');
    setMenuSubview(target, { kind: 'profile', persist: 'profile', section: selected, scroll: true });
    activeProfileEntry = entry;
    activeProfileEntry?.setAttribute('aria-expanded', 'true');
    if (typeof renderProfile === 'function') renderProfile();
    profileBacks.get(target)?.focus({ preventScroll: true });
  }
  function closeMenuProfile(restoreFocus = false) {
    if (!menuMainContent) return;
    const focused = activeProfileEntry;
    closeMenuSubview();
    if (restoreFocus) focused?.focus({ preventScroll: true });
  }
  window.openMenuProfile = openMenuProfile;
  window.closeMenuProfile = closeMenuProfile;
  // Restaura sub-aba do Perfil após reload (sessão).
  try {
    const savedProfile = (typeof getLastProfileSection === 'function') ? getLastProfileSection() : '';
    if (savedProfile && (document.body.dataset.tab || currentTab) === 'menu') {
      openMenuProfile(savedProfile);
    }
  } catch (e) {}
  // Restaura página interna de gestão (bancos/orçamentos/categorias) após reload.
  try {
    const savedMgmt = sessionStorage.getItem(LAST_MANAGEMENT_PAGE_KEY);
    if (savedMgmt && (document.body.dataset.tab || currentTab) === 'menu') {
      openManagementPage(savedMgmt);
    }
  } catch (e) {}
  function openMenuLog() {
    if (!menuLogView || !menuMainContent) return;
    window.switchTab('menu');
    setMenuSubview(menuLogView, { kind: 'profile', scroll: true });
    menuLogBack?.focus({ preventScroll: true });
  }
  menuLabsBack?.addEventListener('click', () => closeMenuSubview());
  menuLogBack?.addEventListener('click', () => closeMenuSubview());
  const menuSearchInput = document.getElementById('menuSearchInput');
  const filterMenuPage = () => {
    if (!menuSearchInput) return;
    const query = String(menuSearchInput.value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const sections = document.querySelectorAll('#viewMenu .menu-section');
    let visibleCount = 0;
    sections.forEach(section => {
      const items = section.querySelectorAll('[data-menu-item]');
      let sectionCount = 0;
      items.forEach(item => {
        const searchable = (item.textContent + ' ' + (item.dataset.menuKeywords || '')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const visible = !query || searchable.includes(query);
        item.hidden = !visible;
        if (visible) sectionCount += 1;
      });
      section.hidden = sectionCount === 0;
      visibleCount += sectionCount;
    });
    const empty = document.getElementById('menuSearchEmpty');
    if (empty) empty.hidden = visibleCount > 0;
  };
  menuSearchInput?.addEventListener('input', filterMenuPage);
  menuSearchInput?.addEventListener('search', filterMenuPage);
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

  window.deleteEntry = async function(id) {
    if (!confirm('Deseja realmente excluir este lançamento?')) return false;
      const entry = entries.find(e => e.id === id);
      const previousEntries = entries.map(item => ({ ...item }));
      entries = entries.filter(e => e.id !== id);
      try {
        await saveEntries();
        window.logEvent('INFO', 'Lançamento', 'Excluir lançamento', 'Lançamento excluído.', { 
          id: id, 
          desc: entry?.desc, 
          amount: entry?.amount, 
          type: entry?.type, 
          bank: entry?.bank, 
          category: entry?.category,
          date: entry?.date
        });
        if (window.recordAuditEvent) {
          window.recordAuditEvent({
            entityType: 'entry',
            entityId: id,
            action: 'Excluir lançamento',
            result: 'Sucesso',
            details: { desc: entry?.desc, amount: entry?.amount, type: entry?.type, bank: entry?.bank, category: entry?.category }
          });
        }
        appendEntryHistory({ ...entry, _action: 'delete', _by: 'user' }, { action: 'delete', by: 'user' });
        populateFilterControls();
        render();
        return true;
      } catch (err) {
        entries = previousEntries;
        console.error(err);
        showToast('Não foi possível excluir o lançamento.', 'error');
        render();
        return false;
      }
  };

  window.deleteBank = function(id) {
    if (confirm('Deseja excluir este banco? Os lançamentos permanecerão gravados.')) {
      const bank = banks.find(b => b.id === id);
      const previousBanks = banks.map(item => ({ ...item }));
      banks = banks.filter(b => b.id !== id);
      try {
        saveBanks();
        window.logEvent('INFO', 'Bancos', 'Excluir banco', 'Banco excluído.', { 
          id: id, 
          nome: bank?.name, 
          tipo: bank?.type,
          saldoInicial: bank?.initialBalance,
          cor: bank?.color
        });
        if (window.recordAuditEvent) {
          window.recordAuditEvent({
            entityType: 'bank',
            entityId: id,
            action: 'Excluir banco',
            result: 'Sucesso',
            details: { nome: bank?.name, tipo: bank?.type, saldoInicial: bank?.initialBalance }
          });
        }
        populateFilterControls();
        render();
      } catch (err) {
        banks = previousBanks;
        console.error(err);
        showToast('Não foi possível excluir o banco.', 'error');
        render();
      }
    }
  };

  window.deleteCategory = async function(id) {
    if (categories.length <= 1) {
      alert('Você precisa ter pelo menos uma categoria cadastrada.');
      return;
    }
    const category = categories.find(c => c.id === id);
    if (confirm('Deseja excluir esta categoria? Os lançamentos vinculados a ela serão movidos para outra categoria.')) {
      const replacementId = categories.find(c => c.id !== id)?.id || '';
      const previousCategories = categories.map(item => ({ ...item }));
      const previousEntries = entries.map(item => ({ ...item }));
      categories = categories.filter(c => c.id !== id);
      entries = entries.map(entry => entry.category === id ? { ...entry, category: replacementId, subcategory: '' } : entry);
      try {
        await Promise.all([saveCategories(), saveEntries()]);
        window.logEvent('INFO', 'Categorias', 'Excluir categoria', 'Categoria excluída.', { 
          id: id, 
          nome: category?.name,
          tipo: category?.type,
          cor: category?.color,
          lancamentosReatribuidos: entries.filter(e => e.category === id).length
        });
        populateFilterControls();
        render();
      } catch (err) {
        categories = previousCategories;
        entries = previousEntries;
        console.error(err);
        showToast('Não foi possível excluir a categoria.', 'error');
        render();
      }
    }
  };

  window.deleteInvest = function(id) {
    if (confirm('Deseja excluir este registro de investimento?')) {
      const invest = investments.find(i => i.id === id);
      const relatedYields = yieldsLog.filter(y => y.targetType === 'invest' && y.targetId === id).length;
      investments = investments.filter(i => i.id !== id);
      yieldsLog = yieldsLog.filter(y => !(y.targetType === 'invest' && y.targetId === id));
      saveInvestments().then(() => {
        console.log('Investimento excluído.');
        window.logEvent('INFO', 'Investimentos', 'Excluir investimento', 'Investimento excluído.', { 
          id: id, 
          nome: invest?.name,
          tipo: invest?.type,
          instituicao: invest?.institution,
          quantidade: invest?.quantity,
          precoMedio: invest?.avgPrice,
          rendimentosRemovidos: relatedYields
        });
      }).catch(err => console.error(err));
      render();
    }
  };
window.deletePocket = function(id) {
    if (confirm('Deseja excluir esta caixinha e todo o histórico de movimentações dela?')) {
      const yieldIdsToDelete = yieldsLog
        .filter(y => y.targetType === 'pocket' && y.targetId === id)
        .map(y => y.id);

      pockets = pockets.filter(p => p.id !== id);
      const affectedGoals = goals.filter(goal => goal.caixinhaId === id);
      goals = goals.map(goal =>
        goal.caixinhaId === id
          ? { ...goal, caixinhaId: null, caixinhaDetached: true, updatedAt: new Date().toISOString() }
          : goal
      );

      yieldsLog = yieldsLog.filter(y => !(y.targetType === 'pocket' && y.targetId === id));

      if (yieldIdsToDelete.length > 0) {
        const batch = db.batch();
        const userDocRef = db.collection('livrocaixa').doc(currentUser.uid);
        yieldIdsToDelete.forEach(yid => {
          batch.delete(userDocRef.collection('yieldsLog').doc(yid));
        });
        batch.commit().catch(err => console.error(err));
      }

      if (affectedGoals.length) {
        alert(`${affectedGoals.length} Meta(s) mantida(s). O vínculo com a Caixinha excluída foi removido; nenhum dinheiro foi transferido.`);
      }
      persistAll().then(() => {
        console.log('Caixinha excluída.');
        window.logEvent('INFO', 'Caixinhas', 'Excluir caixinha', 'Caixinha excluída.', { 
          id: id, 
          nome: pockets.find(p => p.id === id)?.name,
          objetivo: pockets.find(p => p.id === id)?.goal,
          saldo: pockets.find(p => p.id === id)?.balance,
          rendimentosRemovidos: yieldIdsToDelete.length,
          metasAfetadas: affectedGoals.length
        });
      }).catch(err => console.error(err));
      render();
    }
  };

  window.editPocket = function(id) {
    const pocket = pockets.find(p => p.id === id);
    if (!pocket) return;
    editingPocketId = pocket.id;
    document.getElementById('pNome').value = pocket.name;
    document.getElementById('pObjetivo').value = pocket.goal || '';
    setMoneyInput('pMetaValor', Number(pocket.goalAmount) || 0);
    renderBankSelects();
    document.getElementById('pBancoOrigem').value = pocket.sourceBankId || '';
    setMoneyInput('pInicial', Number(pocket.initial ?? pocket.value ?? 0));
    setMoneyInput('pAtual', pocketCurrentBalance(pocket));
    document.getElementById('panelPocketTitle').innerHTML = 'Editar Caixinha <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>';
    document.getElementById('pSalvar').textContent = 'Atualizar Caixinha';
    openModal('panelPocket');
  };
  yieldTarget = null;
  editingYieldId = null;
  investmentMovementEditingId = null;
  pocketMovementTarget = null;
  pocketMovementEditingId = null;


  window.openInvestmentMovementModal = function(kind, id) {
    const item = investments.find(x => x.id === id);
    if (!item) return;
    investmentMovementTarget = { kind: ['aporte','resgate','rendimento'].includes(kind) ? kind : 'aporte', id };
    investmentMovementEditingId = null;
    setInvestmentMovementDefaults();
    updateInvestmentMovementUI();
    openModal('panelInvestMovement');
    const focusFieldId = isCryptoType(item.type) ? 'imQuantidade' : 'imValor';
    setTimeout(() => document.getElementById(focusFieldId)?.focus(), 80);
  };

  document.getElementById('imAporte').onclick = () => { if (investmentMovementTarget) { investmentMovementTarget.kind = 'aporte'; updateInvestmentMovementUI(); } };
  document.getElementById('imResgate').onclick = () => { if (investmentMovementTarget) { investmentMovementTarget.kind = 'resgate'; updateInvestmentMovementUI(); } };
  document.getElementById('imRendimento').onclick = () => { if (investmentMovementTarget) { investmentMovementTarget.kind = 'rendimento'; updateInvestmentMovementUI(); } };

  window.openPocketMovementModal = function(kind, id) {
    const item = pockets.find(x => x.id === id);
    if (!item) return;
    pocketMovementTarget = { kind: ['aporte','resgate','rendimento'].includes(kind) ? kind : 'aporte', id };
    pocketMovementEditingId = null;
    document.getElementById('pmData').value = todayISO();
    setMoneyInput('pmValor', 0);
    document.getElementById('pmDesc').value = '';
    updatePocketMovementUI();
    openModal('panelPocketMovement');
  };

  document.getElementById('pmAporte').onclick = () => setPocketMovementMode('aporte');
  document.getElementById('pmResgate').onclick = () => setPocketMovementMode('resgate');
  document.getElementById('pmRendimento').onclick = () => setPocketMovementMode('rendimento');

    document.getElementById('imQuantidade').addEventListener('input', updateInvestmentMovementValue);
  document.getElementById('imCotacao').addEventListener('input', updateInvestmentMovementValue);
  document.getElementById('imFetchPrice').onclick = fetchInvestmentMovementPrice;

  window.editYield = function(yieldId) {
    const y = yieldsLog.find(x => x.id === yieldId);
    if (!y) return;
    if (y.targetType === 'invest') return loadInvestmentMovementForEdit(y);
    if (y.targetType === 'pocket') return loadPocketMovementForEdit(y);
  };

  window.deleteYield = function(yieldId) {
    const y = yieldsLog.find(x => x.id === yieldId);
    if (!y) return;
    if (!confirm('Deseja excluir este registro de movimentação? O saldo será ajustado automaticamente.')) return;
    const list = y.targetType === 'invest' ? investments : pockets;
    const item = list.find(x => x.id === y.targetId);
    if (item) {
      const isCrypto = y.targetType === 'invest' && isCryptoType(item.type) && y.units != null;
      if (isCrypto) {
        const latestPrice = item.priceHistory && item.priceHistory.length ? Number(item.priceHistory[item.priceHistory.length - 1].price) : Number(y.price || 0);
        syncDerivedCryptoValue(item, latestPrice);
        item.price = latestPrice || item.price || null;
      } else if (y.targetType === 'invest') {
        item.value = Math.max(0, (item.value || 0) - movementDelta(y));
      }
    }
    yieldsLog = yieldsLog.filter(x => x.id !== yieldId);
    if (item && y.targetType === 'invest' && item.type === 'Renda Fixa') syncDerivedInvestmentValue(item);
    persistAll();
    render();
  };

  window.openNewEntryModal = function() {
    editingEntryId = null;
    currentType = 'in';
    document.getElementById('fData').value = new Date().toISOString().slice(0, 10);
    document.getElementById('fDesc').value = '';
    document.getElementById('fBanco').value = banks[0]?.id || '';
    document.getElementById('fCategoria').value = '';
    setMoneyInput('fValor', 0);
    const tglIn = document.getElementById('tglIn');
    const tglOut = document.getElementById('tglOut');
    if (tglIn) { tglIn.classList.add('active-in'); tglIn.classList.remove('active-out'); }
    if (tglOut) { tglOut.classList.remove('active-out'); tglOut.classList.remove('active-in'); }
    document.getElementById('panelNovoTitle').innerHTML = 'Novo lançamento <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>';
    document.getElementById('fSalvar').textContent = 'Adicionar';
    if (typeof updateCategoryTriggerLabel === 'function') updateCategoryTriggerLabel();
    openModal('panelNovo');
  };

  // Detalhes do lançamento: consulta, histórico e ações no mesmo bottom sheet.
  window.openEntryDetails = function(id) {
    const entry = entries.find(item => item && item.id === id);
    if (!entry) return;
    const content = document.getElementById('entryDetailsContent');
    if (!content) return;

    const category = categories.find(item => item.id === entry.category);
    const bank = banks.find(item => item.id === entry.bank);
    const subcategory = category && Array.isArray(category.subcategories)
      ? category.subcategories.find(item => item.id === entry.subcategory)
      : null;
    const isIncome = entry.type === 'in';
    const dateLabel = typeof entry.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
      ? new Date(entry.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
      : 'Data não informada';
    const history = Array.isArray(entry.history) ? [...entry.history].reverse() : [];
    const esc = value => escapeHTML(String(value ?? '—'));
    const valueLabel = value => typeof value === 'number' ? fmt(value) : esc(value);
    const historyHTML = history.length ? history.map(item => {
      const at = item.at ? new Date(item.at) : null;
      const atLabel = at && !Number.isNaN(at.getTime())
        ? at.toLocaleString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : 'Data não registrada';
      const action = item.action === 'create' ? 'Lançamento criado' : item.action === 'delete' ? 'Lançamento excluído' : 'Lançamento editado';
      const actor = item.by === 'auto' ? 'Automação' : item.by === 'user' ? 'Você' : 'Sistema';
      const changes = Array.isArray(item.changes) ? item.changes : [];
      return `<li class="entry-history-event">
        <div class="entry-history-event-head"><strong>${action}</strong><time>${esc(atLabel)}</time></div>
        <span class="entry-history-actor">${actor}</span>
        ${changes.length ? '<ul class="entry-history-changes">' + changes.map(change =>
          '<li><b>' + esc(change.field) + '</b><span>' + valueLabel(change.from) + ' <i class="fi fi-rr-arrow-right" aria-hidden="true"></i> ' + valueLabel(change.to) + '</span></li>'
        ).join('') + '</ul>' : ''}
      </li>`;
    }).join('') : '<li class="entry-history-empty">Nenhuma alteração registrada para este lançamento.</li>';

    content.innerHTML = `
      <div class="entry-details-summary">
        <span class="entry-details-type">${isIncome ? 'Entrada' : 'Saída'}</span>
        <strong class="entry-details-amount ${isIncome ? 'is-income' : 'is-expense'}">${isIncome ? '+' : '−'} ${fmt(Math.abs(Number(entry.amount) || 0))}</strong>
        <h4>${esc(entry.desc || 'Lançamento sem descrição')}</h4>
        <p>${esc(dateLabel)}</p>
      </div>
      <section class="entry-details-section" aria-labelledby="entryDetailsInfoTitle">
        <h4 id="entryDetailsInfoTitle">Informações</h4>
        <dl class="entry-details-fields">
          <div><dt>Tipo</dt><dd>${isIncome ? 'Entrada' : 'Saída'}</dd></div>
          <div><dt>Conta</dt><dd>${esc(bank?.name || 'Conta não identificada')}</dd></div>
          <div><dt>Categoria</dt><dd>${esc(category?.name || 'Sem categoria')}${subcategory ? ' · ' + esc(subcategory.name) : ''}</dd></div>
          <div><dt>Data</dt><dd>${esc(dateLabel)}</dd></div>
          <div><dt>Descrição</dt><dd>${esc(entry.desc || '—')}</dd></div>
        </dl>
      </section>
      <section class="entry-details-section entry-details-history" aria-labelledby="entryDetailsHistoryTitle">
        <div class="entry-details-history-heading"><h4 id="entryDetailsHistoryTitle">Histórico de alterações</h4><span>${history.length}</span></div>
        <ol class="entry-history-timeline">${historyHTML}</ol>
      </section>
      <div class="entry-details-actions">
        <button type="button" class="entry-details-edit" onclick="closeAllPanels(); editEntry('${esc(entry.id)}')"><i class="fi fi-rr-pencil" aria-hidden="true"></i> Editar</button>
        <button type="button" class="entry-details-delete" onclick="deleteEntryFromDetails('${esc(entry.id)}')"><i class="fi fi-rr-trash" aria-hidden="true"></i> Excluir</button>
      </div>`;
    openModal('panelEntryDetails');
    document.getElementById('panelEntryDetails')?.querySelector('.modal-close')?.focus();
  };

  window.deleteEntryFromDetails = async function(id) {
    const deleted = await window.deleteEntry(id);
    if (deleted) closeAllPanels();
  };

  // ===== Feature 14 — Log de alterações: painel de histórico do lançamento =====
  window.openEntryHistory = function(id) {
    const entry = entries.find(e => e.id === id);
    if (!entry) return;
    const sub = document.getElementById('entryHistorySub');
    const list = document.getElementById('entryHistoryList');
    const dateFmt = iso => (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso)) ? iso.split('-').reverse().join('/') : '—';
    const actionLabel = { create: 'Criação', update: 'Alteração' };
    const byLabel = { user: 'Você', auto: 'Automação' };
    const escVal = v => typeof v === 'number' ? fmt(v) : escapeHTML(String(v ?? '—'));
    sub.textContent = `${entry.desc || 'Lançamento'} · ${dateFmt(entry.date)} · ${fmt(entry.amount)}`;
    const history = Array.isArray(entry.history) ? entry.history : [];
    if (!history.length) {
      list.innerHTML = `<div class="empty">Sem registros de alteração para este lançamento. Lançamentos criados a partir desta versão passam a registrar criação, edição e automação aqui.</div>`;
    } else {
      list.innerHTML = [...history].reverse().map(item => {
        const at = item.at ? new Date(item.at) : null;
        const atStr = at && !isNaN(at) ? at.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
        const changesHtml = (Array.isArray(item.changes) && item.changes.length)
          ? `<ul class="history-changes">${item.changes.map(ch => `<li><b>${escapeHTML(String(ch.field ?? ''))}</b>: ${escVal(ch.from)} → ${escVal(ch.to)}</li>`).join('')}</ul>`
          : '';
        return `<div class="history-item">
          <div class="history-item-head">
            <span class="history-action">${actionLabel[item.action] || 'Alteração'}</span>
            <span class="history-by">${byLabel[item.by] || 'Sistema'}</span>
            <time>${atStr}</time>
          </div>
          ${changesHtml}
        </div>`;
      }).join('');
    }
    openModal('panelEntryHistory');
  };

  window.editEntry = function(id) {
    const entry = entries.find(e => e.id === id);
    if (!entry) return;
    editingEntryId = entry.id;
    document.getElementById('fData').value = entry.date;
    document.getElementById('fDesc').value = entry.desc;
    document.getElementById('fBanco').value = entry.bank;
    const catSelEntry = document.getElementById('fCategoria');
    const desiredCatValue = entry.subcategory && entry.category ? `${entry.category}::${entry.subcategory}` : entry.category;
    catSelEntry.value = Array.from(catSelEntry.options).some(o => o.value === desiredCatValue) ? desiredCatValue : entry.category;
    setMoneyInput('fValor', entry.amount);

    if (entry.type === 'in') document.getElementById('tglIn').click();
    else document.getElementById('tglOut').click();

    document.getElementById('panelNovoTitle').innerHTML = 'Editar lançamento <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>';
    document.getElementById('fSalvar').textContent = 'Atualizar';
    openModal('panelNovo');
  };

  window.editBank = function(id) {
    const bank = banks.find(b => b.id === id);
    if (!bank) return;
    editingBankId = bank.id;
    document.getElementById('bNome').value = bank.name;
    setMoneyInput('bSaldo', bank.initial || 0);
    const title = document.getElementById('panelBancoFormTitle');
    if (title) title.innerHTML = 'Editar banco <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>';
    
    document.getElementById('bSalvar').textContent = 'Atualizar';
    openModal('panelBancoForm');
  };

  window.editInvest = function(id) {
    pendingPricePoint = null;
    const inv = investments.find(i => i.id === id);
    if (!inv) return;
    editingInvestId = inv.id;
    document.getElementById('iNome').value = inv.name;
    document.getElementById('iApelido').value = inv.alias || '';
    document.getElementById('iCoinGeckoId').value = inv.coinGeckoId || '';
    document.getElementById('iTipo').value = inv.type || 'Stablecoin';
    document.getElementById('iUnidades').value = isCryptoType(inv.type) ? cryptoInitialUnits(inv) : (inv.units || '');
    document.getElementById('iUnidadesAtual').value = isCryptoType(inv.type) ? cryptoCurrentUnits(inv) : '';
    const latestQuote = inv.price != null ? inv.price : (inv.priceHistory && inv.priceHistory.length ? inv.priceHistory[inv.priceHistory.length - 1].price : '');
    setMoneyInput('iCotacao', latestQuote || 0);
    setMoneyInput('iValor', isCryptoType(inv.type) ? cryptoValueFromUnits(inv.type, cryptoCurrentUnits(inv), latestQuote || 0) : (inv.value || 0));
    setMoneyInput('iValorSimples', inv.type === 'Renda Fixa' ? fixedIncomeInitialValue(inv) : (inv.value || 0));
    setMoneyInput('iValorAtualSimples', inv.type === 'Renda Fixa' ? fixedIncomeCurrentValue(inv) : (inv.value || 0));
    document.getElementById('iInstituicao').value = inv.institution || '';
    document.getElementById('iTaxa').value = inv.rate || '';
    document.getElementById('iVencimento').value = inv.dueDate || '';
    updateInvestFormLayout();
    document.getElementById('panelInvestTitle').innerHTML = 'Editar Ativo / Cripto <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>';
    document.getElementById('iSalvar').textContent = 'Atualizar Ativo';
    openModal('panelInvest');
    setTimeout(() => document.getElementById('iNome')?.focus(), 80);
  };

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
  }

  window.applyCustomPeriod = function() {
    const start = document.getElementById('customPeriodStart')?.value;
    const end = document.getElementById('customPeriodEnd')?.value;
    
    if (!start || !end) {
      alert('Selecione data de início e fim');
      return;
    }
    
    if (new Date(start) > new Date(end)) {
      alert('Data de início deve ser anterior à data de fim');
      return;
    }
    
    dashFilters.period = 'custom';
    dashFilters.customStart = start;
    dashFilters.customEnd = end;
    dashSaveFilters();
    closeAllPanels();
    renderDashboardViews();
  }

  document.getElementById('modalOverlay').onclick = (e) => {
    if (e.target === document.getElementById('modalOverlay')) {
      closeAllPanels();
    }
  };

  document.getElementById('btnBillPrev').onclick = () => { billViewDate.setDate(1); billViewDate.setMonth(billViewDate.getMonth()-1); renderBills(); };
  document.getElementById('btnBillNext').onclick = () => { billViewDate.setDate(1); billViewDate.setMonth(billViewDate.getMonth()+1); renderBills(); };
  document.getElementById('btnBillsToday').onclick = () => { billViewDate = new Date(); renderBills(); };
  editingBillId = null;
  billViewDate = new Date();

  window.markBillPaid = markBillPaid;
  window.unmarkBillPaid = unmarkBillPaid;
  editingReceivableId = null;
  RECV_STATUS_LABEL = { pendente: 'Pendente', recebido: 'Recebido', cancelado: 'Cancelado' };

  window.editReceivable = id => openReceivableModal(id);
  window.markReceivableReceived = id => setReceivableStatus(id, 'recebido');
  window.cancelReceivable = id => {
    if (!confirm('Cancelar este valor a receber? O registro permanece no histórico com status Cancelado.')) return;
    setReceivableStatus(id, 'cancelado');
  };
  window.reopenReceivable = id => setReceivableStatus(id, 'pendente');
  document.getElementById('recvSalvar')?.addEventListener('click', () => saveReceivableRecord());
  document.getElementById('receivableSearch')?.addEventListener('input', () => renderReceivables());
  document.getElementById('viewReceivables')?.addEventListener('click', event => {
    const filter = event.target?.closest?.('[data-recv-filter]');
    if (filter) window.setReceivableFilter?.(filter.dataset.recvFilter);
  });
  document.getElementById('receivablesList')?.addEventListener('click', event => {
    const btn = event.target?.closest?.('[data-recv-action]');
    if (!btn) return;
    const id = btn.getAttribute('data-recv-id');
    const action = btn.getAttribute('data-recv-action');
    if (action === 'received') window.markReceivableReceived(id);
    else if (action === 'cancel') window.cancelReceivable(id);
    else if (action === 'reopen') window.reopenReceivable(id);
    else if (action === 'edit') window.editReceivable(id);
  });
  document.getElementById('btnNewReceivable')?.addEventListener('click', () => openReceivableModal());
  document.getElementById('billParcelado').addEventListener('change', updateBillInstallmentFieldsVisibility);
  window.editBill = id => openBillModal(id);
  window.deleteBill = async id => { if(!await showConfirm('Excluir esta conta/fatura? Os lançamentos já gerados no Livro-Caixa serão mantidos.')) return; const bill = recurringBills.find(b => b.id === id); recurringBills=recurringBills.filter(b=>b.id!==id); await persistAll(); window.logEvent('INFO', 'Contas', 'Excluir conta/fatura', 'Conta/fatura excluída.', { id: id, nome: bill?.name, valor: bill?.amount, tipo: bill?.type, recorrencia: bill?.recurrence, banco: bill?.bank }); renderBills(); };
  pendingBillLaunch = null;

  /* launchBill é função global declarada em 25-bills-receivables.js (assinatura
     billId, monthKey, selectedBankId, btn). NÃO criar wrapper aqui: um wrapper
     que chamasse `launchBill(...)` se resolvia para ele mesmo (window.launchBill)
     e estourava RangeError — botão "Lançar" morto. */
  window.launchBill = launchBill;
  document.getElementById('billLaunchConfirm').onclick = async () => {
    if (!pendingBillLaunch) return;
    const { billId, monthKey } = pendingBillLaunch;
    const bankId = document.getElementById('billLaunchBank').value;
    pendingBillLaunch = null;
    if (billId) await launchBill(billId, monthKey, bankId);
  };
  window.openBillShare = openBillShare;

  /* billTitularFilter: NÃO adicionar outro listener 'change' aqui —
     populateBillTitularFilter (js/25-bills-receivables.js) já atribui select.onchange
     com persistência em localStorage + renderBills; dois handlers = render duplo. */
  document.getElementById('billsStatusFilter')?.addEventListener('change', renderBills);
  document.getElementById('btnExportBillsPdf').addEventListener('click', exportBillsPdf);
  document.getElementById('btnExportBillsXlsx').addEventListener('click', exportBillsXlsx);
  document.getElementById('btnCopyBillShare').addEventListener('click', async () => { const text=document.getElementById('billShareMessage').value; try { await navigator.clipboard.writeText(text); } catch (err) { const field=document.getElementById('billShareMessage'); field.focus(); field.select(); document.execCommand('copy'); } document.getElementById('billShareStatus').textContent='Mensagem copiada. Nenhum envio foi realizado.'; });
  document.getElementById('btnNativeBillShare').addEventListener('click', async () => { const text=document.getElementById('billShareMessage').value; try { if (navigator.share) await navigator.share({title:'Lembrete de pagamento',text}); else { await navigator.clipboard.writeText(text); document.getElementById('billShareStatus').textContent='Compartilhamento nativo indisponível; mensagem copiada.'; } } catch (err) { if (err?.name !== 'AbortError') document.getElementById('billShareStatus').textContent='Compartilhamento cancelado ou indisponível.'; } });
receiptReaderState = null;


const RECEIPT_MAX_SIZE = 15 * 1024 * 1024;
const RECEIPT_ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf'
]);

document.getElementById('receiptFile').addEventListener('change', (ev) => {
  const file = ev.target.files?.[0];
  if (!file) return;

  if (!RECEIPT_ALLOWED_TYPES.has(file.type)) {
    clearReceiptReaderState();
    setReceiptFileStatus(
      'Formato não suportado. Use JPG, PNG, WEBP ou PDF.',
      true
    );
    alert('Formato de comprovante não suportado. Use JPG, PNG, WEBP ou PDF.');
    return;
  }

  if (file.size <= 0) {
    clearReceiptReaderState();
    setReceiptFileStatus('O arquivo está vazio.', true);
    alert('O arquivo selecionado está vazio.');
    return;
  }

  if (file.size > RECEIPT_MAX_SIZE) {
    clearReceiptReaderState();
    setReceiptFileStatus(
      'Arquivo muito grande. O limite para comprovantes é de 15 MB.',
      true
    );
    alert('O comprovante é muito grande. O limite é de 15 MB.');
    return;
  }

  receiptReaderState = {
    file,
    name: file.name,
    type: file.type,
    size: file.size
  };

  const sizeMB = (file.size / (1024 * 1024)).toFixed(2);

  setReceiptFileStatus(
    `Comprovante selecionado: ${file.name} · ${sizeMB} MB. Pronto para análise.`
  );

  });
receiptAIResponseText = '';
  purchaseCalcMode = 'installment';

  document.getElementById('purchaseInstallmentValue').addEventListener('input', () => { purchaseCalcMode = 'installment'; recalcTotalFromInstallment(); });
  document.getElementById('purchaseValue').addEventListener('input', () => { if (document.getElementById('purchaseType')?.value === 'parcelado') { purchaseCalcMode = 'total'; recalcInstallmentFromTotal(); } });
  document.getElementById('purchaseInstallments').addEventListener('input', recalcFromCount);
  window.recordInvoicePayment = async function(cardId, closingPeriodKey, titular, totalAmount, paymentAmount, btn=null) {
    if(btn){ btn.disabled=true; btn.textContent='Lançando...'; }
    try {
      if (!currentUser) { showToast('Sessão expirada. Entre novamente para lançar.', 'error'); return; }
      const card = cards.find(c => c.id === cardId);
      if (!card) { showToast('Cartão não encontrado.', 'error'); return; }
      const amount = Number(paymentAmount);
      if (!(amount > 0)) { showToast('Informe um valor de pagamento válido.', 'warning'); return; }
      if (!window.LivroCaixaCardEngineV3) { showToast('Motor de cartões não carregado. Recarregue a página.', 'error'); return; }
      const validation = window.LivroCaixaCardEngineV3.validatePaymentForTitular(
        cardId,
        closingPeriodKey,
        titular,
        amount,
        purchases,
        cards,
        invoiceLaunches
      );

      if (!validation.valid) {
        if (validation.reason === 'invalid_amount') {
          showToast('Informe um valor de pagamento válido.', 'warning');
        } else if (validation.reason === 'empty_invoice') {
          showToast('Não há saldo de fatura para este titular.', 'warning');
        } else if (validation.reason === 'payment_exceeds_titular_invoice') {
          showToast(`O valor não pode ser maior que o restante (${fmt(validation.remaining)}).`, 'warning');
        } else {
          showToast('Não foi possível validar este pagamento.', 'error');
        }
        return;
      }

      const launchId = invoiceLaunchId(cardId, closingPeriodKey, titular);
      const existing = invoiceLaunches.find(x => x.id === launchId);
      const alreadyPaid = validation.alreadyPaid;
      const remaining = validation.remaining;
      const dueDate = invoiceDueDateForPeriod(card, closingPeriodKey);
      const entryId = 'e' + Date.now() + Math.random().toString(36).slice(2, 7);
      const willBeFullyPaid = amount + 0.004 >= remaining;
      const entry = { id: entryId, date: dueDate, desc: `Fatura ${card.name}${titular && titular !== 'Sem titular' ? ' — ' + titular : ''}${willBeFullyPaid ? '' : ' (parcial)'}`, bank: card.bank || '', category: card.category || categories[0]?.id || '', amount, type: 'out', invoiceLaunchId: launchId };

      // O total pagável do período inclui o saldo anterior já vencido, então o
      // pagamento é distribuído entre os períodos anteriores (mais antigo
      // primeiro) e o período atual. Uma única entrada é criada no Livro-Caixa;
      // cada período recebe seu registro em invoiceLaunches apontando para o
      // mesmo entryId, o que mantém o rollback consistente.
      const engineRef = window.LivroCaixaCardEngineV3;
      let plan = engineRef && typeof engineRef.planInvoicePayment === 'function'
        ? engineRef.planInvoicePayment(cardId, closingPeriodKey, titular, amount, purchases, cards, invoiceLaunches)
        : [];
      if (!Array.isArray(plan) || !plan.length) {
        plan = [{ periodKey: closingPeriodKey, amount: amount }];
      }

      const nowIso = new Date().toISOString();
      const touched = [];
      plan.forEach(part => {
        const partId = invoiceLaunchId(cardId, part.periodKey, titular);
        const launch = invoiceLaunches.find(x => x.id === partId);
        if (!launch) {
          invoiceLaunches.push({
            id: partId,
            cardId,
            closingPeriodKey: part.periodKey,
            titular,
            payments: [{ entryId, amount: part.amount, date: nowIso }],
            updatedAt: nowIso
          });
          touched.push({ id: partId, wasNew: true, snapshot: null });
          return;
        }
        const snapshot = JSON.parse(JSON.stringify(launch));
        if (!Array.isArray(launch.payments)) launch.payments = launch.amount ? [{ entryId: launch.entryId, amount: launch.amount, date: launch.launchedAt }] : [];
        launch.payments.push({ entryId, amount: part.amount, date: nowIso });
        launch.updatedAt = nowIso;
        touched.push({ id: partId, wasNew: false, snapshot });
      });

      entries.push(entry);
      render(); renderBills();
    try {
      await persistAll();
      window.logEvent('INFO', 'Contas', 'Lançar conta/fatura', 'Lançamento registrado.', { 
        id: entryId, 
        bank: launch.bank, 
        amount: entry.amount, 
        desc: entry.desc,
        cardId: cardId,
        titular: titular,
        periodKey: closingPeriodKey,
        dueDate: dueDate,
        alreadyPaid: alreadyPaid,
        remaining: remaining,
        willBeFullyPaid: willBeFullyPaid
      });
    } catch (err) {
        entries = entries.filter(item => item.id !== entryId);
        touched.forEach(t => {
          if (t.wasNew) {
            invoiceLaunches = invoiceLaunches.filter(item => item.id !== t.id);
          } else {
            const idx = invoiceLaunches.findIndex(x => x.id === t.id);
            if (idx >= 0) invoiceLaunches[idx] = t.snapshot;
          }
        });
        showToast('Não foi possível registrar esse pagamento agora. Verifique sua conexão e tente novamente.', 'error');
      } finally {
        render(); renderBills();
      }
    } finally {
      if(btn){ btn.disabled=false; btn.textContent='Lançar'; }
    }
  };


  window.shareInvoiceTitular = function(cardId, closingPeriodKey, titular, amount) {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;
    const invoiceState = window.LivroCaixaCardEngineV3.invoice(
      cardId,
      closingPeriodKey,
      purchases,
      cards,
      invoiceLaunches
    );
    const target = Array.isArray(invoiceState?.titulars)
      ? invoiceState.titulars.find(item => item.titular === titular)
      : null;
    const remaining = Number(target?.payableRemaining ?? target?.remaining ?? amount);
    const dueDate = invoiceDueDateForPeriod(card, closingPeriodKey);
    const pseudoBill = { name: `Fatura ${card.name}`, titular: titular === 'Sem titular' ? '' : titular, amount: remaining > 0.004 ? remaining : Number(amount) };
    const dueLabel = dueDate.split('-').reverse().join('/');
    const field = document.getElementById('billShareMessage');
    if (field) field.value = `📌 HELLOUUUUUUU
— ${pseudoBill.titular || 'Olá'}
Passando pra lembrar do pagamento da ${pseudoBill.name} 📃

• VENCIMENTO: ${dueLabel}
VALOR: ${fmt(pseudoBill.amount)}

📤 Enviar para a chave Pix abaixo e encaminhar comprovante:

🗝️| 85981886720
🪪| ANTONIO VINICIUS P SOBRINHO
🏦| ITAU UNIBANCO S.A.`;
    document.getElementById('billShareStatus').textContent = '';
    openModal('panelBillShare');
  };
  window.markInvoicePaidOnly = markInvoicePaidOnly;
  window.unmarkInvoicePaidOnly = unmarkInvoicePaidOnly;
  cardInvoiceSelection = {};
  purchasesUiState = { expanded: new Set(), doneOpen: new Set() };

  window.togglePurchaseDetail = (btn, cardId) => {
    const open = btn.closest('.credit-card-purchases').classList.toggle('is-expanded');
    if (open) purchasesUiState.expanded.add(cardId); else purchasesUiState.expanded.delete(cardId);
  };
  window.togglePurchaseDone = (cardId, open) => {
    if (open) purchasesUiState.doneOpen.add(cardId); else purchasesUiState.doneOpen.delete(cardId);
  };
  cardHeroState = { index: 0, started: false, bound: false, dragging: false, startX: 0, delta: 0, width: 0, key: '' };
  cardHeroClampIndex = i => Math.max(0, Math.min(cards.length - 1, i));


  window.editCard = id => openCardModal(id);
  window.shiftCardInvoice = (cardId, delta) => {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;
    const nav = cardInvoiceNavState(card);
    const nextPeriod = addMonthsToPeriodKey(nav.selected, delta);
    if (!nextPeriod || nextPeriod < nav.min || nextPeriod > nav.max) return;
    cardInvoiceSelection[cardId] = nextPeriod;
    renderCards();
  };
  window.resetCardInvoice = cardId => {
    if (!(cardId in cardInvoiceSelection)) return;
    delete cardInvoiceSelection[cardId];
    renderCards();
  };
  window.editPurchase = id => openPurchaseModal('', id);
  window.openPurchaseModal = openPurchaseModal;
  window.toggleCardActive = async id => {
    const card = cards.find(c => c.id === id); if (!card) return;
    card.active = card.active === false;
    try { await persistAll(); renderCards(); } catch (err) { card.active = !card.active; console.error(err); renderCards(); }
  };

  window.deletePurchase = async id => {
    const purchase = purchases.find(p => p.id === id); if (!purchase) return;
    if (!confirm(`Excluir a compra “${purchase.description || 'sem descrição'}”?`)) return;
    purchases = purchases.filter(p => p.id !== id);
    try { await persistAll(); renderCards(); } catch (err) { purchases.push(purchase); console.error(err); renderCards(); }
  };

  window.finalizePurchase = async id => {
    const purchase = purchases.find(p => p.id === id); if (!purchase) return;
    /* A compra NUNCA sai de `purchases` (único array persistido/exportado).
       Arquivamento é só um flag derivado — evita perda definitiva de dado. */
    const previousStatus = purchase.status || 'pendente';
    purchase.statusBeforeArchive = previousStatus;
    purchase.status = 'finalizada';
    purchase.archivedAt = new Date().toISOString();
    try { await persistAll(); renderCards(); } catch (err) { purchase.status = previousStatus; delete purchase.archivedAt; delete purchase.statusBeforeArchive; console.error(err); renderCards(); alert('Não foi possível concluir a compra.\n' + (err && err.message ? err.message : err)); }
  };

  window.unarchivePurchase = async id => {
    const purchase = purchases.find(p => p.id === id); if (!purchase) return;
    const previousStatus = purchase.status;
    const previousArchivedAt = purchase.archivedAt;
    const previousBeforeArchive = purchase.statusBeforeArchive;
    const previousAutoBlocked = purchase.autoBlocked;
    purchase.status = previousBeforeArchive || 'pendente';
    /* ⟲ manual = "não conclua automaticamente": vence a fatura paga (manual > automático). */
    purchase.autoBlocked = true;
    delete purchase.archivedAt;
    delete purchase.statusBeforeArchive;
    try { await persistAll(); renderCards(); } catch (err) { purchase.status = previousStatus; if (previousArchivedAt !== undefined) purchase.archivedAt = previousArchivedAt; else delete purchase.archivedAt; if (previousBeforeArchive !== undefined) purchase.statusBeforeArchive = previousBeforeArchive; if (previousAutoBlocked) purchase.autoBlocked = true; else delete purchase.autoBlocked; console.error(err); renderCards(); alert('Não foi possível reabrir a compra.\n' + (err && err.message ? err.message : err)); }
  };
  document.getElementById('cardSalvar').onclick = async () => {
    const name = document.getElementById('cardNome').value.trim();
    const closingDay = Number(document.getElementById('cardFechamento').value);
    const dueDay = Number(document.getElementById('cardVencimento').value);
    if (!name) { alert('Informe o nome do cartão.'); return; }
    if (!(closingDay >= 1 && closingDay <= 31) || !(dueDay >= 1 && dueDay <= 31)) { alert('Informe dias de fechamento e vencimento entre 1 e 31.'); return; }
    const record = normalizeCardRecord({ name, bankId: document.getElementById('cardBanco').value, titular: document.getElementById('cardTitular').value, closingDay, dueDay, limit: readMoneyInput('cardLimite'), active: document.getElementById('cardAtivo').value !== '0', obs: document.getElementById('cardObs').value }, editingCardId ? cards.find(c=>c.id===editingCardId) : { id:'card_' + Date.now() + '_' + Math.random().toString(36).slice(2,8) });
    const old = editingCardId ? cards.find(c=>c.id===editingCardId) : null;
    if (old) cards = cards.map(c => c.id === editingCardId ? record : c); else cards.push(record);
    try { await persistAll(); renderCards(); closeAllPanels(); simpleLog?.info?.(old ? 'card.update' : 'card.create', old ? 'Cartão atualizado.' : 'Cartão criado.', { cartao: '***' }); } catch (err) { if (old) cards = cards.map(c => c.id === editingCardId ? old : c); else cards = cards.filter(c => c.id !== record.id); console.error(err); renderCards(); simpleLog?.error?.(old ? 'card.update' : 'card.create', 'Falha ao salvar cartão.', err); alert('Não foi possível salvar o cartão.'); }
  };
  document.getElementById('purchaseType').addEventListener('change', updatePurchaseInstallmentFields);
  document.getElementById('purchaseSalvar').onclick = async () => {
    const cardId = document.getElementById('purchaseCard').value;
    const description = document.getElementById('purchaseDesc').value.trim();
    const totalValue = readMoneyInput('purchaseValue');
    const date = document.getElementById('purchaseDate').value || todayISO();
    const paymentType = document.getElementById('purchaseType').value;
    if (!cardId || !cards.some(c => c.id === cardId)) { alert('Selecione um cartão válido.'); return; }
    if (!description) { alert('Informe a descrição da compra.'); return; }
    if (!(totalValue > 0)) { alert('Informe um valor total maior que zero.'); return; }
    let totalInstallments = Number(document.getElementById('purchaseInstallments').value) || 1;
    if (paymentType === 'parcelado' && !(totalInstallments >= 2 && totalInstallments <= 360)) { alert('Informe entre 2 e 360 parcelas.'); return; }
    const installmentValue = paymentType === 'parcelado' ? (readMoneyInput('purchaseInstallmentValue') || (totalValue / totalInstallments)) : totalValue;
    if (paymentType === 'parcelado' && !(installmentValue > 0)) { alert('Informe o valor da parcela.'); return; }
    const record = normalizePurchaseRecord({ cardId, description, totalValue, date, titular: document.getElementById('purchaseTitular').value, categoryId: document.getElementById('purchaseCategory').value, paymentType, totalInstallments, installmentValue, initialInstallment: document.getElementById('purchaseInitialInstallment').value, obs: document.getElementById('purchaseObs').value }, editingPurchaseId ? purchases.find(p=>p.id===editingPurchaseId) : { id:'purchase_' + Date.now() + '_' + Math.random().toString(36).slice(2,8) });
    const old = editingPurchaseId ? purchases.find(p => p.id === editingPurchaseId) : null;
    if (old) purchases = purchases.map(p => p.id === editingPurchaseId ? record : p); else purchases.push(record);
    try { await persistAll(); renderCards(); closeAllPanels(); simpleLog?.info?.(old ? 'card.purchase.update' : 'card.purchase.create', old ? 'Compra no cartão atualizada.' : 'Compra no cartão registrada.', { cartao: '***', tipo: paymentType, parcelas: record.totalInstallments || 1 }); } catch (err) { if (old) purchases = purchases.map(p => p.id === editingPurchaseId ? old : p); else purchases = purchases.filter(p => p.id !== record.id); console.error(err); renderCards(); simpleLog?.error?.(old ? 'card.purchase.update' : 'card.purchase.create', 'Falha ao salvar compra no cartão.', err); alert('Não foi possível salvar a compra.'); }
  };


  function openCategoryForm(options = {}) {
    returnToEntryAfterCategory = !!options.returnToEntry;
    editingCategoryId = null;
    categoryIconTouched = false;
    categoryIconSuggested = null;
    document.getElementById('cNome').value = '';
    setCategoryDraftIcon('package');
    const title = document.getElementById('panelCategoriaFormTitle');
    const actionLabel = options.returnToEntry ? 'Adicionar categoria' : 'Adicionar';
    if (title) title.innerHTML = 'Nova categoria <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>';
    document.getElementById('cSalvar').textContent = actionLabel;
    openModal('panelCategoriaForm');
  }
  window.openCategoryForm = openCategoryForm;

  document.getElementById('btnCategoria').onclick = () => {
    returnToEntryAfterCategory = false;
    editingCategoryId = null;
    openManagementPage('viewCategory');
  };
  document.getElementById('btnNewCategory').onclick = () => openCategoryForm();

  document.getElementById('btnTransferencia').onclick = () => {
    if (banks.length + pockets.length + investments.length < 2) {
      alert('Você precisa ter pelo menos dois destinos cadastrados para realizar transferências.');
      return;
    }
    document.getElementById('tData').value = todayISO();
    openModal('panelTransferencia');
  };

  document.getElementById('btnPasteTrigger').onclick = () => openModal('panelPaste');

  document.getElementById('btnQuickCat').onclick = () => openCategoryForm({ returnToEntry: true });

  document.getElementById('tglIn').onclick = () => {
    currentType = 'in';
    document.getElementById('tglIn').classList.add('active-in');
    document.getElementById('tglOut').classList.remove('active-out');
  };
  document.getElementById('tglOut').onclick = () => {
    currentType = 'out';
    document.getElementById('tglOut').classList.add('active-out');
    document.getElementById('tglIn').classList.remove('active-in');
  };
  document.getElementById('fSalvar').onclick = saveMovementFromForm;
  document.getElementById('iUnidades').addEventListener('input', updateInvestmentMainValue);
  document.getElementById('iCotacao').addEventListener('input', updateInvestmentMainValue);
  document.getElementById('iValorSimples').addEventListener('input', updateFixedIncomeFormCurrent);

  document.getElementById('iSalvar').onclick = async () => {
    const name = document.getElementById('iNome').value.trim();
    const alias = document.getElementById('iApelido').value.trim();
    const coinGeckoId = document.getElementById('iCoinGeckoId').value.trim().toLowerCase();
    const type = document.getElementById('iTipo').value;
    const isCrypto = isCryptoType(type);
    const rawUnitsInput = isCrypto ? parseFloat(document.getElementById('iUnidades').value) : NaN;
    const initialUnits = isCrypto
      ? (Number.isFinite(rawUnitsInput)
        ? (isBitcoinType(type) ? Math.round(rawUnitsInput) : Number(rawUnitsInput.toFixed(8)))
        : 0)
      : null;
    const quoteRaw = isCrypto ? readMoneyInput('iCotacao') : NaN;
    const quote = isFinite(quoteRaw) && quoteRaw > 0 ? quoteRaw : null;
    const existingItem = editingInvestId ? investments.find(i => i.id === editingInvestId) : null;
    const finalUnits = isCrypto ? Math.max(0, (initialUnits || 0) + (existingItem ? cryptoMovementTotal(existingItem) : 0)) : null;
    const units = isCrypto ? finalUnits : null;
    const value = isCrypto
      ? (quote != null && finalUnits != null ? cryptoValueFromUnits(type, finalUnits, quote) : readMoneyInput('iValor'))
      : readMoneyInput('iValorSimples');
    const initialValue = type === 'Renda Fixa' ? value : null;
    const institution = (document.getElementById('iInstituicao')?.value || '').trim();
    const rate = type === 'Renda Fixa' ? document.getElementById('iTaxa').value.trim() : '';
    const dueDate = type === 'Renda Fixa' ? document.getElementById('iVencimento').value : '';

    if (!name) { alert('Informe o nome do ativo.'); return; }
    if (isCrypto && (initialUnits == null || initialUnits < 0)) { alert('O saldo inicial não pode ser negativo.'); return; }
    const record = { name, alias, coinGeckoId, type, units, initialUnits: isCrypto ? (initialUnits || 0) : null, value, initialValue, price: quote, institution, rate, dueDate };

    let targetItem;
    if (editingInvestId) {
      const idx = investments.findIndex(i => i.id === editingInvestId);
      if (idx !== -1) {
        const old = investments[idx];
        investments[idx] = { id: editingInvestId, createdAt: old.createdAt, order: old.order, ...(Array.isArray(old.priceHistory) ? { priceHistory: old.priceHistory } : {}), ...record };
        targetItem = investments[idx];
      }
      editingInvestId = null;
    } else {
      targetItem = { id: 'inv' + Date.now() + Math.random().toString(36).slice(2, 7), createdAt: todayISO(), order: investments.length, ...record };
      investments.push(targetItem);
    }

    if (targetItem && type === 'Renda Fixa') syncDerivedInvestmentValue(targetItem);
    if (isCrypto && quote != null && targetItem) {
      upsertPriceHistory(targetItem, { date: todayISO(), price: quote, units, value, source: 'manual' });
      targetItem.price = quote;
      targetItem.quoteSource = 'manual';
      targetItem.lastQuoteAt = new Date().toISOString();
    }
    pendingPricePoint = null;

    render();
    const btnSalvarInvest = document.getElementById('iSalvar');
    const originalLabel = btnSalvarInvest ? btnSalvarInvest.textContent : null;
    if (btnSalvarInvest) { btnSalvarInvest.disabled = true; btnSalvarInvest.textContent = 'Salvando...'; }
    const isEdit = !!(targetItem && editingInvestId === null && originalLabel && originalLabel.toLowerCase().includes('atual'));
    try {
      await saveInvestments();
      simpleLog?.info?.(originalLabel && originalLabel.toLowerCase().includes('atual') ? 'investment.update' : 'investment.create', originalLabel && originalLabel.toLowerCase().includes('atual') ? 'Investimento atualizado.' : 'Investimento salvo.', { tipo: type || undefined });
      closeAllPanels();
    } catch (err) {
      console.error(err);
      simpleLog?.error?.('investment.save', 'Falha ao salvar investimento.', err, { tipo: type || undefined });
    } finally {
      if (btnSalvarInvest) { btnSalvarInvest.disabled = false; btnSalvarInvest.textContent = originalLabel; }
      render();
    }
  };

  document.getElementById('billSalvar').onclick = async () => {
    const name=document.getElementById('billNome').value.trim(); const amount=readMoneyInput('billValor');
    if(!name){alert('Informe o nome da conta ou fatura.');return;}
    if(!(amount>0)){alert('Informe um valor válido.');return;}
    const isInstallment = document.getElementById('billParcelado').value === '1';
    const recurrenceType=isInstallment?'recorrente':document.getElementById('billTipoOcorrencia').value; const startDate=document.getElementById('billInicio').value||todayISO();
    let installmentTotal=null, installmentStart=null, endDate=recurrenceType==='nao_recorrente'?'':document.getElementById('billFim').value||'';
    if(isInstallment){
      installmentTotal=Number(document.getElementById('billParcelasTotal').value);
      installmentStart=Number(document.getElementById('billParcelaInicial').value)||1;
      if(!(installmentTotal>=2)){alert('Informe o número total de parcelas (mínimo 2).');return;}
      if(!(installmentStart>=1&&installmentStart<=installmentTotal)){alert('A parcela inicial deve estar entre 1 e o número total de parcelas.');return;}
      const start=new Date(startDate+'T00:00:00'); const monthsRemaining=installmentTotal-installmentStart;
      const endDateObj=new Date(start.getFullYear(), start.getMonth()+monthsRemaining, start.getDate());
      endDate=`${endDateObj.getFullYear()}-${String(endDateObj.getMonth()+1).padStart(2,'0')}-${String(endDateObj.getDate()).padStart(2,'0')}`;
    }
    const titular=document.getElementById('billTitular').value.trim(); const record={name,titular,amount,bank:document.getElementById('billBanco').value,category:document.getElementById('billCategoria').value,startDate,endDate,active:document.getElementById('billAtiva').value==='1',desc:document.getElementById('billObs').value.trim(),frequency:recurrenceType==='nao_recorrente'?'once':'monthly',recurrenceType,installment:isInstallment,installmentTotal,installmentStart};
    const action = editingBillId ? 'bill.update' : 'bill.create';
    try {
      if(editingBillId){ const idx=recurringBills.findIndex(b=>b.id===editingBillId); if(idx>=0) recurringBills[idx]={...recurringBills[idx],...record, paidMonths: Array.isArray(recurringBills[idx].paidMonths) ? recurringBills[idx].paidMonths : [], generatedMonths: Array.isArray(recurringBills[idx].generatedMonths) ? recurringBills[idx].generatedMonths : [] }; } else recurringBills.push({id:'bill'+Date.now()+Math.random().toString(36).slice(2,7),createdAt:todayISO(),generatedMonths:[],paidMonths:[],...record});
      await persistAll(); editingBillId=null; closeAllPanels(); renderBills(); simpleLog?.info?.(action, action === 'bill.update' ? 'Conta/fatura atualizada.' : 'Conta/fatura criada.', { recorrencia: recurrenceType, parcelado: isInstallment ? 'sim' : 'nao' });
    } catch (err) { simpleLog?.error?.(action, 'Falha ao salvar conta/fatura.', err); alert('Não foi possível salvar a conta/fatura.'); }
  };

  document.getElementById('pInicial').addEventListener('input', () => {
    const initial = readMoneyInput('pInicial');
    const current = editingPocketId ? pocketCurrentBalance(pockets.find(p => p.id === editingPocketId)) : initial;
    if (editingPocketId) {
      const pocket = pockets.find(p => p.id === editingPocketId);
      const movements = pocket ? pocketMovementTotal(pocket.id) : 0;
      setMoneyInput('pAtual', Math.max(0, initial + movements));
    } else {
      setMoneyInput('pAtual', Math.max(0, current));
    }
  });

  document.getElementById('pSalvar').onclick = async () => {
    const name = document.getElementById('pNome').value.trim();
    const goal = document.getElementById('pObjetivo').value.trim();
    const goalAmount = readMoneyInput('pMetaValor');
    const sourceBankId = document.getElementById('pBancoOrigem').value || '';
    const initial = readMoneyInput('pInicial');

    if (!name) { alert('Informe o nome da caixinha.'); return; }
    if (!isFinite(initial) || initial < 0) { alert('Informe um saldo inicial válido.'); return; }
    const isEdit = !!editingPocketId;
    if (editingPocketId) {
      const idx = pockets.findIndex(p => p.id === editingPocketId);
      if (idx !== -1) {
        pockets[idx] = { ...pockets[idx], id: editingPocketId, name, goal, goalAmount: Math.max(0, goalAmount), initial, sourceBankId };
      }
      editingPocketId = null;
    } else {
      const id = 'pkt' + Date.now();
      pockets.push({ id, name, goal, goalAmount: Math.max(0, goalAmount), initial, sourceBankId, order: pockets.length });
    }

    render();
    try {
      await persistAll();
      closeAllPanels();
      simpleLog?.info?.(isEdit ? 'pocket.update' : 'pocket.create', isEdit ? 'Caixinha atualizada.' : 'Caixinha criada.');
    } catch (err) {
      console.error(err);
      simpleLog?.error?.(isEdit ? 'pocket.update' : 'pocket.create', 'Falha ao salvar caixinha.', err);
    } finally {
      render();
    }
  };

  document.getElementById('imSalvar').onclick = async () => {
    if (!investmentMovementTarget) return;
    const item = investments.find(x => x.id === investmentMovementTarget.id);
    if (!item) return;

    const date = document.getElementById('imData').value || todayISO();
    const desc = document.getElementById('imDesc').value.trim();
    const kind = investmentMovementTarget.kind;
    const dateEnd = date;
    const isCrypto = isCryptoType(item.type);

    let units = null;
    let price = null;
    let amount = readMoneyInput('imValor');

    if (isCrypto) {
      units = parseFloat(document.getElementById('imQuantidade').value);
      if (isBitcoinType(item.type) && isFinite(units)) units = Math.round(units);
      else if (isFinite(units)) units = Number(units.toFixed(8));
      price = readMoneyInput('imCotacao');
      if (!isFinite(units) || units <= 0) { alert('Informe uma quantidade válida.'); return; }
      if (!isFinite(price) || price <= 0) { alert('Informe uma cotação válida ou use o botão de cotação para buscá-la.'); return; }
      if (kind === 'resgate') {
        const available = cryptoCurrentUnits(item, investmentMovementEditingId);
        if (units > available + 1e-12) { alert(`O resgate não pode ser maior que o saldo disponível (${formatCryptoUnits(item.type, available, item.name)}).`); return; }
      }
      amount = cryptoValueFromUnits(item.type, units, price);
      setMoneyInput('imValor', amount);
    } else {
      if (!isFinite(amount) || amount <= 0) { alert('Informe um valor válido.'); return; }
      if (kind === 'resgate') {
        const old = investmentMovementEditingId ? yieldsLog.find(x => x.id === investmentMovementEditingId) : null;
        const available = (item.value || 0) + (old && old.kind === 'resgate' ? (old.amount || 0) : 0);
        if (amount > available + 1e-9) { alert(`O resgate não pode ser maior que o saldo atual (${fmt(available)}).`); return; }
      }
    }

    if (investmentMovementEditingId) {
      const old = yieldsLog.find(x => x.id === investmentMovementEditingId);
      if (old) {
        if (!isCrypto) {
          item.value = Math.max(0, (item.value || 0) - movementDelta(old));
          item.value += (kind === 'resgate' ? -amount : amount);
        }
        old.date = date;
        old.dateEnd = dateEnd;
        old.units = units;
        old.price = price;
        old.amount = amount;
        old.desc = desc;
        old.kind = kind;
        if (item.type === 'Renda Fixa') syncDerivedInvestmentValue(item);
      }
      investmentMovementEditingId = null;
    } else {
      if (!isCrypto) {
        item.value = (item.value || 0) + (kind === 'resgate' ? -amount : amount);
        if (item.value < 0) { alert('O resgate não pode ser maior que o saldo atual.'); item.value -= (kind === 'resgate' ? -amount : amount); return; }
      }
      yieldsLog.push({
        id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7),
        targetType: 'invest',
        targetId: item.id,
        kind,
        date,
        dateEnd,
        units,
        price,
        amount,
        desc
      });
      if (item.type === 'Renda Fixa') syncDerivedInvestmentValue(item);
    }
    if (isCrypto) {
      syncDerivedCryptoValue(item, price);
      item.price = price;
      item.lastQuoteAt = new Date().toISOString();
      if (!item.priceHistory) item.priceHistory = [];
      const latest = item.priceHistory[item.priceHistory.length - 1];
      const pointDate = dateEnd;
      if (!latest || latest.date !== pointDate) {
        item.priceHistory.push({ date: pointDate, price, units: item.units, value: item.value });
      } else {
        latest.price = price;
        latest.units = item.units;
        latest.value = item.value;
      }
    }

    render();
    try {
      await persistAll();
      simpleLog?.info?.('investment.movement', 'Movimento de investimento registrado.', { tipo: isCrypto ? 'cripto' : (item.type || 'investimento'), natureza: kind });
      investmentMovementTarget = null;
      closeAllPanels();
    } catch (err) {
      console.error(err);
      simpleLog?.error?.('investment.movement', 'Falha ao salvar movimento de investimento.', err, { natureza: kind });
    } finally {
      render();
    }
  };
  cryptoReconcileTarget = null;

  let reconcileOpenedState = null;
  let reconcileTriggerElement = null;

  window.openCryptoReconcileModal = function(id) {
    const item = investments.find(x => x.id === id);
    if (!item) return;
    cryptoReconcileTarget = item.id;
    reconcileOpenedState = {
      value: Number(item.value || 0),
      units: Number(item.units || 0),
      hadUnits: Object.prototype.hasOwnProperty.call(item, 'units'),
    };
    reconcileTriggerElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const isBtc = isBitcoinType(item.type);
    const isCrypto = isCryptoType(item.type);
    document.getElementById('panelCryptoReconcileTitle').innerHTML = `Conciliar — ${escapeHTML(item.alias || item.name)} <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>`;
    const input = document.getElementById('crSaldoReal');
    if (isCrypto) {
      document.getElementById('panelCryptoReconcileHint').textContent =
        `Informe a quantidade total que consta na corretora. A diferença em relação ao saldo atual (${formatCryptoUnits(item.type, cryptoCurrentUnits(item), item.name)}) vira um lançamento de ajuste.`;
      document.getElementById('crSaldoRealLabel').textContent = isBtc ? 'Saldo na corretora (SAT)' : 'Saldo na corretora (quantidade)';
      input.step = isBtc ? '1' : '0.00000001';
      input.placeholder = 'Ex: 11.95432727';
    } else {
      document.getElementById('panelCryptoReconcileHint').textContent =
        `Informe o saldo atual desta posição. A diferença em relação ao valor exibido (${fmt(reconcileCurrentValue(item))}) vira um lançamento de ajuste.`;
      document.getElementById('crSaldoRealLabel').textContent = 'Saldo atual na instituição (R$)';
      input.step = '0.01';
      input.placeholder = 'Ex: 1234.56';
    }
    input.value = '';
    updateCryptoReconcilePreview();
    openModal('panelCryptoReconcile');
    setTimeout(() => input.focus(), 80);
  };
  document.getElementById('crSaldoReal')?.addEventListener('input', updateCryptoReconcilePreview);
  document.getElementById('crConfirmar').onclick = async () => {
    const button = document.getElementById('crConfirmar');
    const preview = document.getElementById('crPreview');
    if (button.disabled) return;
    const ctx = cryptoReconcileNumbers();
    if (!ctx) return;
    const { item, current, informed, diff } = ctx;
    const isCrypto = isCryptoType(item.type);
    const show = isCrypto ? (value) => formatCryptoUnits(item.type, value, item.name) : (value) => fmt(value);
    const fail = (message) => {
      if (preview) preview.textContent = message;
      else alert(message);
    };
    if (informed == null) { fail(isCrypto ? 'Informe um saldo válido na corretora.' : 'Informe um saldo válido.'); return; }
    if (diff === 0) { fail('O saldo informado já confere com o saldo atual.'); return; }
    if (reconcileOpenedState && (
      reconcileOpenedState.value !== Number(item.value || 0)
      || reconcileOpenedState.units !== Number(item.units || 0)
      || reconcileOpenedState.hadUnits !== Object.prototype.hasOwnProperty.call(item, 'units')
    )) {
      fail('Este ativo mudou desde a abertura do painel. Feche e abra a conciliação novamente.');
      return;
    }
    if (isCrypto && !(Number(item.price) > 0)) {
      fail('A cotação deste ativo é zero ou inválida. Atualize a cotação antes de conciliar.');
      return;
    }
    const kind = diff > 0 ? 'rendimento' : 'resgate';
    const ratio = current > 0 ? Math.abs(diff) / current : Infinity;
    const stale = isCrypto && investmentQuoteIsStale(item);
    const warning = [
      stale ? 'A cotação está desatualizada; o valor do ajuste usa a última cotação salva.' : '',
      ratio > 1 ? 'A diferença supera 100% do saldo atual.' : '',
    ].filter(Boolean).join('\n');
    const confirmed = window.confirm(
      `Aplicar ajuste de conciliação?\n\nAtivo: ${item.alias || item.name}\n`
      + `Saldo atual: ${show(current)}\nSaldo informado: ${show(informed)}\n`
      + `Diferença: ${diff > 0 ? '+' : '−'}${show(Math.abs(diff))} → ${movementKindLabel(kind)}`
      + (warning ? `\n\nAtenção: ${warning}` : '')
    );
    if (!confirmed) return;

    const before = {
      value: item.value,
      units: item.units,
      hadUnits: Object.prototype.hasOwnProperty.call(item, 'units'),
      lastReconciliation: item.lastReconciliation,
      hadLastReconciliation: Object.prototype.hasOwnProperty.call(item, 'lastReconciliation'),
      length: yieldsLog.length,
    };
    const reconciliation = {
      previous: current,
      informed,
      diff,
      priceAt: isCrypto ? Number(item.price) || 0 : null,
      at: new Date().toISOString(),
    };
    button.disabled = true;
    try {
      if (isCrypto) {
        const units = Math.abs(diff);
        const price = Number(item.price) || 0;
        yieldsLog.push({
          id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7),
          targetType: 'invest',
          targetId: item.id,
          kind,
          date: todayISO(),
          dateEnd: todayISO(),
          units,
          price,
          amount: cryptoValueFromUnits(item.type, units, price),
          desc: 'Ajuste de conciliação com a corretora',
          isReconciliationAdjustment: true,
          reconciliation
        });
        syncDerivedCryptoValue(item);
      } else if (item.type === 'Renda Fixa') {
        yieldsLog.push({
          id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7),
          targetType: 'invest',
          targetId: item.id,
          kind,
          date: todayISO(),
          dateEnd: todayISO(),
          units: null,
          price: null,
          amount: Math.abs(diff),
          desc: 'Ajuste de conciliação',
          isReconciliationAdjustment: true,
          reconciliation
        });
        syncDerivedInvestmentValue(item);
      } else {
        const previousMovements = yieldsLog
          .filter(y => y.targetType === 'invest' && y.targetId === item.id)
          .reduce((sum, y) => sum + movementDelta(y), 0);
        item.value = informed;
        item.lastReconciliation = reconciliation;
        if (Math.abs(previousMovements) >= 0.005) {
          yieldsLog.push({
            id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7),
            targetType: 'invest',
            targetId: item.id,
            kind: previousMovements > 0 ? 'resgate' : 'rendimento',
            date: todayISO(),
            dateEnd: todayISO(),
            units: null,
            price: null,
            amount: Math.abs(previousMovements),
            desc: 'Ajuste de conciliação',
            isReconciliationAdjustment: true,
            reconciliation
          });
        }
      }
      render();
      await persistAll();
    } catch (err) {
      yieldsLog.length = before.length;
      item.value = before.value;
      if (before.hadUnits) item.units = before.units;
      else delete item.units;
      if (before.hadLastReconciliation) item.lastReconciliation = before.lastReconciliation;
      else delete item.lastReconciliation;
      render();
      fail('Não foi possível salvar o ajuste; a alteração foi desfeita. Tente novamente.');
      console.error(err);
      return;
    } finally {
      button.disabled = false;
    }
    cryptoReconcileTarget = null;
    reconcileOpenedState = null;
    closeAllPanels();
    if (reconcileTriggerElement && reconcileTriggerElement.isConnected) reconcileTriggerElement.focus();
  };

  let pocketReconcileTarget = null;
  let pocketReconcileOpenedState = null;
  let pocketReconcileTriggerElement = null;

  function pocketReconcileNumbers() {
    const item = pockets.find(x => x.id === pocketReconcileTarget);
    if (!item) return null;
    const raw = parseFloat(document.getElementById('pxSaldoReal').value);
    const current = pocketCurrentBalance(item);
    if (!isFinite(raw) || raw < 0) return { item, current, informed: null, diff: null };
    const informed = Number(raw.toFixed(2));
    return { item, current, informed, diff: Number((informed - current).toFixed(2)) };
  }

  function updatePocketReconcilePreview() {
    const box = document.getElementById('pxPreview');
    const ctx = pocketReconcileNumbers();
    if (!ctx || !box) return;
    const { current, informed, diff } = ctx;
    if (informed == null) { box.textContent = `Saldo atual: ${fmt(current)}`; return; }
    if (diff === 0) { box.innerHTML = `Saldo atual: <b>${fmt(current)}</b><br>Sem diferença — nada a conciliar.`; return; }
    const kind = diff > 0 ? 'rendimento' : 'resgate';
    box.innerHTML = `Saldo atual: <b>${fmt(current)}</b><br>`
      + `Saldo informado: <b>${fmt(informed)}</b><br>`
      + `Diferença: <b>${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))}</b> → ${movementKindLabel(kind)}`;
  }

  window.openPocketReconcileModal = function(id) {
    const item = pockets.find(x => x.id === id);
    if (!item) return;
    pocketReconcileTarget = item.id;
    pocketReconcileOpenedState = { balance: pocketCurrentBalance(item) };
    pocketReconcileTriggerElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.getElementById('panelPocketReconcileTitle').innerHTML = `Conciliar — ${escapeHTML(item.name)} <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>`;
    document.getElementById('panelPocketReconcileHint').textContent =
      `Informe o saldo total que consta na instituição. A diferença em relação ao saldo atual (${fmt(pocketCurrentBalance(item))}) vira um lançamento de ajuste.`;
    const input = document.getElementById('pxSaldoReal');
    input.value = '';
    updatePocketReconcilePreview();
    openModal('panelPocketReconcile');
    setTimeout(() => input.focus(), 80);
  };
  document.getElementById('pxSaldoReal')?.addEventListener('input', updatePocketReconcilePreview);
  document.getElementById('pxConfirmar').onclick = async () => {
    const button = document.getElementById('pxConfirmar');
    const preview = document.getElementById('pxPreview');
    if (button.disabled) return;
    const ctx = pocketReconcileNumbers();
    if (!ctx) return;
    const { item, current, informed, diff } = ctx;
    const fail = (message) => {
      if (preview) preview.textContent = message;
      else alert(message);
    };
    if (informed == null) { fail('Informe um saldo válido.'); return; }
    if (diff === 0) { fail('O saldo informado já confere com o saldo atual.'); return; }
    if (pocketReconcileOpenedState && pocketReconcileOpenedState.balance !== current) {
      fail('Esta caixinha mudou desde a abertura do painel. Feche e abra a conciliação novamente.');
      return;
    }
    const kind = diff > 0 ? 'rendimento' : 'resgate';
    const ratio = current > 0 ? Math.abs(diff) / current : Infinity;
    const confirmed = window.confirm(
      `Aplicar ajuste de conciliação?\n\nCaixinha: ${item.name}\n`
      + `Saldo atual: ${fmt(current)}\nSaldo informado: ${fmt(informed)}\n`
      + `Diferença: ${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))} → ${movementKindLabel(kind)}`
      + (ratio > 1 ? '\n\nAtenção: a diferença supera 100% do saldo atual.' : '')
    );
    if (!confirmed) return;

    const beforeLength = yieldsLog.length;
    const reconciliation = { previous: current, informed, diff, at: new Date().toISOString() };
    button.disabled = true;
    try {
      yieldsLog.push({
        id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7),
        targetType: 'pocket',
        targetId: item.id,
        kind,
        date: todayISO(),
        dateEnd: todayISO(),
        amount: Math.abs(diff),
        desc: 'Ajuste de conciliação',
        isReconciliationAdjustment: true,
        reconciliation
      });
      render();
      await persistAll();
    } catch (err) {
      yieldsLog.length = beforeLength;
      render();
      fail('Não foi possível salvar o ajuste; a alteração foi desfeita. Tente novamente.');
      console.error(err);
      return;
    } finally {
      button.disabled = false;
    }
    pocketReconcileTarget = null;
    pocketReconcileOpenedState = null;
    closeAllPanels();
    if (pocketReconcileTriggerElement && pocketReconcileTriggerElement.isConnected) pocketReconcileTriggerElement.focus();
  };

  document.getElementById('pmSalvar').onclick = async () => {
    if (!pocketMovementTarget) return;
    const item = pockets.find(x => x.id === pocketMovementTarget.id);
    if (!item) return;
    const date = document.getElementById('pmData').value || todayISO();
    const dateEnd = date;
    const amount = readMoneyInput('pmValor');
    const desc = document.getElementById('pmDesc').value.trim();
    const kind = pocketMovementTarget.kind;
    if (!isFinite(amount) || amount <= 0) { alert('Informe um valor válido.'); return; }

    const delta = kind === 'resgate' ? -amount : amount;
    const baseBalance = pocketCurrentBalance(item) - (pocketMovementEditingId ? movementDelta(yieldsLog.find(y => y.id === pocketMovementEditingId) || {}) : 0);
    if (baseBalance + delta < 0) { alert('O resgate não pode ser maior que o saldo disponível.'); return; }
    if (pocketMovementEditingId) {
      const old = yieldsLog.find(x => x.id === pocketMovementEditingId);
      if (old) {
        old.date = date;
        old.dateEnd = dateEnd;
        old.amount = amount;
        old.desc = desc;
        old.kind = kind;
      }
      pocketMovementEditingId = null;
    } else {
      yieldsLog.push({
        id: 'pmv' + Date.now() + Math.random().toString(36).slice(2, 7),
        targetType: 'pocket',
        targetId: item.id,
        kind,
        date,
        dateEnd,
        amount,
        desc
      });
    }

    try {
      await persistAll();
      simpleLog?.info?.('pocket.movement', 'Movimento de caixinha registrado.', { natureza: kind });
    } catch (err) {
      console.error(err);
      simpleLog?.error?.('pocket.movement', 'Falha ao salvar movimento de caixinha.', err, { natureza: kind });
    }
    pocketMovementTarget = null;
    closeAllPanels();
    render();
  };
  pendingPricePoint = null;


  document.getElementById('btnFetchPrice').onclick = async () => {
    const nameQuery = document.getElementById('iNome').value.trim();
    const statusEl = document.getElementById('fetchPriceStatus');
    if (!nameQuery) { statusEl.textContent = 'Digite o nome do ativo primeiro (ex: Bitcoin, USDC).'; return; }
    statusEl.textContent = 'Buscando cotação...';
    const fetchIcon = document.querySelector('#btnFetchPrice .fi');
    fetchIcon?.classList.add('is-loading');
    try {
      const currentInv = editingInvestId ? investments.find(inv => inv.id === editingInvestId) : null;
      const coin = currentInv?.coinGeckoId ? { id: currentInv.coinGeckoId, symbol: currentInv.name } : await fetchCoinMatch(nameQuery);
      if (!coin) { statusEl.textContent = 'Ativo não encontrado. Preencha o valor manualmente.'; return; }
      const price = await fetchCoinPriceBRL(coin.id);
      if (!price) { statusEl.textContent = 'Cotação indisponível no momento.'; return; }
      setMoneyInput('iCotacao', price);
      updateInvestmentMainValue();
      pendingPricePoint = { price, units: cryptoCurrentUnits(editingInvestId ? investments.find(i=>i.id===editingInvestId) : null), value: readMoneyInput('iValor') };
      if (editingInvestId) {
        const inv=investments.find(i=>i.id===editingInvestId);
        if(inv) { inv.coinGeckoId = coin.id; await persistInvestmentQuote(inv, price, 'api'); render(); }
      }
      statusEl.textContent = `1 ${coin.symbol.toUpperCase()} = ${fmt(price)} · ${editingInvestId?'salvo agora':'pronto para salvar'}`;
    } catch (err) {
      console.error(err);
      statusEl.textContent = 'Erro ao buscar cotação. A última cotação válida foi preservada; informe uma cotação manual.';
    } finally {
      fetchIcon?.classList.remove('is-loading');
    }
  };
  sleep = (ms) => new Promise(res => setTimeout(res, ms));
  QUOTE_STALE_MS = 6 * 60 * 60 * 1000;

  const btnUpdateAllPrices = document.getElementById('btnUpdateAllPrices');
  if (btnUpdateAllPrices) btnUpdateAllPrices.onclick = () => updateAllInvestmentPrices({ auto: false });

  document.getElementById('bSalvar').onclick = async () => {
    const name = document.getElementById('bNome').value.trim();
    const saldo = readMoneyInput('bSaldo');
    if (!name) { alert('Dê um nome ao banco.'); return; }
    const isEdit = !!editingBankId;
    if (editingBankId) {
      const idx = banks.findIndex(b => b.id === editingBankId);
      if (idx !== -1) {
        banks[idx].name = name;
        banks[idx].initial = saldo;
      }
      editingBankId = null;
    } else {
      banks.push({ id: 'b' + Date.now(), name, initial: saldo });
    }

    populateFilterControls();
    render();
    try {
      await saveBanks();
      simpleLog?.info?.(isEdit ? 'bank.update' : 'bank.create', isEdit ? 'Banco atualizado.' : 'Banco criado.');
      document.getElementById('bNome').value = '';
      setMoneyInput('bSaldo', 0);
      const title = document.getElementById('panelBancoFormTitle');
      if (title) title.innerHTML = 'Novo banco <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>';
      
      document.getElementById('bSalvar').textContent = 'Adicionar';
      closeAllPanels();
      renderBankManageList();
    } catch (err) {
      console.error(err);
      simpleLog?.error?.(isEdit ? 'bank.update' : 'bank.create', 'Falha ao salvar banco.', err);
    } finally {
      render();
    }
  };

  document.getElementById('cSalvar').onclick = async () => {
    const name = document.getElementById('cNome').value.trim();
    const icon = typeof LC_ICON !== 'undefined'
      ? LC_ICON.resolveIcon(document.getElementById('cIcon').value || 'package')
      : (document.getElementById('cIcon').value || 'package');
    if (!name) { alert('Dê um nome à categoria.'); return; }
    let savedCategoryId = editingCategoryId;
    const isEdit = !!editingCategoryId;
    if (editingCategoryId) {
      const cat = categories.find(c => c.id === editingCategoryId);
      if (cat) { cat.name = name; cat.icon = icon; }
      editingCategoryId = null;
      document.getElementById('cSalvar').textContent = 'Adicionar';
    } else {
      savedCategoryId = 'c' + Date.now();
      categories.push({ id: savedCategoryId, name, icon });
    }
    categories.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'));
    try {
      await saveCategories();
      simpleLog?.info?.(isEdit ? 'category.update' : 'category.create', isEdit ? 'Categoria atualizada.' : 'Categoria criada.');
      populateFilterControls();
      document.getElementById('cNome').value = '';
      setCategoryDraftIcon('package');
      const title = document.getElementById('panelCategoriaFormTitle');
      if (title) title.innerHTML = 'Nova categoria <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>';
      document.getElementById('cSalvar').textContent = 'Adicionar';
      render();
      if (returnToEntryAfterCategory || managementReturnToEntry) {
        returnToEntryAfterCategory = false;
        closeManagementPage();
        document.getElementById('fCategoria').value = savedCategoryId;
        openModal('panelNovo');
      } else {
        closeAllPanels();
      }
    } catch (err) {
      simpleLog?.error?.(isEdit ? 'category.update' : 'category.create', 'Falha ao salvar categoria.', err);
      alert('Não foi possível salvar a categoria.');
    }
  };

  window.editCategory = function(id) {
    const cat = categories.find(c => c.id === id);
    if (!cat) return;
    editingCategoryId = id;
    categoryIconTouched = true;
    categoryIconSuggested = null;
    document.getElementById('cNome').value = cat.name;
    setCategoryDraftIcon(categoryIcon(cat));
    const title = document.getElementById('panelCategoriaFormTitle');
    if (title) title.innerHTML = 'Editar categoria <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>';
    document.getElementById('cSalvar').textContent = 'Salvar Alteração';
    openModal('panelCategoriaForm');
  };

  // ===== Feature 3 — Subcategorias dentro de uma categoria principal =====
  window.addSubcategory = async function(catId, name) {
    if (!name) {
      const row = document.querySelector(`.cat-subs[data-cat="${catId}"]`);
      const input = row ? row.querySelector('.cat-sub-input') : null;
      name = input ? input.value.trim() : '';
    }
    name = String(name || '').trim();
    if (!name) { showToast('Digite o nome da subcategoria.', 'error'); return; }
    const cat = categories.find(c => c.id === catId);
    if (!cat) return;
    const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
    if (subs.some(s => String(s.name || '').toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))) {
      showToast('Esta subcategoria já existe nesta categoria.', 'error');
      return;
    }
    subs.push({ id: 's' + Date.now() + Math.random().toString(36).slice(2, 7), name });
    cat.subcategories = subs;
    try {
      await saveCategories();
      render();
      showToast('Subcategoria adicionada.', 'success');
    } catch (err) {
      showToast('Não foi possível salvar a subcategoria.', 'error');
    }
  };

  window.removeSubcategory = async function(catId, subId) {
    const cat = categories.find(c => c.id === catId);
    if (!cat || !Array.isArray(cat.subcategories)) return;
    const sub = cat.subcategories.find(s => s.id === subId);
    const ok = await showConfirm(`Remover a subcategoria "${sub ? sub.name : ''}"? Os lançamentos dela continuam com a categoria principal.`);
    if (!ok) return;
    cat.subcategories = cat.subcategories.filter(s => s.id !== subId);
    const hadRefs = entries.some(e => e.category === catId && e.subcategory === subId);
    if (hadRefs) entries = entries.map(e => (e.category === catId && e.subcategory === subId) ? { ...e, subcategory: '' } : e);
    try {
      await Promise.all([saveCategories(), hadRefs ? saveEntries() : Promise.resolve()]);
      render();
      showToast('Subcategoria removida.', 'success');
    } catch (err) {
      showToast('Não foi possível remover a subcategoria.', 'error');
    }
  };

  window.editSubcategory = async function(catId, subId) {
    const cat = categories.find(c => c.id === catId);
    if (!cat || !Array.isArray(cat.subcategories)) return;
    const sub = cat.subcategories.find(s => s.id === subId);
    if (!sub) return;
    const newName = prompt('Nome da subcategoria:', sub.name);
    if (!newName || newName.trim().length === 0) return;
    const normalizedNew = newName.trim().toLocaleLowerCase('pt-BR');
    const alreadyExists = cat.subcategories.some(s => s.id !== subId && String(s.name || '').toLocaleLowerCase('pt-BR') === normalizedNew);
    if (alreadyExists) {
      showToast('Já existe uma subcategoria com este nome.', 'error');
      return;
    }
    sub.name = newName;
    try {
      await saveCategories();
      render();
      showToast('Subcategoria atualizada.', 'success');
    } catch (err) {
      showToast('Não foi possível atualizar a subcategoria.', 'error');
    }
  };

  document.getElementById('catManageList').addEventListener('keydown', (e) => {
    if (e.target && e.target.classList && e.target.classList.contains('cat-sub-input') && (e.key === 'Enter' || e.key === 'Go' || e.key === 'Send')) {
      e.preventDefault();
      const row = e.target.closest('.cat-subs');
      if (row) window.addSubcategory(row.dataset.cat);
    }
  });
transferReceiptReaderState = null;


const TRANSFER_RECEIPT_MAX_SIZE = 15 * 1024 * 1024;
const TRANSFER_RECEIPT_ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf'
]);

document.getElementById('transferReceiptFile').addEventListener('change', (ev) => {
  const file = ev.target.files?.[0];
  if (!file) return;

  if (!TRANSFER_RECEIPT_ALLOWED_TYPES.has(file.type)) {
    clearTransferReceiptReaderState();
    setTransferReceiptFileStatus(
      'Formato não suportado. Use JPG, PNG, WEBP ou PDF.',
      true
    );
    alert('Formato de comprovante não suportado. Use JPG, PNG, WEBP ou PDF.');
    return;
  }

  if (file.size <= 0) {
    clearTransferReceiptReaderState();
    setTransferReceiptFileStatus('O arquivo está vazio.', true);
    alert('O arquivo selecionado está vazio.');
    return;
  }

  if (file.size > TRANSFER_RECEIPT_MAX_SIZE) {
    clearTransferReceiptReaderState();
    setTransferReceiptFileStatus(
      'Arquivo muito grande. O limite para comprovantes é de 15 MB.',
      true
    );
    alert('O comprovante é muito grande. O limite é de 15 MB.');
    return;
  }

  transferReceiptReaderState = {
    file,
    name: file.name,
    type: file.type,
    size: file.size
  };

  const sizeMB = (file.size / (1024 * 1024)).toFixed(2);

  setTransferReceiptFileStatus(
    `Comprovante selecionado: ${file.name} · ${sizeMB} MB. Pronto para análise.`
  );

});
document.getElementById('tSalvar').onclick = async () => {
    const dateInput = document.getElementById('tData').value;

    if (transferReceiptReaderState?.aiStatus === 'completed' && !dateInput) {
      alert('A data do comprovante não foi identificada. Informe a data antes de transferir.');
      return;
    }

    const date = dateInput || todayISO();
    const deId = document.getElementById('tDe').value;
    const paraId = document.getElementById('tPara').value;
    const valor = readMoneyInput('tValor');
    const desc = document.getElementById('tDesc').value.trim();

    if (deId === paraId) {
      alert('Escolha contas diferentes para origem e destino.');
      return;
    }
    if (isNaN(valor) || valor <= 0) {
      alert('Informe um valor válido.');
      return;
    }

    if (transferReceiptReaderState?.aiStatus === 'completed') {
      if (!deId || !paraId) {
        alert('A origem e o destino do comprovante precisam ser identificados ou selecionados antes de transferir.');
        return;
      }

      if (transferReceiptReaderState?.normalizedData?.valor === null) {
        alert('O valor do comprovante não foi identificado. Informe o valor antes de transferir.');
        return;
      }
    }

    const deBank = banks.find(b => b.id === deId);
    const dePocket = pockets.find(p => p.id === deId);
    const deInvest = investments.find(i => i.id === deId);
    const paraBank = banks.find(b => b.id === paraId);
    const paraPocket = pockets.find(p => p.id === paraId);
    const paraInvest = investments.find(i => i.id === paraId);
    let transCat = findCategoryByName('Transferência');
    const extraDesc = desc ? ` (${desc})` : '';
    const deName = deBank ? deBank.name : (dePocket ? dePocket.name + ' (Caixinha)' : (deInvest ? deInvest.name + ' (Investimento)' : ''));
    const paraName = paraBank ? paraBank.name : (paraPocket ? paraPocket.name + ' (Caixinha)' : (paraInvest ? paraInvest.name + ' (Investimento)' : ''));
    const investmentValue = inv => inv ? (inv.type === 'Renda Fixa' ? fixedIncomeCurrentValue(inv) : Number(inv.value || 0)) : 0;
    if (deInvest && investmentValue(deInvest) + 1e-9 < valor) { alert('O valor excede o saldo disponível do investimento.'); return; }
    if (deInvest && isCryptoType(deInvest.type) && !(Number(deInvest.price) > 0)) { alert('Defina uma cotação válida no investimento antes de transferir.'); return; }
    if (paraInvest && isCryptoType(paraInvest.type) && !(Number(paraInvest.price) > 0)) { alert('Defina uma cotação válida no investimento antes de transferir.'); return; }
    if (deBank) {
      entries.push({
        id: 'e' + Date.now() + Math.random().toString(36).slice(2, 7),
        date,
        desc: `Transferência para ${paraName}${extraDesc}`,
        bank: deId,
        category: transCat ? transCat.id : (categories[0] ? categories[0].id : ''),
        amount: valor,
        type: 'out'
      });
    } else if (dePocket) {
      yieldsLog.push({
        id: 'pmv' + Date.now() + Math.random().toString(36).slice(2, 7),
        targetType: 'pocket', targetId: dePocket.id, kind: 'resgate',
        date, dateEnd: date, amount: valor,
        desc: `Transferência para ${paraName}${extraDesc}`
      });
    } else if (deInvest) {
      const isCrypto = isCryptoType(deInvest.type);
      const units = isCrypto ? (isBitcoinType(deInvest.type) ? Math.round((valor / Math.max(Number(deInvest.price) || 0, 1e-12)) * SATS_PER_BTC) : (valor / Math.max(Number(deInvest.price) || 0, 1e-12))) : null;
      yieldsLog.push({ id: 'imv' + Date.now() + Math.random().toString(36).slice(2, 7), targetType: 'invest', targetId: deInvest.id, kind: 'resgate', date, dateEnd: date, units, price: deInvest.price || null, amount: valor, desc: `Transferência para ${paraName}${extraDesc}` });
      if (isCrypto) syncDerivedCryptoValue(deInvest, deInvest.price);
      else { deInvest.value = Math.max(0, investmentValue(deInvest) - valor); syncDerivedInvestmentValue(deInvest); }
    }

    if (paraBank) {
      entries.push({
        id: 'e' + (Date.now() + 1) + Math.random().toString(36).slice(2, 7),
        date,
        desc: `Transferência de ${deName}${extraDesc}`,
        bank: paraId,
        category: transCat ? transCat.id : (categories[0] ? categories[0].id : ''),
        amount: valor,
        type: 'in'
      });
    } else if (paraPocket) {
      yieldsLog.push({
        id: 'pmv' + (Date.now() + 1) + Math.random().toString(36).slice(2, 7),
        targetType: 'pocket', targetId: paraPocket.id, kind: 'aporte',
        date, dateEnd: date, amount: valor,
        desc: `Transferência de ${deName}${extraDesc}`
      });
    } else if (paraInvest) {
      const isCrypto = isCryptoType(paraInvest.type);
      const units = isCrypto ? (isBitcoinType(paraInvest.type) ? Math.round((valor / Math.max(Number(paraInvest.price) || 0, 1e-12)) * SATS_PER_BTC) : (valor / Math.max(Number(paraInvest.price) || 0, 1e-12))) : null;
      yieldsLog.push({ id: 'imv' + (Date.now() + 1) + Math.random().toString(36).slice(2, 7), targetType: 'invest', targetId: paraInvest.id, kind: 'aporte', date, dateEnd: date, units, price: paraInvest.price || null, amount: valor, desc: `Transferência de ${deName}${extraDesc}` });
      if (isCrypto) syncDerivedCryptoValue(paraInvest, paraInvest.price);
      else { paraInvest.value = investmentValue(paraInvest) + valor; syncDerivedInvestmentValue(paraInvest); }
    }

    try {
      await persistAll();
      window.logEvent('INFO', 'Transferência', 'Transferência universal', 'Transferência registrada.', { 
        valor: valor, 
        de: deName, 
        para: paraName,
        deTipo: deId?.startsWith('invest-') ? 'invest' : deId?.startsWith('pocket-') ? 'pocket' : 'banco',
        paraTipo: paraId?.startsWith('invest-') ? 'invest' : paraId?.startsWith('pocket-') ? 'pocket' : 'banco',
        deId: deId,
        paraId: paraId,
        desc: document.getElementById('tDesc')?.value || ''
      });
      if (window.recordAuditEvent) {
        window.recordAuditEvent({
          entityType: 'transfer',
          entityId: 't' + Date.now(),
          action: 'Transferência universal',
          result: 'Sucesso',
          details: { valor, de: deName, para: paraName, deTipo: deId?.startsWith('invest-') ? 'invest' : deId?.startsWith('pocket-') ? 'pocket' : 'banco', paraTipo: paraId?.startsWith('invest-') ? 'invest' : paraId?.startsWith('pocket-') ? 'pocket' : 'banco', desc: document.getElementById('tDesc')?.value || '' }
        });
      }
    } catch (err) { console.error(err); }
    populateFilterControls();
    setMoneyInput('tValor', 0);
    document.getElementById('tDesc').value = '';
    closeAllPanels();
    /* Comprovante no chat: mesmo task do closeAllPanels, ANTES do
       microtask do observador que libera o anexo (a proposta passa a
       "confirmed" e o release a preserva). Só age se há proposta de
       transferência pendente — o fluxo manual não tem nenhuma. */
    window.dispatchEvent(new Event('lc-transfer-saved'));
    render();
  };

  let pastePreviewInProgress = false;
  document.getElementById('btnReadClipboard').onclick = async () => {
    const area = document.getElementById('pasteArea');
    if (!navigator.clipboard?.readText) { setPasteStatus('O navegador não liberou a leitura automática. Cole manualmente no campo acima.'); area.focus(); return; }
    try {
      setPasteStatus('Lendo a área de transferência…');
      const text = await navigator.clipboard.readText();
      if (!text.trim()) { setPasteStatus('A área de transferência está vazia. Cole o texto manualmente no campo acima.'); area.focus(); return; }
      area.value = text;
      setPasteStatus(`${text.trim().length.toLocaleString('pt-BR')} caracteres lidos. Revise e gere a prévia quando estiver pronto.`);
    } catch (error) {
      console.warn('Clipboard não disponível:', error);
      setPasteStatus('Permissão não concedida. Você pode colar manualmente no campo acima.');
      area.focus();
    }
  };
  document.getElementById('pasteArea').addEventListener('input', event => {
    const chars = event.target.value.trim().length;
    if (chars) setPasteStatus(`${chars.toLocaleString('pt-BR')} caracteres prontos para análise. Nenhum lançamento será criado antes da confirmação.`);
  });
  document.getElementById('btnProcessPaste').onclick = () => {
    if (pastePreviewInProgress) return;
    const txt = document.getElementById('pasteArea').value;
    if(!txt.trim()){ alert('Cole algum texto primeiro.'); return; }
    pastePreviewInProgress = true;
    const button = document.getElementById('btnProcessPaste');
    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = 'Gerando prévia…';
    try {
      if (parseImportedText(txt, 'Texto colado')) {
        document.getElementById('pasteArea').value = '';
        setPasteStatus('Prévia criada. Confira os lançamentos antes de confirmar.');
      }
    } finally {
      pastePreviewInProgress = false;
      button.disabled = false;
      button.textContent = originalLabel;
    }
  };
  document.getElementById('btnCancelPaste').onclick = () => closeAllPanels();
  document.getElementById('btnImportBackupTrigger').onclick = () => document.getElementById('fileBackupImport').click();
  let restoringBackup = false;
  document.getElementById('fileBackupImport').onchange = (ev) => {
    const file = ev.target.files[0];
    if (!file || restoringBackup) return;
    const confirmed = confirm('Restaurar este backup substituirá os dados financeiros atuais pelos dados do arquivo. Deseja continuar?');
    if (!confirmed) { ev.target.value = ''; return; }
    restoringBackup = true;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const payload = JSON.parse(e.target.result);
        if (!isValidBackupPayload(payload)) {
          alert('Arquivo de backup inválido ou incompatível com esta versão.');
          return;
        }
        const data = extractBackupData(payload);
        const { data: clean, dropped } = sanitizeBackupData(data);
        const totalDropped = Object.values(dropped).reduce((a, b) => a + b, 0);
        if (totalDropped > 0) {
          const detail = Object.entries(dropped).filter(([, n]) => n > 0).map(([k, n]) => `${n} em "${k}"`).join(', ');
          const proceed = confirm(`${totalDropped} registro(s) do backup estavam incompletos ou inválidos e serão ignorados (${detail}). Deseja continuar mesmo assim com o restante do backup?`);
          if (!proceed) { return; }
        }
        banks = clean.banks.filter(bk => bk.id !== 'geral' && String(bk.name || '').toLowerCase() !== 'geral');
        categories = clean.categories;
        entries = clean.entries;
        investments = sortDisplayOrder(clean.investments);
        pockets = sortDisplayOrder(clean.pockets);
        ensureDisplayOrder(investments);
        ensureDisplayOrder(pockets);
        yieldsLog = clean.yieldsLog;
        recurringBills = clean.recurringBills || [];
        budgets = clean.budgets || [];
        goals = clean.goals || [];
        invoiceLaunches = clean.invoiceLaunches || [];
        receivables = clean.receivables || [];
        normalizeGoals();
        cards = clean.cards || [];
        purchases = clean.purchases || [];
        if (clean.featureSettings) { featureSettings = normalizeFeatureSettings(clean.featureSettings); persistFeatureSettings(); }
        normalizePockets();
        await persistNow();
        populateFilterControls(true);
        render();
        alert(`Backup restaurado com sucesso! Versão ${payload.schemaVersion || 'antiga'}.`);
      } catch(err) {
        console.error('Falha ao restaurar backup:', err);
        alert('Não foi possível restaurar o backup. Verifique se o arquivo é um JSON válido do Livro-Caixa.');
      } finally {
        restoringBackup = false;
        ev.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  document.getElementById('btnExport').onclick = () => {
    const activeEntries = getExportEntries();
    const meta = getExportMeta(activeEntries);
    const pocketsBlock = getPocketsExportBlock(meta.dateStart, meta.dateEnd);
    const investBlock = getInvestmentsExportBlock(meta.dateStart, meta.dateEnd);
    const hasAnything = activeEntries.length > 0 || pocketsBlock.length > 0 || investBlock.length > 0;
    if (!hasAnything) { showToast('Não há dados para exportar nos filtros/período atuais.', 'warning'); return; }
    renderExportPreview(); openModal('panelExportFormat');
  };

  document.getElementById('btnExportBackup')?.addEventListener('click', () => {
    exportBackup();
    window.logEvent('INFO', 'Backup', 'Exportar backup', 'Backup exportado para download.', { 
      lancamentos: getExportEntries().length,
      caixinhas: getPocketsExportBlock(getExportMeta(getExportEntries()).dateStart, getExportMeta(getExportEntries()).dateEnd).length,
      investimentos: getInvestmentsExportBlock(getExportMeta(getExportEntries()).dateStart, getExportMeta(getExportEntries()).dateEnd).length,
      periodo: `${getExportMeta(getExportEntries()).dateStart} a ${getExportMeta(getExportEntries()).dateEnd}`
    });
  });
  document.getElementById('btnExportFormatPdf').onclick = () => { closeAllPanels(); exportExtractPdf(); window.logEvent('INFO', 'Exportação', 'Exportar PDF', 'Extrato PDF exportado.', { 
    lancamentos: getExportEntries().length,
    periodo: `${getExportMeta(getExportEntries()).dateStart} a ${getExportMeta(getExportEntries()).dateEnd}`
  }); };
  document.getElementById('btnExportFormatXlsx').onclick = () => { closeAllPanels(); exportExtractXlsx(); window.logEvent('INFO', 'Exportação', 'Exportar Excel', 'Extrato Excel exportado.', { 
    lancamentos: getExportEntries().length,
    periodo: `${getExportMeta(getExportEntries()).dateStart} a ${getExportMeta(getExportEntries()).dateEnd}`
  }); };
  document.getElementById('btnExportFormatDocx').onclick = () => { closeAllPanels(); exportExtractDocx(); window.logEvent('INFO', 'Exportação', 'Exportar Word', 'Extrato Word exportado.', { 
    lancamentos: getExportEntries().length,
    periodo: `${getExportMeta(getExportEntries()).dateStart} a ${getExportMeta(getExportEntries()).dateEnd}`
  }); };

  const PDF_IMPORT_MAX_BYTES = 12 * 1024 * 1024;
  const PDF_IMPORT_MAX_PAGES = 80;
  let pdfImportInProgress = false;
  document.getElementById('btnImportTrigger').onclick = () => document.getElementById('fileImport').click();

  document.getElementById('fileImport').onchange = async (ev) => {
    const file = ev.target.files[0];
    if (!file || pdfImportInProgress) return;
    const looksLikePdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    const looksLikeDocx = file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || /\.docx$/i.test(file.name || '');
    if (!looksLikePdf && !looksLikeDocx) { alert('Selecione um arquivo PDF ou DOCX válido.'); ev.target.value = ''; return; }
    if (file.size > PDF_IMPORT_MAX_BYTES) { alert('O arquivo excede o limite de 12 MB. Use um arquivo menor ou cole o texto do extrato.'); ev.target.value = ''; return; }
    if (looksLikeDocx) {
      if (typeof mammoth === 'undefined') { alert('A biblioteca de leitura de DOCX ainda está carregando.'); ev.target.value = ''; return; }
      pdfImportInProgress = true;
      const trigger = document.getElementById('btnImportTrigger');
      trigger.disabled = true;
      const label = trigger.querySelector('span:last-child');
      const originalLabel = label?.textContent || 'Importar PDF/DOCX';
      if (label) label.textContent = 'Lendo DOCX…';
      try {
        const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        if (!result.value.trim()) throw new Error('Não encontrei texto no DOCX.');
        parseImportedText(result.value, `DOCX · ${String(file.name || 'fechamento').slice(0, 80)}`);
      } catch (err) {
        console.error(err);
        alert(err?.message || 'Não foi possível ler o arquivo DOCX.');
      } finally {
        pdfImportInProgress = false;
        trigger.disabled = false;
        if (label) label.textContent = originalLabel;
        ev.target.value = '';
      }
      return;
    }
    if (typeof pdfjsLib === 'undefined') { alert('A biblioteca de leitura de PDF ainda está carregando.'); ev.target.value = ''; return; }
    pdfImportInProgress = true;
    const trigger = document.getElementById('btnImportTrigger');
    trigger.disabled = true;
    const originalLabel = trigger.querySelector('span:last-child')?.textContent || 'Importar PDF';
    const label = trigger.querySelector('span:last-child');
    if (label) label.textContent = 'Lendo PDF…';
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    try {
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      if (pdf.numPages > PDF_IMPORT_MAX_PAGES) throw new Error('O PDF possui muitas páginas para esta importação.');
      const pages = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const content = await (await pdf.getPage(i)).getTextContent();
        const pageText = extractPdfPageLines(content);
        if (pageText) pages.push(pageText);
      }
      const fullText = pages.join('\n');
      if (!fullText.trim()) throw new Error('Não encontrei texto selecionável neste PDF.');
      parseImportedText(fullText, `PDF · ${String(file.name || 'extrato').slice(0, 80)}`);
      document.getElementById('fileImportInput').value = '';
      renderImportReview();
    } catch (err) {
      console.error(err);
      alert(err?.message || 'Não consegui ler esse PDF. Tente usar "Colar Texto".');
    } finally {
      ev.target.value = '';
      pdfImportInProgress = false;
      trigger.disabled = false;
      if (label) label.textContent = originalLabel;
    }
  };
  IMPORT_MAX_TEXT_LENGTH = 120000;
  IMPORT_MAX_ROWS = 250;


  // Bulk action handlers
  document.getElementById('importRemoveDuplicates')?.addEventListener('click', () => {
    pendingImport = pendingImport.filter(row => !row.duplicate);
    renderImportReview();
  });
  document.getElementById('importRemoveInvalid')?.addEventListener('click', () => {
    pendingImport = pendingImport.filter(row => row.valid);
    renderImportReview();
  });

  // Keyboard shortcuts for panelImport
  const panelImport = document.getElementById('panelImport');
  if (panelImport && !panelImport.dataset.keyHandlerAttached) {
    panelImport.dataset.keyHandlerAttached = 'true';
    panelImport.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.target.matches('input, select, textarea')) {
        e.preventDefault();
        const confirm = document.getElementById('importConfirm');
        if (confirm && !confirm.disabled) confirm.click();
      }
      if (e.key === 'Escape') {
        document.getElementById('importCancel')?.click();
      }
    });
  }

  window.updateImportRow = function(index, field, value) {
    const row = pendingImport[index];
    if (!row) return;
    row[field] = field === 'amount' ? Number.parseFloat(value) : value;
    renderImportReview();
  };
  window.removeImportRow = function(i) { pendingImport.splice(i, 1); renderImportReview(); };

  document.getElementById('importConfirm').onclick = () => {
    refreshImportFlags();
    const rowsToSave = pendingImport.filter(row => row.valid && !row.duplicate).map(({ source, valid, duplicate, rawBank, rawCategory, matchStatus, balance, ...row }) => row);
    if (!rowsToSave.length) { alert('Não há lançamentos válidos e inéditos para confirmar.'); return; }
    rowsToSave.forEach(row => entries.push({ id: 'e' + Date.now() + Math.random().toString(36).slice(2, 7), ...row }));
    saveEntries();
    const inCount = rowsToSave.filter(r => r.type === 'in').length;
    const outCount = rowsToSave.filter(r => r.type === 'out').length;
    const totalIn = rowsToSave.filter(r => r.type === 'in').reduce((s, r) => s + Number(r.amount || 0), 0);
    const totalOut = rowsToSave.filter(r => r.type === 'out').reduce((s, r) => s + Number(r.amount || 0), 0);
    window.logEvent('INFO', 'Importação', 'Importar lançamentos', `${rowsToSave.length} lançamento(ões) importado(s).`, { 
      count: rowsToSave.length, 
      entradas: inCount, 
      saidas: outCount, 
      totalEntradas: totalIn, 
      totalSaidas: totalOut,
      fonte: pendingImportSource,
      duplicatasIgnoradas: pendingImport.filter(r => r.duplicate).length,
      invalidosIgnorados: pendingImport.filter(r => !r.valid).length
    });
    if (window.recordAuditEvent) {
      window.recordAuditEvent({
        entityType: 'import',
        entityId: 'imp' + Date.now(),
        action: 'Importar lançamentos',
        result: 'Sucesso',
        details: { count: rowsToSave.length, entradas: inCount, saidas: outCount, totalEntradas: totalIn, totalSaidas: totalOut, fonte: pendingImportSource }
      });
    }
    pendingImport = []; pendingImportSource = '';
    populateFilterControls();
    closeAllPanels();
    render();
  };

  document.getElementById('importCancel').onclick = () => { pendingImport = []; pendingImportSource = ''; closeAllPanels(); };

  document.getElementById('todayLabel').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

  // Auth handlers — só ligam se o formulário de login existir no DOM
  (function bindAuthHandlers() {
    const authToggleLink = document.getElementById('authToggleLink');
    const authSubmit = document.getElementById('authSubmit');
    const authPassToggle = document.getElementById('authPassToggle');
    const authGoogle = document.getElementById('authGoogle');
    const authForgotPassword = document.getElementById('authForgotPassword');

    // Se NENHUM elemento de auth existir, a tela de login foi removida
    const authElementsExist = authToggleLink || authSubmit || authPassToggle || authGoogle || authForgotPassword;
    if (!authElementsExist) {
      return; // tela de login antiga removida / ainda não montada
    }

    // Login com e-mail/senha via formulário nativo (melhora heurística do gerenciador de senhas)
    const authForm = document.getElementById('authForm');
    if (authForm) {
      authForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailEl = document.getElementById('authEmail');
        const passEl = document.getElementById('authPass');
        const email = emailEl ? emailEl.value.trim() : '';
        const pass = passEl ? passEl.value : '';
        if (!email || !pass) { setAuthError('Preencha e-mail e senha.'); return; }
        setAuthError('');
        const action = isSignupMode
          ? auth.createUserWithEmailAndPassword(email, pass)
          : auth.signInWithEmailAndPassword(email, pass);
        const operacao = window.beginLogOperation('Autenticação', 'Login com e-mail');
        action.then(() => {
          // autenticação concluída com sucesso
          window.logEvent('INFO', 'Autenticação', 'Login com e-mail', 'Usuário autenticado com sucesso.', null, window.operationDuration(operacao));
        }).catch(err => {
          setAuthError(translateAuthError(err.code));
          window.logEvent('ERROR', 'Autenticação', 'Falha no login com e-mail', err.message || String(err), null, window.operationDuration(operacao));
        });
      });
    }

    // Alternar modo de signup (se o link de toggle existir)
    if (authToggleLink) {
      authToggleLink.onclick = () => {
        isSignupMode = !isSignupMode;
        const authTitle = document.getElementById('authTitle');
        const authSubmitBtn = document.getElementById('authSubmit');
        const authToggleWrap = document.getElementById('authToggleWrap');
        const authPassInput = document.getElementById('authPass');
        if (authTitle) authTitle.textContent = isSignupMode ? 'Criar conta' : 'Bem Vindo de volta';
        if (authSubmitBtn) authSubmitBtn.textContent = isSignupMode ? 'Criar conta' : 'Entrar';
        if (authPassInput) authPassInput.setAttribute('autocomplete', isSignupMode ? 'new-password' : 'current-password');
        if (authToggleWrap) {
          authToggleWrap.innerHTML = isSignupMode
            ? 'Já tem conta? <a id="authToggleLinkAlt">Entrar</a>'
            : 'Não tem conta? <a id="authToggleLinkAlt">Criar conta</a>';
          const authToggleLinkAltEl = document.getElementById('authToggleLinkAlt');
          if (authToggleLinkAltEl) authToggleLinkAltEl.onclick = authToggleLink.onclick;
        }
        setAuthError('');
      };
    }

    // Mostrar/esconder senha (se o toggle existir)
    if (authPassToggle) {
      authPassToggle.onclick = () => {
        const input = document.getElementById('authPass');
        const btn = document.getElementById('authPassToggle');
        const eyeOpen = document.getElementById('eyeOpen');
        const eyeClosed = document.getElementById('eyeClosed');
        if (!input || !btn) return;
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        if (eyeOpen) eyeOpen.style.display = showing ? 'block' : 'none';
        if (eyeClosed) eyeClosed.style.display = showing ? 'none' : 'block';
        btn.setAttribute('aria-label', showing ? 'Mostrar senha' : 'Ocultar senha');
      };
    }

    // Recuperar senha via e-mail (se o link de recuperação existir)
    if (authForgotPassword) {
      authForgotPassword.onclick = () => {
        const emailEl = document.getElementById('authEmail');
        const email = emailEl ? emailEl.value.trim() : '';

        if (!email) {
          setAuthError('Informe seu e-mail para recuperar a senha.');
          if (emailEl) emailEl.focus();
          return;
        }

        setAuthError('');
        const operacaoForgot = window.beginLogOperation('Autenticação', 'Recuperação de senha');
        auth.sendPasswordResetEmail(email)
          .then(() => {
            setAuthError('Enviamos um link de recuperação para seu e-mail.', true);
            window.logEvent('INFO', 'Autenticação', 'Recuperação de senha', 'E-mail de recuperação enviado.', null, window.operationDuration(operacaoForgot));
          })
          .catch(err => {
            setAuthError(translateAuthError(err.code));
            window.logEvent('ERROR', 'Autenticação', 'Falha na recuperação de senha', err.code || 'unknown', null, window.operationDuration(operacaoForgot));
          });
      };
    }

    // Login com Google (se o botão de Google existir)
    if (authGoogle) {
      authGoogle.onclick = () => {
        setAuthError('');
        const provider = new firebase.auth.GoogleAuthProvider();
        const operacaoGoogle = window.beginLogOperation('Autenticação', 'Login com Google');
        auth.signInWithPopup(provider)
          .then(() => {
            // autenticação Google concluída com sucesso
            window.logEvent('INFO', 'Autenticação', 'Login com Google', 'Usuário autenticado via Google.', null, window.operationDuration(operacaoGoogle));
          })
          .catch(err => {
            setAuthError(translateAuthError(err.code));
            window.logEvent('ERROR', 'Autenticação', 'Falha no login com Google', err.message || String(err), null, window.operationDuration(operacaoGoogle));
          });
      };
    }
  })();

  document.getElementById('fabAdd').onclick = () => {
    const activeTab = document.body.dataset.tab || currentTab;
    if (activeTab === 'dashboard') {
      openModal('panelAiChat');
      return;
    }
    if (activeTab === 'bills') openBillModal();
    else if (activeTab === 'receivables') openReceivableModal();
    else if (activeTab === 'invest') openNewInvestModal();
    else if (activeTab === 'pockets') openNewPocketModal();
    else if (activeTab === 'cards') openNewCardModal();
    else if (activeTab === 'goals') openNewGoalModal();
    else openNewEntryModal();
  };

  /* Inicial (mudanças de aba já atualizam via switchTabOriginal) */
  if (typeof updateFabAriaLabel === 'function') updateFabAriaLabel(document.body.dataset.tab || currentTab);

  initMoneyMasks();
  markSingleActionButtons();
});
