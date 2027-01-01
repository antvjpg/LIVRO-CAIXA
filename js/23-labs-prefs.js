/* LIVRO-CAIXA · js/23-labs-prefs.js — labs, orçamento e configurações (extraído de 20-dashboard.js). */

  function renderFeatureProfile() {
    const reminders = document.getElementById('featureReminders'); if (reminders) reminders.checked = featureSettings.reminders;
    const push = document.getElementById('featurePushNotifications'); if (push) push.checked = featureSettings.pushNotifications;
    const lockOnOpen = document.getElementById('chkLockOnOpen'); if (lockOnOpen) lockOnOpen.checked = featureSettings.lockOnOpen;
    const lockGrace = document.getElementById('featureLockGrace'); if (lockGrace) lockGrace.value = featureSettings.lockGraceMinutes;
    const projection = document.getElementById('featureProjectionMonths'); if (projection) projection.value = featureSettings.projectionMonths;
    const advance = document.getElementById('featureReminderAdvanceDays'); if (advance) advance.value = featureSettings.reminderAdvanceDays;
    const ciInitial = document.getElementById('ciInitial'); if (ciInitial && !ciInitial.value) setMoneyInput('ciInitial', 1000);
    const ciMonthly = document.getElementById('ciMonthly'); if (ciMonthly && !ciMonthly.value) setMoneyInput('ciMonthly', 100);
    const ciRate = document.getElementById('ciRate'); if (ciRate && !ciRate.value) ciRate.value = '0,8';
    const ciMonths = document.getElementById('ciMonths'); if (ciMonths && !ciMonths.value) ciMonths.value = '24';
    const ciBenchmarkRate = document.getElementById('ciBenchmarkRate'); if (ciBenchmarkRate && !ciBenchmarkRate.value) ciBenchmarkRate.value = compoundRateInputValue(compoundBenchmarkRatePct('cdi'));
    const pinInput = document.getElementById('featurePin'); if (pinInput) pinInput.value = '';
    window.renderAiQuotaStatus?.();
    const bank = document.getElementById('reconcileBank'); if (bank) { const current = bank.value; bank.innerHTML = banks.map(item => `<option value="${item.id}">${escapeHTML(item.name)}</option>`).join(''); if (banks.some(item => item.id === current)) bank.value = current; }
    renderBudgetManagement();
    initMoneyMasks();
    renderReconciliationHistory();
  }
  function openFeatureProfile() {
    renderFeatureProfile();
    const menu = document.getElementById('viewMenu');
    const main = document.getElementById('menuMainContent');
    const labs = document.getElementById('viewLabs');
    if (!menu || !main || !labs) return;
    window.switchTab('menu');
    if (typeof window.setMenuSubview === 'function') window.setMenuSubview(labs, { scroll: true });
    labs.querySelector('[data-labs-back]')?.focus({ preventScroll: true });
  }

  function openBudgetForm() {
    renderBudgetManagement();
    const statusEl = document.getElementById('budgetCreateStatus');
    if (statusEl) statusEl.textContent = '';
    const amountEl = document.getElementById('budgetNewAmount');
    if (amountEl) amountEl.value = '';
    const catEl = document.getElementById('budgetNewCategory');
    if (catEl && !catEl.value && catEl.options.length > 1) catEl.selectedIndex = 0;
    if (typeof initMoneyMasks === 'function') initMoneyMasks();
    if (typeof openModal === 'function') openModal('panelBudgetForm');
  }
  window.openBudgetForm = openBudgetForm;

  function renderBudgetManagement() {
    const rows = document.getElementById('featureBudgetRows');
    if (!rows) return;
    const budgetCycle = currentFinancialCycleKey();
    const summary = document.getElementById('budgetSummaryCard');
    const select = document.getElementById('budgetNewCategory');
    const cats = Array.isArray(categories) ? [...categories] : [];
    let totalBudgeted = 0;
    let totalSpent = 0;
    let limitedCount = 0;
    let overCount = 0;
    const configured = [];
    cats.forEach(cat => {
      const budget = budgetFor(cat.id);
      const spent = budgetSpent(cat.id, budgetCycle);
      const amount = budget && budget.amount > 0 ? Number(budget.amount) || 0 : 0;
      if (amount > 0) {
        limitedCount += 1;
        totalBudgeted += amount;
        totalSpent += spent;
        if (spent > amount) overCount += 1;
        configured.push({ cat, budget, spent, amount });
      }
    });
    if (summary) {
      summary.innerHTML = `
        <div class="budget-summary-hero-main">
          <span class="label">Orçamento do ciclo</span>
          <strong>${fmt(totalBudgeted)}</strong>
          <small>${limitedCount ? `${limitedCount} categoria(s) com limite` : 'Nenhum limite definido'}</small>
        </div>
        <div class="budget-summary-hero-meta">
          <span>Gasto nas categorias com limite</span>
          <b>${fmt(totalSpent)}</b>
          <small class="${overCount ? 'negative' : ''}">${overCount ? `${overCount} acima do limite` : (limitedCount ? 'Dentro do planejado' : 'Defina limites por categoria')}</small>
        </div>`;
    }
    if (select) {
      const current = select.value;
      const available = cats.filter(cat => !(budgetFor(cat.id)?.amount > 0));
      select.innerHTML = `<option value="">Selecione uma categoria</option>` + available.map(cat => `<option value="${escapeHTML(cat.id)}">${escapeHTML(cat.name)}</option>`).join('');
      if (available.some(cat => cat.id === current)) select.value = current;
      select.disabled = !available.length;
    }
    if (!cats.length) {
      rows.innerHTML = '<div class="bank-empty-state"><strong>Nenhuma categoria encontrada</strong><span>Crie categorias para definir limites de orçamento.</span></div>';
      return;
    }
    if (!configured.length) {
      rows.innerHTML = '<div class="bank-empty-state"><strong>Nenhum orçamento configurado</strong><span>Selecione uma categoria acima para criar o primeiro limite.</span></div>';
      return;
    }
    rows.innerHTML = configured.map(({ cat, budget, spent, amount }) => {
      const pct = amount > 0 ? (spent / amount * 100) : 0;
      let statusLabel = 'Normal'; let statusClass = 'normal';
      if (pct >= 100) { statusLabel = 'Excedido'; statusClass = 'excedido'; }
      else if (pct >= 80) { statusLabel = 'Atenção'; statusClass = 'atencao'; }
      const pctLabel = amount > 0 ? `${pct.toFixed(0)}%` : '—';
      return `<div class="feature-budget-row">
        <div class="budget-row-head">
          <div class="budget-row-title-wrap">
            <label class="budget-row-title" for="budget-${escapeHTML(cat.id)}">${escapeHTML(cat.name)}</label>
            <span class="budget-row-sub">${fmt(spent)} gastos de ${fmt(amount)}</span>
          </div>
          <div class="budget-row-limit">
            <span class="budget-row-limit-label">Limite</span>
            <input type="text" data-budget-category="${escapeHTML(cat.id)}" id="budget-${escapeHTML(cat.id)}" data-money="true" placeholder="Sem limite" value="${MONEY_FORMATTER.format(amount)}">
          </div>
        </div>
        <div class="budget-row-meta">
          <span class="budget-status ${statusClass}">${statusLabel}</span>
          <span class="budget-row-pct">${pctLabel} usado</span>
        </div>
        <div class="budget-row-track-wrap">
          <div class="budget-row-track"><span class="${pct >= 100 ? 'over' : ''}" style="width:${Math.min(100,pct).toFixed(2)}%" data-real-percent="${pct.toFixed(2)}"></span></div>
        </div>
      </div>`;
    }).join('');
  }


  async function addBudgetLimit() {
    const catEl = document.getElementById('budgetNewCategory');
    const amountEl = document.getElementById('budgetNewAmount');
    const statusEl = document.getElementById('budgetCreateStatus');
    const categoryId = catEl?.value || '';
    const amount = amountEl ? readMoneyInput(amountEl) : 0;
    if (!categoryId) { if (statusEl) statusEl.textContent = 'Selecione uma categoria.'; return; }
    if (!(amount > 0)) { if (statusEl) statusEl.textContent = 'Informe um valor limite maior que zero.'; return; }
    const month = currentFinancialCycleKey();
    budgets = (Array.isArray(budgets) ? budgets : []).filter(item => !(item.categoryId === categoryId && item.month === month));
    budgets.push({ id: `bud_${categoryId}`, categoryId, month, amount, updatedAt: new Date().toISOString() });
    persistFeatureSettings();
    if (statusEl) statusEl.textContent = 'Salvando…';
    try {
      await persistAll();
      await persistProfileSettings();
      if (statusEl) statusEl.textContent = '';
      if (typeof closeAllPanels === 'function') closeAllPanels();
    } catch (err) {
      if (statusEl) statusEl.textContent = 'Erro ao sincronizar (salvo localmente)';
      return;
    }
    if (amountEl) amountEl.value = '';
    if (catEl) catEl.value = '';
    renderBudgetManagement();
    render();
  }
  window.addBudgetLimit = addBudgetLimit;

  function openBudgetModal() { renderBudgetManagement(); if (typeof initMoneyMasks === 'function') initMoneyMasks(); if (typeof window.openManagementPage === 'function') window.openManagementPage('viewBudget'); else openModal('viewBudget'); }

  function openGoalsPanel() {
  if (typeof renderGoalsList === 'function') {
    renderGoalsList();
  }

  if (typeof initMoneyMasks === 'function') {
    initMoneyMasks();
  }

  const goalsView = document.getElementById('viewGoals');

  if (goalsView && typeof window.switchTab === 'function') {
    const overlay = document.getElementById('modalOverlay');

    if (overlay) {
      overlay.classList.remove('open');
    }

    document.querySelectorAll('.panel.open').forEach(function(panel) {
      panel.classList.remove('open');
    });

    

    window.switchTab('goals');
    return;
  }
}

  async function saveFeatureSettings({ silent = false } = {}) {
    const statusEl = document.getElementById('profileSettingsStatus');
    featureSettings = normalizeFeatureSettings({ reminders: document.getElementById('featureReminders')?.checked, pushNotifications: document.getElementById('featurePushNotifications')?.checked ?? featureSettings.pushNotifications, lockOnOpen: document.getElementById('chkLockOnOpen')?.checked ?? featureSettings.lockOnOpen, lockGraceMinutes: document.getElementById('featureLockGrace')?.value ?? featureSettings.lockGraceMinutes, projectionMonths: document.getElementById('featureProjectionMonths')?.value, reminderAdvanceDays: document.getElementById('featureReminderAdvanceDays')?.value, monthlySavingsGoal: document.getElementById('featureSavingsGoalAmount')
        ? readMoneyInput(document.getElementById('featureSavingsGoalAmount'))
        : featureSettings.monthlySavingsGoal });
    budgets = budgets.filter(item => !document.getElementById(`budget-${item.categoryId}`));
    document.querySelectorAll('[data-budget-category]').forEach(input => { const amount = readMoneyInput(input); const categoryId = input.dataset.budgetCategory; if (amount > 0) budgets.push({ id: `bud_${categoryId}`, categoryId, month: currentFinancialCycleKey(), amount, updatedAt: new Date().toISOString() }); });
    persistFeatureSettings();
    if (!silent && statusEl) statusEl.textContent = 'Salvando…';
    try {
      await persistAll();
      await persistProfileSettings();
      if (!silent && statusEl) {
        statusEl.textContent = 'Salvo ✓';
        setTimeout(() => { if (statusEl.textContent === 'Salvo ✓') statusEl.textContent = ''; }, 3000);
      } else if (silent && statusEl) {
        statusEl.textContent = 'Salvo ✓';
        setTimeout(() => { if (statusEl.textContent === 'Salvo ✓') statusEl.textContent = ''; }, 2000);
      }
    } catch (err) {
      if (statusEl) statusEl.textContent = silent ? 'Erro ao sincronizar (salvo localmente)' : 'Erro ao sincronizar (salvo localmente)';
    }
    render();
  }

  let featureSettingsAutosaveTimer = 0;

  let isSaving = false;

  let featureSettingsSavePending = false;

  function scheduleFeatureSettingsAutosave() {
    clearTimeout(featureSettingsAutosaveTimer);
    if (isSaving) {
      featureSettingsSavePending = true;
      return;
    }
    featureSettingsAutosaveTimer = setTimeout(async () => {
      isSaving = true;
      await saveFeatureSettings({ silent: true });
      isSaving = false;
      if (featureSettingsSavePending) {
        featureSettingsSavePending = false;
        scheduleFeatureSettingsAutosave();
      }
    }, 700);
  }

  function initLabsUI() {
    const FEATURE_AUTOSAVE_IDS = [
      'featureReminders', 'featureReminderAdvanceDays',
      'featureSavingsGoalAmount', 'chkLockOnOpen', 'featureLockGrace'
    ];
    FEATURE_AUTOSAVE_IDS.forEach(id => document.getElementById(id)?.addEventListener('change', scheduleFeatureSettingsAutosave));
    document.getElementById('featureBudgetRows')?.addEventListener('change', scheduleFeatureSettingsAutosave);
    document.getElementById('featureBudgetRows')?.addEventListener('input', scheduleFeatureSettingsAutosave);
    document.getElementById('btnNewBudget')?.addEventListener('click', () => { if (typeof window.openBudgetForm === 'function') window.openBudgetForm(); });
    document.getElementById('btnAddBudget')?.addEventListener('click', () => { if (typeof window.addBudgetLimit === 'function') window.addBudgetLimit(); });
  }
  window.initLabsUI = initLabsUI;
