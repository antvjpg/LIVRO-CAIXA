/* LIVRO-CAIXA · js/24-render-orchestrator.js — orquestrador de render e helpers de movimentos/renda fixa (conteúdo preservado). */


  function render() {
    const tab = document.body.dataset.tab;
    updatePeriodUI();
    renderBalances();
    renderBankSelects();
    renderBankManageList();
    renderCategorySelect();
    renderCategoryManageList();
    renderCategorySummary();
    const budgetRows = tab === 'inicio' && typeof dashBudgetRows === 'function' ? dashBudgetRows() : null;
    if (tab === 'inicio' || tab === 'dashboard' || tab === 'dash') renderAdvancedDashboard({ budgetRows });
    if (tab === 'inicio' && typeof renderInicioBudgets === 'function') renderInicioBudgets(budgetRows);
    renderDashboardTab();
    renderLedger();
    renderInvestments();
    renderPocketBalances();
    renderPockets();
    if (typeof renderGoalsList === 'function') renderGoalsList();
    if (typeof renderBills === 'function') renderBills();
    renderCards();
    if (typeof renderReceivables === 'function') renderReceivables();
    renderPeriodSummaries();
    renderNotifications();
  }

  function refreshFilteredViews() { renderCategorySummary(); renderLedger(); if (typeof renderContasMovements === 'function' && !document.getElementById('contasMovementsView')?.hidden) renderContasMovements(); }

  let yieldTarget;
 // legado: usado pelos registros antigos de rendimento
  let editingYieldId;

  let investmentMovementEditingId;

  let pocketMovementTarget;
 // { kind, id }
  let pocketMovementEditingId;


  function updateInvestmentMovementUI() {
    if (!investmentMovementTarget) return;
    const kind = investmentMovementTarget.kind;
    const item = investments.find(x => x.id === investmentMovementTarget.id);
    const isYield = kind === 'rendimento';
    document.getElementById('pmAporte').classList.toggle('active-in', kind === 'aporte');
    document.getElementById('pmResgate').classList.toggle('active-out', kind === 'resgate');
    document.getElementById('pmRendimento').classList.toggle('active-yield', isYield);
    const isCrypto = item && isCryptoType(item.type);
    document.getElementById('imAporte').classList.toggle('active-in', kind === 'aporte');
    document.getElementById('imResgate').classList.toggle('active-out', kind === 'resgate');
    document.getElementById('imRendimento').classList.toggle('active-yield', isYield);
    document.getElementById('imDataLabel').textContent = 'Data';
    const label = movementKindLabel(kind);
    const verb = investmentMovementEditingId ? 'Atualizar' : 'Registrar';
    const investTitle = `${verb} ${label} — ${item ? (item.alias || item.name) : ''}`.trim();
    document.getElementById('panelInvestMovementTitle').innerHTML = `${escapeHTML(investTitle)} <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>`;
    document.getElementById('panelInvestMovement').setAttribute('aria-label', investTitle);
    document.getElementById('imSalvar').textContent = `${verb} ${label}`;
    document.getElementById('imValor').readOnly = isCrypto;
    document.getElementById('imValor').setAttribute('aria-readonly', String(isCrypto));
    document.getElementById('imValor').placeholder = isCrypto ? 'Calculado pela quantidade × cotação' : '0,00';
    document.getElementById('imCryptoQuantityField').style.display = isCrypto ? 'block' : 'none';
    document.getElementById('imCryptoQuoteField').style.display = isCrypto ? 'block' : 'none';
    document.getElementById('imPriceStatus').style.display = isCrypto ? 'block' : 'none';
    const qtyInput = document.getElementById('imQuantidade');
    const qtyLabel = document.getElementById('imQuantidadeLabel');
    if (item && isBitcoinType(item.type)) {
      qtyLabel.textContent = 'Quantidade em SATS';
      qtyInput.step = '1';
      qtyInput.placeholder = 'Ex: 500';
    } else {
      qtyLabel.textContent = 'Quantidade';
      qtyInput.step = '0.00000001';
      qtyInput.placeholder = 'Ex: 0.50';
    }
  }

  function setInvestmentMovementDefaults() {
    document.getElementById('imData').value = todayISO();
    document.getElementById('imQuantidade').value = '';
    setMoneyInput('imCotacao', 0);
    setMoneyInput('imValor', 0);
    document.getElementById('imDesc').value = '';
    document.getElementById('imPriceStatus').innerHTML = 'Digite a cotação manualmente ou clique no botão <i class="fi fi-rr-refresh" aria-hidden="true"></i> para buscar pela internet.';
  }

  function updateInvestmentMovementValue() {
    const item = investmentMovementTarget ? investments.find(x => x.id === investmentMovementTarget.id) : null;
    const rawQty = parseFloat(document.getElementById('imQuantidade').value) || 0;
    const qty = item && isBitcoinType(item.type) ? Math.round(rawQty) : rawQty;
    const price = readMoneyInput('imCotacao');
    setMoneyInput('imValor', qty > 0 && price > 0 ? cryptoValueFromUnits(item ? item.type : null, qty, price) : 0);
  }

  async function fetchInvestmentMovementPrice() {
    if (!investmentMovementTarget) return;
    const item = investments.find(x => x.id === investmentMovementTarget.id);
    const statusEl = document.getElementById('imPriceStatus');
    if (!item) return;
    statusEl.textContent = 'Buscando cotação...';
    const fetchIcon = document.querySelector('#imFetchPrice .fi');
    fetchIcon?.classList.add('is-loading');
    try {
      const coin = await fetchCoinMatch(item.name);
      if (!coin) { statusEl.textContent = 'Ativo não encontrado. Não foi possível buscar a cotação.'; return; }
      const price = await fetchCoinPriceBRL(coin.id);
      if (!price) { statusEl.textContent = 'Cotação indisponível no momento.'; return; }
      setMoneyInput('imCotacao', price);
      updateInvestmentMovementValue();
      statusEl.textContent = `1 ${coin.symbol.toUpperCase()} = ${fmt(price)} · atualizado agora`;
    } catch (err) {
      console.error(err);
      statusEl.textContent = 'Erro ao buscar cotação. Verifique sua conexão.';
    } finally {
      fetchIcon?.classList.remove('is-loading');
    }
  }

  function updatePocketMovementUI() {
    if (!pocketMovementTarget) return;
    const kind = pocketMovementTarget.kind;
    const item = pockets.find(x => x.id === pocketMovementTarget.id);
    const isYield = kind === 'rendimento';
    document.getElementById('pmDataLabel').textContent = 'Data';
    const label = movementKindLabel(kind);
    const verb = pocketMovementEditingId ? 'Atualizar' : 'Registrar';
    const pocketTitle = `${verb} ${label} — ${item ? item.name : ''}`.trim();
    document.getElementById('panelPocketMovementTitle').innerHTML = `${escapeHTML(pocketTitle)} <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>`;
    document.getElementById('panelPocketMovement').setAttribute('aria-label', pocketTitle);
    document.getElementById('pmSalvar').textContent = `${verb} ${label}`;
  }

  function setPocketMovementMode(kind) {
    if (!pocketMovementTarget) return;
    pocketMovementTarget.kind = ['aporte','resgate','rendimento'].includes(kind) ? kind : 'aporte';
    updatePocketMovementUI();
  }

  function loadInvestmentMovementForEdit(y) {

    const item = investments.find(i => i.id === y.targetId);
    if (!item) return;
    investmentMovementTarget = { kind: ['aporte','resgate','rendimento'].includes(y.kind) ? y.kind : 'rendimento', id: y.targetId };
    investmentMovementEditingId = y.id;
    document.getElementById('imData').value = y.date || todayISO();

    document.getElementById('imQuantidade').value = y.units != null ? y.units : '';
    setMoneyInput('imCotacao', y.price || 0);
    setMoneyInput('imValor', y.amount || 0);
    document.getElementById('imDesc').value = y.desc || '';
    updateInvestmentMovementUI();
    document.getElementById('imPriceStatus').textContent = y.price ? `Cotação registrada: ${fmt(y.price)} · pode ser alterada manualmente` : 'Cotação não registrada. Você pode digitá-la manualmente.';
    if (isCryptoType(item.type)) updateInvestmentMovementValue();
    openModal('panelInvestMovement');
    const focusFieldId = isCryptoType(item.type) ? 'imQuantidade' : 'imValor';
    setTimeout(() => document.getElementById(focusFieldId)?.focus(), 80);
  }

  function loadPocketMovementForEdit(y) {
    const item = pockets.find(x => x.id === y.targetId);
    if (!item) return;
    pocketMovementTarget = { kind: ['aporte','resgate','rendimento'].includes(y.kind) ? y.kind : 'aporte', id: y.targetId };
    pocketMovementEditingId = y.id;
    document.getElementById('pmData').value = y.date || todayISO();
    setMoneyInput('pmValor', y.amount || 0);
    document.getElementById('pmDesc').value = y.desc || '';
    updatePocketMovementUI();
    document.getElementById('panelPocketMovementTitle').innerHTML = `Editar ${movementKindLabel(y.kind || 'aporte')} — ${escapeHTML(item.name)} <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>`;
    document.getElementById('pmSalvar').textContent = `Atualizar ${movementKindLabel(y.kind || 'aporte')}`;
    openModal('panelPocketMovement');
  }

  function movementDelta(y) {
    const amount = Number(y.amount) || 0;
    return (y.kind === 'resgate' ? -1 : 1) * amount;
  }
  function fixedIncomeMovementTotal(item) {
    return yieldsLog
      .filter(y => y.targetType === 'invest' && y.targetId === item.id)
      .reduce((sum, y) => sum + movementDelta(y), 0);
  }
  function fixedIncomeInitialValue(item) {
    if (Number.isFinite(Number(item.initialValue))) return Number(item.initialValue);
    // Compatibilidade: registros antigos usavam item.value como saldo acumulado.
    return Number(item.value || 0) - fixedIncomeMovementTotal(item);
  }
  function fixedIncomeCurrentValue(item) {
    return Math.max(0, fixedIncomeInitialValue(item) + fixedIncomeMovementTotal(item));
  }
  function syncDerivedInvestmentValue(item) {
    if (item && item.type === 'Renda Fixa') item.value = fixedIncomeCurrentValue(item);
    return item;
  }

