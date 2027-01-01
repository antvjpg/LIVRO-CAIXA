/* LIVRO-CAIXA · js/35-search.js — busca universal (DOM + estado global). */

  /* [Busca universal] — lupa no topo: busca nome de lançamento, banco,
     categoria ou valor em todo o aplicativo (feature 11). */
  // universalSearchNormalize/universalSearchNumber: definidos canonicamente em js/10-state.js

  function openUniversalSearch() {
    closeDrawer();
    if (typeof closeNotifications === 'function') closeNotifications();
    const overlay = document.getElementById('universalSearchOverlay');
    overlay?.classList.add('is-open');
    overlay?.setAttribute('aria-hidden', 'false');
    const input = document.getElementById('universalSearchInput');
    if (input) {
      renderUniversalSearchResults(input.value);
      input.focus();
      input.select();
    }
  }

  function closeUniversalSearch() {
    const overlay = document.getElementById('universalSearchOverlay');
    overlay?.classList.remove('is-open');
    overlay?.setAttribute('aria-hidden', 'true');
  }

  function universalSearchGo(kind, id) {
    closeUniversalSearch();
    try {
      if (kind === 'entry') {
        window.switchTab('contas');
        if (typeof window.editEntry === 'function') window.editEntry(id);
        return;
      }
      if (kind === 'bank' || kind === 'category') {
        const selectId = kind === 'bank' ? 'filterBank' : 'filterCategory';
        clearSelectedFilterValues(selectId);
        const select = document.getElementById(selectId);
        if (select) Array.from(select.options).forEach(option => { option.selected = option.value === id; });
        refreshFilterChoiceSummaries();
        window.switchTab('contas');
        refreshFilteredViews();
        return;
      }
      const tabByKind = { bill: 'bills', card: 'cards', purchase: 'cards', pocket: 'pockets', goal: 'goals', investment: 'invest' };
      if (tabByKind[kind]) window.switchTab(tabByKind[kind]);
    } catch (err) {
      console.error('[universalSearch] Falha ao abrir resultado:', err);
    }
  }

  function renderUniversalSearchResults(query) {
    const box = document.getElementById('universalSearchResults');
    if (!box) return;
    const q = universalSearchNormalize(query);
    if (!q) {
      box.innerHTML = '<div class="universal-search-hint">Busque por nome de lançamento, banco, categoria ou valor.</div>';
      return;
    }
    const num = universalSearchNumber(query);
    const matchesText = (...values) => values.some(value => universalSearchNormalize(value).includes(q));
    const matchesAmount = value => num !== null && Math.abs(Number(value || 0) - num) < 0.005;
    const row = (kind, id, title, meta, value) => ({ kind, id, title, meta, value: value || '' });
    const groups = [];

    const entryRows = entries
      .filter(entry => matchesText(entry.description) || matchesAmount(entry.value))
      .slice(0, 8)
      .map(entry => {
        const cat = categories.find(c => c.id === entry.categoryId);
        const bank = banks.find(b => b.id === entry.bankId);
        const meta = [entry.type === 'in' ? 'Entrada' : 'Saída', cat?.name, bank?.name].filter(Boolean).join(' · ');
        return row('entry', entry.id, entry.description || 'Lançamento sem descrição', meta || 'Lançamento', fmt(entry.value));
      });
    if (entryRows.length) groups.push({ label: 'Lançamentos', rows: entryRows });

    const bankRows = banks
      .filter(bank => matchesText(bank.name))
      .slice(0, 4)
      .map(bank => row('bank', bank.id, bank.name, 'Banco / Conta', fmt(bankBalance(bank.id))));
    if (bankRows.length) groups.push({ label: 'Bancos', rows: bankRows });

    const categoryRows = categories
      .filter(category => matchesText(category.name))
      .slice(0, 4)
      .map(category => row('category', category.id, category.name, category.kind === 'income' ? 'Categoria de entrada' : 'Categoria de saída'));
    if (categoryRows.length) groups.push({ label: 'Categorias', rows: categoryRows });

    const billRows = recurringBills
      .filter(bill => matchesText(bill.description))
      .slice(0, 4)
      .map(bill => row('bill', bill.id, bill.description || 'Conta sem descrição', 'Conta / vencimento', fmt(bill.amount)));
    if (billRows.length) groups.push({ label: 'Contas', rows: billRows });

    const cardRows = cards
      .filter(card => matchesText(card.name, card.brand))
      .slice(0, 4)
      .map(card => row('card', card.id, card.name, card.brand ? `Cartão · ${card.brand}` : 'Cartão'));
    if (cardRows.length) groups.push({ label: 'Cartões', rows: cardRows });

    const purchaseRows = purchases
      .filter(purchase => matchesText(purchase.description) || matchesAmount(purchase.totalValue) || matchesAmount(purchase.installmentValue))
      .slice(0, 4)
      .map(purchase => row('purchase', purchase.id, purchase.description || 'Compra sem descrição', 'Compra no cartão', fmt(purchase.totalValue)));
    if (purchaseRows.length) groups.push({ label: 'Compras', rows: purchaseRows });

    const pocketRows = pockets
      .filter(pocket => matchesText(pocket.name))
      .slice(0, 3)
      .map(pocket => row('pocket', pocket.id, pocket.name, 'Caixinha'));
    if (pocketRows.length) groups.push({ label: 'Caixinhas', rows: pocketRows });

    const goalRows = goals
      .filter(goal => matchesText(goal.name))
      .slice(0, 3)
      .map(goal => row('goal', goal.id, goal.name, 'Meta'));
    if (goalRows.length) groups.push({ label: 'Metas', rows: goalRows });

    const investmentRows = investments
      .filter(inv => matchesText(inv.name, inv.alias))
      .slice(0, 3)
      .map(inv => row('investment', inv.id, inv.name || inv.alias || 'Investimento', 'Investimento'));
    if (investmentRows.length) groups.push({ label: 'Investimentos', rows: investmentRows });

    const total = groups.reduce((sum, group) => sum + group.rows.length, 0);
    if (!total) {
      box.innerHTML = `<div class="universal-search-hint">Nenhum resultado para “${escapeHTML(query)}”.</div>`;
      return;
    }
    box.innerHTML = groups.map(group => `
      <div class="universal-search-group">${escapeHTML(group.label)}</div>
      ${group.rows.map(item => `
        <button type="button" class="universal-search-item" data-search-kind="${item.kind}" data-search-id="${escapeHTML(String(item.id))}">
          <span class="universal-search-copy"><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.meta)}</small></span>
          ${item.value ? `<b>${escapeHTML(item.value)}</b>` : ''}
        </button>`).join('')}
    `).join('');
  }
