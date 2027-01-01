/* LIVRO-CAIXA · js/33-forms.js — handlers de formulários (banco/categoria) extraídos de 99-init.js. */

  // Banco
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

  // Categoria (extraído de 99-init.js; estado global em 10-state/18-views)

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

  document.getElementById('btnQuickCat').onclick = () => openCategoryForm({ returnToEntry: true });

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
      if (returnToEntryAfterCategory || menuNavState.managementReturnToEntry) {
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

  // Lançamento (extraído de 99-init.js)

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

  // Investimento (extraído de 99-init.js)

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
