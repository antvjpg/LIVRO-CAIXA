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
