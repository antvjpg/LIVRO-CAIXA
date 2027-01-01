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
