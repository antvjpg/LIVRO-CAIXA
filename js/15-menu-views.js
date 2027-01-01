/* LIVRO-CAIXA · js/15-menu-views.js — subviews do Menu/gestão (extraído de 99-init.js). */
(function () {
  const LAST_MANAGEMENT_PAGE_KEY = 'livrocaixa_last_management_page';
  const state = {
    refs: null,
    activeMenuSubview: null,
    activeProfileEntry: null,
    managementReturnToEntry: false,
  };

  function refs() { return state.refs || {}; }
  function menuSubviews() { return refs().menuSubviews || []; }
  function managementPanels() { return refs().managementPanels || []; }

  function initMenuNav(nextRefs) {
    state.refs = nextRefs || {};
  }

  function setMenuSubview(target = null, opts = {}) {
    const r = refs();
    menuSubviews().forEach(view => { view.hidden = view !== target; });
    if (r.menuMainContent) r.menuMainContent.hidden = !!target;
    document.body.classList.toggle('menu-account-open', !!target && opts.kind !== 'management');
    document.body.classList.toggle('menu-management-open', !!target && opts.kind === 'management');
    state.activeMenuSubview = target || null;
    if (typeof persistLastProfileSection === 'function') persistLastProfileSection('');
    try { sessionStorage.removeItem(LAST_MANAGEMENT_PAGE_KEY); } catch (e) {}
    if (opts.persist === 'profile' && typeof persistLastProfileSection === 'function') persistLastProfileSection(opts.section || '');
    else if (opts.persist === 'management' && opts.id) {
      try { sessionStorage.setItem(LAST_MANAGEMENT_PAGE_KEY, opts.id); } catch (e) {}
    }
    if (opts.scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeMenuSubview() {
    state.activeProfileEntry?.setAttribute('aria-expanded', 'false');
    state.activeProfileEntry = null;
    setMenuSubview(null, { scroll: true });
  }

  function closeManagementPage(opts = {}) {
    state.managementReturnToEntry = false;
    if (state.activeMenuSubview && managementPanels().includes(state.activeMenuSubview)) {
      let kept = null;
      if (opts.keepPersisted) { try { kept = sessionStorage.getItem(LAST_MANAGEMENT_PAGE_KEY); } catch (e) {} }
      closeMenuSubview();
      if (kept) { try { sessionStorage.setItem(LAST_MANAGEMENT_PAGE_KEY, kept); } catch (e) {} }
    } else if (!opts.keepPersisted) { try { sessionStorage.removeItem(LAST_MANAGEMENT_PAGE_KEY); } catch (e) {} }
  }

  function openManagementPage(id, options = {}) {
    const panel = document.getElementById(id);
    const r = refs();
    if (!panel || !r.profileHost) return;
    if (options.returnToEntry && typeof window.closeAllPanels === 'function') window.closeAllPanels();
    if ((document.body.dataset.tab || (typeof currentTab !== 'undefined' ? currentTab : '')) !== 'menu') window.switchTab('menu');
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
    state.managementReturnToEntry = !!options.returnToEntry;
  }

  function openMenuProfile(section = 'account', entry = null) {
    const r = refs();
    if (!r.menuMainContent) return;
    const map = r.profileViewBySection || {};
    const selected = map[section] ? section : 'account';
    const target = map[selected];
    if (typeof window.switchTab === 'function') window.switchTab('menu');
    setMenuSubview(target, { kind: 'profile', persist: 'profile', section: selected, scroll: true });
    state.activeProfileEntry = entry || null;
    state.activeProfileEntry?.setAttribute('aria-expanded', 'true');
    if (typeof window.renderProfile === 'function') window.renderProfile();
    (r.profileBacks?.get(target))?.focus({ preventScroll: true });
  }
  function closeMenuProfile(restoreFocus = false) {
    const r = refs();
    if (!r.menuMainContent) return;
    const focused = state.activeProfileEntry;
    closeMenuSubview();
    if (restoreFocus) focused?.focus({ preventScroll: true });
  }
  function openMenuLog() {
    const r = refs();
    if (!r.menuLogView || !r.menuMainContent) return;
    if (typeof window.switchTab === 'function') window.switchTab('menu');
    setMenuSubview(r.menuLogView, { kind: 'profile', scroll: true });
    r.menuLogBack?.focus({ preventScroll: true });
  }
  function restoreMenuState() {
    try {
      const savedProfile = (typeof getLastProfileSection === 'function') ? getLastProfileSection() : '';
      if (savedProfile && (document.body.dataset.tab || (typeof currentTab !== 'undefined' ? currentTab : '')) === 'menu') {
        openMenuProfile(savedProfile);
      }
    } catch (e) {}
    try {
      const savedMgmt = sessionStorage.getItem(LAST_MANAGEMENT_PAGE_KEY);
      if (savedMgmt && (document.body.dataset.tab || (typeof currentTab !== 'undefined' ? currentTab : '')) === 'menu') {
        openManagementPage(savedMgmt);
      }
    } catch (e) {}
  }

  function initMenuProfileUI() {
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
    const menuLogBack = menuLogView?.querySelector('[data-log-back]');
    const profileBacks = new Map();
    const menuSubviews = [...profileViews, menuLogView, menuLabsView, ...managementPanels].filter(Boolean);

    managementPanels.forEach(panel => {
      panel.hidden = true;
      profileHost?.appendChild(panel);
      panel.querySelector('.modal-close')?.remove();
    });
    if (menuLogView && profileHost) { menuLogView.classList.remove('panel'); menuLogView.hidden = true; profileHost.appendChild(menuLogView); }
    if (menuLabsView && profileHost) { menuLabsView.classList.remove('panel'); menuLabsView.hidden = true; profileHost.appendChild(menuLabsView); }
    profileViews.forEach(view => {
      if (!profileHost) return;
      profileHost.appendChild(view);
      view.setAttribute('role', 'region');
      view.hidden = true;
    });

    initMenuNav({ menuSubviews, managementPanels, menuMainContent, profileHost, profileViewBySection, profileBacks, menuLogView, menuLabsView, menuLogBack, menuLabsBack });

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

    return state;
  }

  window.menuNav = { state, init: initMenuNav, initMenuProfileUI, setMenuSubview, closeMenuSubview, closeManagementPage, openManagementPage, openMenuProfile, closeMenuProfile, openMenuLog, restoreMenuState, LAST_MANAGEMENT_PAGE_KEY };
  window.setMenuSubview = setMenuSubview;
  window.closeMenuSubview = closeMenuSubview;
  window.openManagementPage = openManagementPage;
  window.closeManagementPage = closeManagementPage;
  window.openMenuProfile = openMenuProfile;
  window.closeMenuProfile = closeMenuProfile;
  window.openMenuLog = openMenuLog;
})();
