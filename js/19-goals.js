/* LIVRO-CAIXA · js/19-goals.js — metas (app.js: 4294-4726). Separação por responsabilidade; conteúdo preservado. */

  let editingGoalId;
  function initGoalsForm() {
    editingGoalId = null;
    window.editGoal = function(id) {
      const goal = goals.find(g => g.id === id);
      if (!goal) return;
      editingGoalId = id;
      document.getElementById('goalNome').value = goal.name || '';
      const defaultIcon = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(goal.icon || 'target') : (goal.icon || 'target');
      document.getElementById('goalIcone').value = defaultIcon;
      setMoneyInput('goalValorObjetivo', goal.targetAmount || 0);
      refreshGoalCaixinhaOptions(goal.sourceId ? `${goal.sourceType}:${goal.sourceId}` : (goal.caixinhaId ? `pocket:${goal.caixinhaId}` : ''));
      document.getElementById('goalCaixinha').value = goal.sourceId ? `${goal.sourceType}:${goal.sourceId}` : (goal.caixinhaId ? `pocket:${goal.caixinhaId}` : '');
      document.getElementById('goalDataInicio').value = goal.startDate || todayISO();
      setMoneyInput('goalValorAtual', goal.currentAmount || 0);
      syncGoalLegacyAmountField();
      document.getElementById('goalPrazo').value = goal.deadline || '';
      document.getElementById('goalStatus').value = goal.status || 'active';
      document.getElementById('goalObs').value = goal.desc || '';
      document.getElementById('btnSaveGoal').textContent = 'ATUALIZAR META';
      const titleEl = document.getElementById('goalFormTitle');
      if (titleEl) titleEl.textContent = 'Editar Meta';
      if (typeof openModal === 'function') openModal('panelGoalForm');
      else document.getElementById('panelGoalForm')?.classList.add('open');
    };
    window.deleteGoal = function(id) {
      const goal = goals.find(g => g.id === id);
      if (!goal) return;
      const linked = goal.caixinhaId ? ' A Caixinha continuará intacta.' : '';
      if (!confirm(`Excluir a Meta "${goal.name}"? Isso não afeta nenhum saldo ou lançamento.${linked}`)) return;
      const previousGoals = goals.map(item => ({ ...item }));
      goals = goals.filter(g => g.id !== id);
      if (editingGoalId === id) resetGoalForm();
      renderGoalsList();
      persistAll().catch(err => {
        goals = previousGoals;
        renderGoalsList();
      });
    };
    const btnCancelGoalEdit = document.getElementById('btnCancelGoalEdit');
    if (btnCancelGoalEdit) {
      btnCancelGoalEdit.onclick = function() {
        resetGoalForm();
        if (typeof closeAllPanels === 'function') closeAllPanels();
      };
    }
    const goalCaixinhaEl = document.getElementById('goalCaixinha');
    if (goalCaixinhaEl) {
      goalCaixinhaEl.addEventListener('change', syncGoalLegacyAmountField);
    }
    refreshGoalCaixinhaOptions('');
    const goalDataInicioEl = document.getElementById('goalDataInicio');
    if (goalDataInicioEl) goalDataInicioEl.value = todayISO();
    syncGoalLegacyAmountField();
  
    const btnSaveGoalEl = document.getElementById('btnSaveGoal');
    if (btnSaveGoalEl) {
    btnSaveGoalEl.onclick = async () => {
      const name = document.getElementById('goalNome').value.trim();
      const targetAmount = readMoneyInput('goalValorObjetivo');
      const legacyCurrent = Math.max(0, Number(readMoneyInput('goalValorAtual')) || 0);
      if (!name) { alert('Informe o nome da meta.'); return; }
      if (!(Number.isFinite(targetAmount) && targetAmount > 0)) { alert('Informe um valor objetivo válido.'); return; }
      const sourceValue = document.getElementById('goalCaixinha').value || '';
      const sourceParts = sourceValue.split(':');
      const sourceType = ['bank', 'pocket', 'invest'].includes(sourceParts[0]) ? sourceParts[0] : null;
      const sourceId = sourceType && sourceParts[1] ? sourceParts.slice(1).join(':') : null;
      const caixinhaId = sourceType === 'pocket' ? sourceId : null;
      const startDate = document.getElementById('goalDataInicio').value || todayISO();
      const deadline = document.getElementById('goalPrazo').value || '';
      const status = document.getElementById('goalStatus').value || 'active';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
        alert('Informe uma data de início válida.');
        return;
      }
      if (deadline && !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
        alert('Informe um prazo válido.');
        return;
      }
      if (deadline && deadline < startDate) {
        alert('O prazo não pode ser anterior à data de início.');
        return;
      }
  
      const conflictingGoal = activeGoalForSource(
        sourceType,
        sourceId,
        editingGoalId
      );
      if (conflictingGoal) {
        const linked =
          sourceType === 'bank' ? banks.find(item => item.id === sourceId) :
          sourceType === 'pocket' ? pockets.find(item => item.id === sourceId) :
          sourceType === 'invest' ? investments.find(item => item.id === sourceId) :
          null;
        const kind =
          sourceType === 'bank' ? 'Conta' :
          sourceType === 'pocket' ? 'Caixinha' : 'Investimento';
        alert(`${kind} "${linked?.name || linked?.asset || 'selecionado'}" já está vinculada à Meta "${conflictingGoal.name}".`);
        return;
      }
  
      const existingGoal = editingGoalId ? goals.find(g => g.id === editingGoalId) : null;
      const record = {
        name,
        icon: typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(document.getElementById('goalIcone').value.trim()) : (document.getElementById('goalIcone').value.trim() || 'target'),
        targetAmount,
        startDate,
        deadline,
        status,
        desc: document.getElementById('goalObs').value.trim(),
        sourceType,
        sourceId,
        caixinhaId,
        caixinhaDetached: caixinhaId ? false : Boolean(existingGoal?.caixinhaDetached),
        updatedAt: new Date().toISOString()
      };
  
      if (!sourceType || !sourceId) record.currentAmount = legacyCurrent;
  
      // Uma única regra governa a transição automática nos dois sentidos.
      normalizeGoalStatusFromProgress(record);
      const btn = document.getElementById('btnSaveGoal');
      const originalLabel = btn.textContent;
      const previousGoals = goals.map(goal => ({ ...goal }));
      const previousPocket = caixinhaId ? pockets.find(p => p.id === caixinhaId) : null;
      const previousPocketIndex = previousPocket ? pockets.indexOf(previousPocket) : -1;
      const isEditGoal = !!editingGoalId;
      btn.disabled = true; btn.textContent = 'Salvando...';
      if (editingGoalId) {
        const idx = goals.findIndex(g => g.id === editingGoalId);
        if (idx >= 0) {
          const nextGoal = { ...goals[idx], ...record };
          if (sourceType && sourceId) delete nextGoal.currentAmount;
          goals[idx] = nextGoal;
        }
      } else {
        goals.push({ id: 'goal' + Date.now() + Math.random().toString(36).slice(2, 7), createdAt: todayISO(), ...record });
      }
      if (previousPocket) {
        pockets[previousPocketIndex] = { ...previousPocket, goalAmount: targetAmount };
      }
      renderGoalsList();
      if (typeof renderPockets === 'function') renderPockets();
      try {
        await persistAll();
        resetGoalForm();
        if (typeof closeAllPanels === 'function') closeAllPanels();
        simpleLog?.info?.(isEditGoal ? 'goal.update' : 'goal.create', isEditGoal ? 'Meta atualizada.' : 'Meta criada.');
        try {
          const st = document.getElementById('goalsStatus');
          if (st) st.textContent = 'Meta salva.';
        } catch (e) {}
      } catch (err) {
        goals = previousGoals;
        if (previousPocket && previousPocketIndex >= 0) pockets[previousPocketIndex] = previousPocket;
        renderGoalsList();
        if (typeof renderPockets === 'function') renderPockets();
        simpleLog?.error?.('goal.save', 'Falha ao salvar meta.', err);
        try {
          const st = document.getElementById('goalsStatus');
          if (st) st.textContent = 'Não foi possível salvar agora — tente novamente.';
        } catch (e) {}
      } finally {
        btn.disabled = false;
        btn.textContent = originalLabel || 'SALVAR META';
      }
    };
    }
  
  }

  window.initGoalsForm = initGoalsForm;

  function refreshGoalCaixinhaOptions(selectedId = '') {
    const select = document.getElementById('goalCaixinha');
    if (!select) return;

    const selected = String(selectedId || '');
    const bankOptions = banks
      .slice()
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'))
      .map(bank => `<option value="bank:${escapeHTML(bank.id)}">🏦 ${escapeHTML(bank.name || 'Conta')} · ${fmt(bankBalance(bank.id))}</option>`)
      .join('');

    const pocketOptions = pockets
      .slice()
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'))
      .map(pocket => `<option value="pocket:${escapeHTML(pocket.id)}">🐷 ${escapeHTML(pocket.name || 'Caixinha')} · ${fmt(pocketCurrentBalance(pocket))}</option>`)
      .join('');

    const investOptions = investments
      .slice()
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'))
      .map(inv => `<option value="invest:${escapeHTML(inv.id)}">📈 ${escapeHTML(inv.name || inv.asset || 'Investimento')} · ${fmt(investmentValueAtDate(inv, todayISO()))}</option>`)
      .join('');

    select.innerHTML =
      '<option value="">Nenhum — planejamento sem saldo</option>' +
      (bankOptions ? `<optgroup label="Contas">${bankOptions}</optgroup>` : '') +
      (pocketOptions ? `<optgroup label="Caixinhas">${pocketOptions}</optgroup>` : '') +
      (investOptions ? `<optgroup label="Investimentos">${investOptions}</optgroup>` : '');

    select.value = selected;
    if (select.value !== selected) select.value = '';
  }


  function syncGoalLegacyAmountField() {
    const select = document.getElementById('goalCaixinha');
    const field = document.getElementById('goalValorAtualLegacyField');
    const input = document.getElementById('goalValorAtual');
    if (!select || !field || !input) return;

    const linked = Boolean(select.value);
    field.hidden = linked;
    input.disabled = linked;
  }

  function activeGoalForSource(sourceType, sourceId, exceptId = null) {
    if (!sourceType || !sourceId) return null;
    return goals.find(goal =>
      goal &&
      goal.id !== exceptId &&
      (goal.sourceType || (goal.caixinhaId ? 'pocket' : null)) === sourceType &&
      String(goal.sourceId || goal.caixinhaId || '') === String(sourceId) &&
      ['active', 'completed'].includes(goal.status || 'active')
    ) || null;
  }


  function goalStatusLabel(status) {
    return ({
      active: 'Ativa',
      completed: 'Concluída',
      paused: 'Pausada',
      cancelled: 'Cancelada'
    })[status] || 'Ativa';
  }

  function goalPlanning(goal) {
    const target = Number(goal.targetAmount) || 0;
    const current = goalCurrentAmount(goal);
    const hasCurrent = current != null;
    const remaining = hasCurrent ? Math.max(0, target - current) : null;
    const today = todayISO();

    let daysRemaining = null;
    let overdue = false;
    let periodsRemaining = null;
    let perDay = null;
    let perWeek = null;
    let perMonth = null;

    if (goal.deadline) {
      const start = new Date(`${goal.startDate || today}T00:00:00`);
      const end = new Date(`${goal.deadline}T00:00:00`);
      const now = new Date(`${today}T00:00:00`);
      daysRemaining = Math.ceil((end - now) / 86400000);
      overdue = goal.deadline < today;

      if (hasCurrent && remaining > 0 && daysRemaining > 0) {
        const totalDays = Math.max(1, Math.ceil((end - start) / 86400000));
        periodsRemaining = Math.max(1, Math.ceil(daysRemaining / 7));
        perDay = remaining / daysRemaining;
        perWeek = remaining / periodsRemaining;
        perMonth = remaining / Math.max(1, Math.ceil(daysRemaining / 30));
        void totalDays;
      }
    }

    return {
      target,
      current,
      hasCurrent,
      remaining,
      daysRemaining,
      overdue,
      periodsRemaining,
      perDay,
      perWeek,
      perMonth
    };
  }

  function normalizeGoalStatusFromProgress(goal) {
    if (!goal || !['active', 'completed'].includes(goal.status || 'active')) return false;
    const sourceType = goal.sourceType || (goal.caixinhaId ? 'pocket' : null);
    const sourceId = goal.sourceId || goal.caixinhaId || null;
    // Metas sem fonte real continuam sendo planejamento manual; fontes removidas
    // ou saldos indisponíveis não devem provocar transições presumidas.
    if (!sourceType || !sourceId) return false;
    const current = goalCurrentAmount({ ...goal, sourceType, sourceId });
    const target = Number(goal.targetAmount) || 0;
    if (current == null || !(target > 0)) return false;
    const nextStatus = current >= target ? 'completed' : 'active';
    if (goal.status === nextStatus) return false;
    goal.status = nextStatus;
    goal.updatedAt = new Date().toISOString();
    return true;
  }

  function normalizeAllGoalStatuses() {
    let changed = false;
    goals.forEach(goal => {
      if (normalizeGoalStatusFromProgress(goal)) changed = true;
    });
    return changed;
  }

  function goalMarkup(goal) {
    const plan = goalPlanning(goal);
    const target = plan.target;
    const current = plan.current;
    const hasCurrent = plan.hasCurrent;
    const percent = target > 0 && hasCurrent
      ? Math.min(100, Math.max(0, current / target * 100))
      : 0;

    const status = goal.status || 'active';
    const sourceType = goal.sourceType || (goal.caixinhaId ? 'pocket' : null);
    const sourceId = goal.sourceId || goal.caixinhaId || null;
    const linkedSource =
      sourceType === 'bank' ? banks.find(item => item.id === sourceId) :
      sourceType === 'pocket' ? pockets.find(item => item.id === sourceId) :
      sourceType === 'invest' ? investments.find(item => item.id === sourceId) :
      null;
    const sourceLabel =
      sourceType === 'bank' ? 'Conta' :
      sourceType === 'pocket' ? 'Caixinha' :
      sourceType === 'invest' ? 'Investimento' : 'Vínculo';
    const statusLabel = goalStatusLabel(status);
    const statusClass = status === 'active' ? 'is-active' : (status === 'completed' ? 'is-done' : 'is-other');

    const currentTxt = hasCurrent ? fmt(current) : '—';
    const targetTxt = fmt(target);
    const remainTxt = hasCurrent && plan.remaining > 0 ? fmt(plan.remaining) : (hasCurrent ? fmt(0) : '—');

    let deadlineTxt = '';
    if (goal.deadline) {
      const parts = String(goal.deadline).split('-');
      deadlineTxt = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : goal.deadline;
    }

    let daysTxt = '';
    if (goal.deadline && plan.daysRemaining != null) {
      if (plan.overdue && plan.remaining > 0) {
        daysTxt = `atrasada ${Math.abs(plan.daysRemaining)} dias`;
      } else if (plan.daysRemaining >= 0) {
        daysTxt = `${plan.daysRemaining} dias`;
      }
    }

    const monthPace = plan.hasCurrent && plan.remaining > 0 && plan.perMonth > 0
      ? `Necessário ≈ ${fmt(plan.perMonth)}/mês`
      : '';

    const resolvedIcon = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon(goal.icon || 'target') : (goal.icon || 'target');
    const iconClass = typeof LC_ICON !== 'undefined' ? LC_ICON.getIconClass(resolvedIcon) : 'fi fi-rr-star';

    return `<article class="goal-card" data-goal-id="${escapeHTML(goal.id)}">
      <div class="goal-card-top">
        <div class="goal-card-title">
          <span class="goal-card-icon" aria-hidden="true"><i class="${iconClass}" aria-hidden="true"></i></span>
          <strong>${escapeHTML(goal.name || 'Meta')}</strong>
          <span class="goal-card-badge ${statusClass}">${escapeHTML(statusLabel)}</span>
        </div>
      </div>
      <div class="goal-card-pocket">
        ${escapeHTML(sourceLabel)}: <strong>${linkedSource ? escapeHTML(linkedSource.name || linkedSource.asset || 'Vinculado') : (sourceId ? 'Vínculo removido' : 'Nenhum')}</strong>
      </div>
      <div class="goal-card-values">
        <span class="goal-card-current">${currentTxt}</span>
        <span class="goal-card-of">de</span>
        <span class="goal-card-target">${targetTxt}</span>
      </div>
      <div class="goal-card-track" role="progressbar" aria-valuenow="${percent.toFixed(0)}" aria-valuemin="0" aria-valuemax="100">
        <span style="width:${percent.toFixed(2)}%"></span>
      </div>
      <div class="goal-card-meta">
        <span>Faltam ${remainTxt}</span>
        ${daysTxt ? `<span class="goal-card-dot">·</span> <span>${escapeHTML(daysTxt)}</span>` : ''}
        ${deadlineTxt ? `<span class="goal-card-dot">·</span> <span>Prazo ${escapeHTML(deadlineTxt)}</span>` : ''}
      </div>
      <div class="goal-card-footer">
        <span class="goal-card-pace">${monthPace ? '↗ ' + escapeHTML(monthPace) : ''}</span>
        <div class="goal-card-actions">
          <button type="button" class="goal-card-btn goal-edit-btn" onclick="editGoal(${escapeHTML(JSON.stringify(String(goal.id)))})" aria-label="Editar meta">
            <i class="fi fi-rr-pencil" aria-hidden="true"></i>
          </button>
          <button type="button" class="goal-card-btn goal-delete-btn" onclick="deleteGoal(${escapeHTML(JSON.stringify(String(goal.id)))})" aria-label="Excluir meta">
            <i class="fi fi-rr-trash" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </article>
    `;
  }
  function renderGoalsList() {
    const list = document.getElementById('goalsList');
    if (!list) return;
    const statusChanged = normalizeAllGoalStatuses();
    list.innerHTML = goals.length ? goals.map(goalMarkup).join('') : '<p class="hint">Nenhuma meta cadastrada ainda.</p>';
    if (statusChanged && firstLoadDone && currentUser) {
      persistAll().catch(err => console.error('meta', err));
    }
    const current = goals.find(g => g.id === editingGoalId);
    const selectedSource = current?.sourceId
      ? `${current.sourceType}:${current.sourceId}`
      : (current?.caixinhaId ? `pocket:${current.caixinhaId}` : document.getElementById('goalCaixinha')?.value || '');
    refreshGoalCaixinhaOptions(selectedSource);
    syncGoalLegacyAmountField();
  }
  function resetGoalForm() {
    editingGoalId = null;
    document.getElementById('goalNome').value = '';
    const defaultIcon = typeof LC_ICON !== 'undefined' ? LC_ICON.resolveIcon('target') : 'target';
    document.getElementById('goalIcone').value = defaultIcon;
    setMoneyInput('goalValorObjetivo', 0);
    refreshGoalCaixinhaOptions('');
    document.getElementById('goalCaixinha').value = '';
    document.getElementById('goalDataInicio').value = todayISO();
    setMoneyInput('goalValorAtual', 0);
    syncGoalLegacyAmountField();
    document.getElementById('goalPrazo').value = '';
    document.getElementById('goalStatus').value = 'active';
    document.getElementById('goalObs').value = '';
    document.getElementById('btnSaveGoal').textContent = 'SALVAR META';
    const titleEl = document.getElementById('goalFormTitle');
    if (titleEl) titleEl.textContent = 'Nova Meta';
  }
  function openNewGoalModal() {
    resetGoalForm();
    if (typeof openModal === 'function') openModal('panelGoalForm');
  } // if btnSaveGoalEl
  function pocketGoalMarkup(pocket, current) {
    const amount = Number(pocket?.goalAmount) || 0;
    if (!(amount > 0)) return pocket?.goal ? `<div class="units">${escapeHTML(pocket.goal)}</div>` : '';
    const percent = Math.min(100, Math.max(0, current / amount * 100));
    return `<div class="pocket-goal"><div class="pocket-goal-head"><span>${escapeHTML(pocket.goal || 'Meta da caixinha')}</span><strong>${percent.toFixed(0).replace('.', ',')}%</strong></div><div class="pocket-goal-track"><span style="width:${percent.toFixed(2)}%"></span></div><div class="pocket-goal-values">${fmt(current)} de ${fmt(amount)}</div></div>`;
  }
