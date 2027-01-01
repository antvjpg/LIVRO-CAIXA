/* LIVRO-CAIXA · js/37-bank.js — render de bancos/selects (DOM + estado global). */

  function renderBankSelects() {
    const options = banks.map(b => `<option value="${b.id}">${escapeHTML(b.name)}</option>`).join('');
    document.getElementById('fBanco').innerHTML = options;
    const pocketBank = document.getElementById('pBancoOrigem');
    if (pocketBank) {
      const current = pocketBank.value;
      pocketBank.innerHTML = `<option value="">A definir</option>${options}`;
      if (current && banks.some(b => b.id === current)) pocketBank.value = current;
    }

    const bankOptGroup = banks.map(b => `<option value="${b.id}">🏦 ${escapeHTML(b.name)}</option>`).join('');
    const pocketOptGroup = pockets.map(p => `<option value="${p.id}">🐷 ${escapeHTML(p.name)} (Caixinha)</option>`).join('');
    const investmentOptGroup = investments.map(i => {
      const inst = i.institution ? ` · ${escapeHTML(i.institution)}` : '';
      return `<option value="${i.id}">🪙 ${escapeHTML(i.name)}${inst} (Investimento)</option>`;
    }).join('');
    const transferOptions =
      (bankOptGroup ? `<optgroup label="Bancos">${bankOptGroup}</optgroup>` : '') +
      (pocketOptGroup ? `<optgroup label="Caixinhas">${pocketOptGroup}</optgroup>` : '') +
      (investmentOptGroup ? `<optgroup label="Investimentos">${investmentOptGroup}</optgroup>` : '');

    const tDe = document.getElementById('tDe');
    const tPara = document.getElementById('tPara');
    tDe.innerHTML = transferOptions;
    tPara.innerHTML = transferOptions;
    const firstOther = [...banks, ...pockets, ...investments].find(item => item.id !== tDe.value);
    if (firstOther) tPara.value = firstOther.id;
  }

  function renderBankManageList() {
    const container = document.getElementById('bankManageList');
    if (!container) return;
    const total = totalBankBalance();
    const totalEl = document.getElementById('bankTotalValue');
    const metaEl = document.getElementById('bankTotalMeta');
    if (totalEl) totalEl.textContent = fmt(total);
    if (metaEl) {
      const n = banks.length;
      metaEl.textContent = n === 1 ? '1 banco' : `${n} bancos`;
    }
    const sortedBanks = [...banks].sort((a, b) => {
      const diff = bankBalance(b.id) - bankBalance(a.id);
      return diff !== 0 ? diff : String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR');
    });
    container.innerHTML = sortedBanks.length ? sortedBanks.map(b => {
      const balance = bankBalance(b.id);
      const share = percentOfTotal(balance, total);
      const shareLabel = share == null ? 'Sem participação no total' : share.toFixed(1).replace('.', ',') + '% do total';
      const initial = (String(b.name || '?').trim().charAt(0) || '?').toUpperCase();
      const shareWidth = share == null ? 0 : Math.max(0, Math.min(100, share));
      return `<div class="bank-list-item">
        <div class="bank-list-avatar" aria-hidden="true">${escapeHTML(initial)}</div>
        <div class="manage-item-copy">
          <strong>${escapeHTML(b.name)}</strong>
          <span class="bank-share-line">${shareLabel}</span>
          <div class="bank-share-bar" aria-hidden="true"><span style="width:${shareWidth}%"></span></div>
        </div>
        <strong class="manage-item-value">${fmt(balance)}</strong>
        <div class="manage-item-actions">
          <button type="button" class="action-btn icon-button edit" onclick="editBank('${b.id}')" aria-label="Editar banco" title="Editar banco"></button>
          <button type="button" class="action-btn icon-button delete" onclick="deleteBank('${b.id}')" aria-label="Excluir banco" title="Excluir banco"></button>
        </div>
      </div>`;
    }).join('') : `<div class="bank-empty-state">Nenhuma conta bancária cadastrada ainda. Use “+ Nova conta bancária” para começar.</div>`;
  }
