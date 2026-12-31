/* LIVRO-CAIXA · js/15-tabs-nav.js — persistência de aba/sub-aba (estado de navegação). Conteúdo preservado; navegação real em 99-init.js. */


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


