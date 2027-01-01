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
  /* Menu/profile bootstrap (refs + back buttons + restore): extraído para js/15-menu.js */
  const menuNavState = window.menuNav?.initMenuProfileUI?.() || (window.menuNav?.state || {});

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
  // estado global/coleções/flags de edição: defaults canônicos em js/10-state.js
  // formatadores/datas/constantes base: definidos canonicamente em js/10-state.js / js/11-domain.js / js/12-auth.js / js/13-backup.js
  const FONT_STORAGE_KEY = 'livrocaixa_display_font';
  const DISPLAY_FONTS = ['plus-jakarta', 'inter', 'roboto', 'open-sans', 'space-grotesk', 'manrope', 'outfit', 'sora'];
  const savedFont = localStorage.getItem(FONT_STORAGE_KEY);
  if (savedFont && DISPLAY_FONTS.includes(savedFont)) document.body.dataset.font = savedFont;


  if (typeof initSingleActionGuard === 'function') initSingleActionGuard();
  // Tema/UI de aparência: extraído para js/14-theme.js (initThemeUI)
  if (typeof initThemeUI === 'function') initThemeUI();

  // ESC/back nav: extraído para js/15-nav.js (initBackNav)
  if (typeof initBackNav === 'function') initBackNav();
  /* LAST_TAB_STORAGE_KEY/TAB_NAMES: fonte canônica em js/15-nav.js */
  // PATRIMONY_SPARK_STORAGE_KEY: default canônico em js/18-views.js
  patrimonySparkVisible = localStorage.getItem(PATRIMONY_SPARK_STORAGE_KEY) !== '0';
  currentTab = 'inicio';
  lastTabRestored = false;

  try { document.body.dataset.tab = currentTab; } catch (e) {}
  /* sessionStorage (e não localStorage): a aba vale só durante a sessão —
     sobrevive a F5/atualização, mas some ao fechar o app (volta no Livro-Caixa). */
  try { localStorage.removeItem(LAST_TAB_STORAGE_KEY); } catch (e) {}
  /* Exportado: o patch de Metas (scripts externos) roda FORA deste closure do
     DOMContentLoaded e precisa salvar a aba 'goals' pelo guard typeof. */
  window.persistLastTab = persistLastTab;

  if (typeof initPeriodBarUI === 'function') initPeriodBarUI();
  else if (typeof bindPeriodPickerUI === 'function') bindPeriodPickerUI();

  /* [JS 09] EVENTOS / INTERAÇÕES / MODAIS — nav principal extraído para js/15-nav.js */
  if (typeof initTabNav === 'function') initTabNav();
  // COLLECTIONS/lastSynced/realtimeUnsubscribers: defaults canônicos em js/16-sync-ui.js
  // VIEW_PERIOD_KEY/viewPeriod: defaults canônicos em js/15-nav.js
  /* INVEST_TOTAL_*_KEY são `const` globais em js/18-views.js (mesmo valor). */
  // investTotalViewMode/CATEGORY_*/categoryColorMap/normalizeTextKey/EMOJI_CATALOG/emojiFloatPending: defaults canônicos em js/18-views.js

  initCategoryEmojiPicker();
  updateNavIndicator(currentTab);
  // SATS_PER_BTC: default canônico em js/11-domain.js
  // updateInvestFormLayout: movido para js/33-forms.js
  // priceChartInstances/unitsWarningLogged/activeFilterChoice/filterChoiceSearchTerm/financialIndicators*: defaults canônicos em js/18-views.js


  if (typeof initViewsListeners === 'function') initViewsListeners();

  pinUnlocked = false;
  lastPinActivity = {};
  // activity/lock listeners movidos para js/12-auth.js (initPinUI)
  loadFeatureSettings();
  loadViewPeriod();
  setupPushForegroundHandler();
  initGoalsForm();

  // Dashboard defaults/estado: definidos canonicamente em js/20-dashboard.js
  if (typeof initDashboardUI === 'function') initDashboardUI();
  // feature autosave/budget buttons: extraídos para js/23-labs.js (initLabsUI)
  if (typeof initLabsUI === 'function') initLabsUI();
  // insights/análise/juros compostos: extraído para js/21-insights.js (initInsightsUI)
  if (typeof initInsightsUI === 'function') initInsightsUI();

  // PIN/proteção local: movido para js/12-auth.js (initPinUI/openPinSetupModal/updateProtectionLocalUI)
  // reconciliação: estado movido para js/22-profile.js
  if (typeof initPinUI === 'function') initPinUI();


  document.getElementById('profileAppVersion') && (document.getElementById('profileAppVersion').textContent = APP_VERSION_LABEL);


  // Perfil/avatar/prefs/projeção/ciclo: extraído para js/22-profile.js (initProfilePrefsUI)
  if (typeof initProfilePrefsUI === 'function') initProfilePrefsUI();
  if (typeof initReconciliationUI === 'function') initReconciliationUI();
  if (typeof initSearchNotifUI === 'function') initSearchNotifUI();
  window.menuNav?.restoreMenuState?.();
  if (typeof initFilterUI === 'function') initFilterUI();

  const todayLabelEl = document.getElementById('todayLabel');
  if (todayLabelEl) todayLabelEl.textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

  // Auth handlers: extraídos para js/32-auth-ui.js (initAuthHandlers)
  if (typeof initAuthHandlers === 'function') initAuthHandlers();

  // FAB: extraído para js/15-nav.js (initFabUI)
  if (typeof initFabUI === 'function') initFabUI();

  initMoneyMasks();
  markSingleActionButtons();
});
