/* LIVRO-CAIXA · js/33-base-forms.js — handlers de formulários (banco/categoria) extraídos de 99-init.js. */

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

  // Wiring simples de modais/inputs (extraído de 99-init.js)
  document.getElementById('btnTransferencia')?.addEventListener('click', () => {
    if (banks.length + pockets.length + investments.length < 2) {
      alert('Você precisa ter pelo menos dois destinos cadastrados para realizar transferências.');
      return;
    }
    document.getElementById('tData').value = todayISO();
    openModal('panelTransferencia');
  });
  document.getElementById('btnPasteTrigger')?.addEventListener('click', () => openModal('panelPaste'));
  document.getElementById('iUnidades')?.addEventListener('input', updateInvestmentMainValue);
  document.getElementById('iCotacao')?.addEventListener('input', updateInvestmentMainValue);
  document.getElementById('iValorSimples')?.addEventListener('input', updateFixedIncomeFormCurrent);

  // Caixinha (form) — extraído de 99-init.js
  document.getElementById('pInicial')?.addEventListener('input', () => {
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

  // ---- Exclusões básicas (extraído de 99-init.js) ----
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


  // ---- Edição de caixinha (extraído de 99-init.js) ----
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

  // ---- Subcategorias (extraído de 99-init.js) ----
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
