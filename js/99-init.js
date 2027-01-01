/* LIVRO-CAIXA · js/99-init.js — orquestração do boot (DOMContentLoaded). */
/* [JS 10] INICIALIZAÇÃO / BOOTSTRAP */
document.addEventListener('DOMContentLoaded', () => {
  if (typeof initErrorCapture === 'function') initErrorCapture();
  window.menuNav?.initMenuProfileUI?.();
  if (typeof initAuthGuard === 'function') initAuthGuard();
  if (typeof initPwa === 'function') initPwa();

  if (typeof initFontUI === 'function') initFontUI();
  if (typeof initSingleActionGuard === 'function') initSingleActionGuard();
  if (typeof initThemeUI === 'function') initThemeUI();
  if (typeof initBackNav === 'function') initBackNav();
  if (typeof initPatrimonySparkPref === 'function') initPatrimonySparkPref();
  if (typeof initTabBoot === 'function') initTabBoot();

  if (typeof initPeriodBarUI === 'function') initPeriodBarUI();
  else if (typeof bindPeriodPickerUI === 'function') bindPeriodPickerUI();

  if (typeof initTabNav === 'function') initTabNav();

  initCategoryEmojiPicker();
  updateNavIndicator(currentTab);

  if (typeof initViewsListeners === 'function') initViewsListeners();

  // estado de PIN antes dos loads que podem consultar/travar UI
  pinUnlocked = false;
  lastPinActivity = {};
  loadFeatureSettings();
  loadViewPeriod();
  setupPushForegroundHandler();
  initGoalsForm();

  if (typeof initDashboardUI === 'function') initDashboardUI();
  if (typeof initLabsUI === 'function') initLabsUI();
  if (typeof initInsightsUI === 'function') initInsightsUI();
  if (typeof initPinUI === 'function') initPinUI();

  if (typeof initProfilePrefsUI === 'function') initProfilePrefsUI();
  if (typeof initReconciliationUI === 'function') initReconciliationUI();
  if (typeof initSearchNotifUI === 'function') initSearchNotifUI();
  window.menuNav?.restoreMenuState?.();
  if (typeof initFilterUI === 'function') initFilterUI();

  if (typeof initAuthHandlers === 'function') initAuthHandlers();
  if (typeof initFabUI === 'function') initFabUI();

  initMoneyMasks();
  markSingleActionButtons();
});
