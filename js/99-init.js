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

// Atualizar interface de Proteção Local após featuresettings estar inicializado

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


  if (typeof initSingleActionGuard === 'function') initSingleActionGuard();
  // Tema/UI de aparência: extraído para js/14-theme.js (initThemeUI)
  if (typeof initThemeUI === 'function') initThemeUI();

  // ESC/back nav: extraído para js/15-nav.js (initBackNav)
  if (typeof initBackNav === 'function') initBackNav();
  /* LAST_TAB_STORAGE_KEY/TAB_NAMES: fonte canônica em js/15-nav.js */
  PATRIMONY_SPARK_STORAGE_KEY = 'livro-caixa-patrimony-spark';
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
  /* INVEST_TOTAL_*_KEY são `const` globais em js/18-views.js (mesmo valor).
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
  // activity/lock listeners movidos para js/12-auth.js (initPinUI)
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
  if (typeof initDashboardUI === 'function') initDashboardUI();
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

  // PIN/proteção local: movido para js/12-auth.js (initPinUI/openPinSetupModal/updateProtectionLocalUI)
  // reconciliação: estado movido para js/22-profile.js
  if (typeof initPinUI === 'function') initPinUI();


  document.getElementById('profileAppVersion') && (document.getElementById('profileAppVersion').textContent = APP_VERSION_LABEL);


  // Perfil/avatar/prefs/projeção/ciclo: extraído para js/22-profile.js (initProfilePrefsUI)
  if (typeof initProfilePrefsUI === 'function') initProfilePrefsUI();

  // PIN unlock/logout/visibility: extraído para js/12-auth.js (initPinUI)
  document.getElementById('btnNewBudget')?.addEventListener('click', () => { if (typeof window.openBudgetForm === 'function') window.openBudgetForm(); });
  document.getElementById('btnAddBudget')?.addEventListener('click', () => { if (typeof window.addBudgetLimit === 'function') window.addBudgetLimit(); });
  // reconciliação: extraído para js/22-profile.js (initReconciliationUI)
  if (typeof initReconciliationUI === 'function') initReconciliationUI();
  if (typeof initSearchNotifUI === 'function') initSearchNotifUI();
  // drawer actions: extraídos para js/15-nav.js (initTabNav)
  /* Menu profile back/restore/search: extraídos para js/15-menu.js (initMenuProfileUI) */
  window.menuNav?.restoreMenuState?.();
  if (typeof initFilterUI === 'function') initFilterUI();

  // deleteEntry/deleteBank/deleteCategory: movidos para js/33-forms.js
  // deleteInvest/deletePocket: movidos para js/29-moves.js
  // editPocket: movido para js/33-forms.js
  // openInvestmentMovementModal + wiring mov: extraído para js/29-moves.js

  // editYield/deleteYield: extraídos para js/29-moves.js

  // openNewEntryModal: extraído para js/33-forms.js

  // openEntryDetails/deleteEntryFromDetails/openEntryHistory: extraídos para js/33-forms.js

  // editEntry: extraído para js/33-forms.js

  // editBank: extraído para js/33-forms.js

  // editInvest: extraído para js/33-forms.js

  // closeAllPanels: extraído para js/18-views.js

  // applyCustomPeriod: extraído para js/20-dashboard.js

  // modalOverlay click global: extraído para js/18-views.js
  // bills nav/init/markBillPaid/billSalvar + receivables wiring: extraídos para js/25-bills.js
  // wiring bills/share/export: extraído para js/25-bills.js
  // receipt reader state/handler: extraído para js/26-receipts.js
  // purchaseCalcMode/listeners de compra: extraídos para js/27-cards.js
  // recordInvoicePayment/shareInvoiceTitular + handlers de cartão/compra: extraídos para js/27-cards.js

  // openCategoryForm: extraído para js/33-forms.js

  // btnCategoria/btnNewCategory: extraído para js/33-forms.js

  // btnTransferencia/btnPasteTrigger/iUnidades+iCotacao+iValorSimples: extraídos para js/33-forms.js

  // iSalvar: extraído para js/33-forms.js

  // billSalvar: extraído para js/25-bills.js
  // pInicial/pSalvar (caixinha): extraído para js/33-forms.js

  // imSalvar/openCryptoReconcileModal (reconciliação cripto): extraído para js/29-moves.js

  // Conciliação de caixinha: extraída para js/29-moves.js (cluster coerente de movimentos/caixinha).

  // pmSalvar (movimento caixinha): extraído para js/29-moves.js
  pendingPricePoint = null;


  // btnFetchPrice: extraído para js/33-forms.js
  // sleep/QUOTE_STALE_MS/btnUpdateAllPrices: extraídos para js/29-moves.js

  // bSalvar: extraído para js/33-forms.js

  // cSalvar: extraído para js/33-forms.js

  // editCategory: extraído para js/33-forms.js

  // ===== Feature 3 — Subcategorias dentro de uma categoria principal =====
  // subcategorias: extraído para js/33-forms.js
// transfer receipt state/wiring: movido para js/30-transfer.js
// tSalvar (transferência): movido para js/30-transfer.js

  // handlers paste/import/export/backup: movidos para js/31-io.js (initIOHandlers)

  document.getElementById('todayLabel').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

  // Auth handlers: extraídos para js/32-auth-ui.js (initAuthHandlers)
  if (typeof initAuthHandlers === 'function') initAuthHandlers();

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
