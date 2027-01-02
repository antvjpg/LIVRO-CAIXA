/* LIVRO-CAIXA · js/25-bills.js — contas a pagar e a receber (app.js: 8926-9641). Separação por responsabilidade; conteúdo preservado. */


  let editingBillId = null;

  let billViewDate = new Date();
  let billSelectedDate = '';

  function billMonthKey(date){ return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`; }
  function billAppliesToMonth(bill, year, month){
    if (!bill.active) return false;
    if (bill.recurrenceType === 'nao_recorrente' || bill.frequency === 'once') { const oneDate = bill.startDate ? new Date(bill.startDate + 'T00:00:00') : null; return !!oneDate && oneDate.getFullYear() === year && oneDate.getMonth() === month; }
    const start = bill.startDate ? new Date(bill.startDate+'T00:00:00') : null;
    const end = bill.endDate ? new Date(bill.endDate+'T23:59:59') : null;
    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month+1, 0, 23,59,59);
    return (!start || monthEnd >= start) && (!end || monthStart <= end);
  }
  function billDueDayFromStart(bill){
    return bill.startDate ? new Date(bill.startDate+'T00:00:00').getDate() : 1;
  }
  function billDueDateForMonth(bill, year, month){
    if (bill.recurrenceType === 'nao_recorrente' || bill.frequency === 'once') return bill.startDate || `${year}-${String(month+1).padStart(2,'0')}-01`;
    const lastDay = new Date(year, month+1, 0).getDate();
    const day = Math.min(Math.max(billDueDayFromStart(bill),1), lastDay);
    return `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  }
  function billGeneratedForMonth(bill, key){ return Array.isArray(bill.generatedMonths) && bill.generatedMonths.includes(key); }
  function billPaidForMonth(bill, key){ return Array.isArray(bill.paidMonths) && bill.paidMonths.includes(key); }
  // P2.4.1 — estados independentes: Lançado (livro-caixa) vs Pago — não lançado (só status)
  function billIsOverdue(dueDateISO) {
    // Atrasada SOMENTE a partir do dia seguinte ao vencimento.
    // No dia do vencimento (due === hoje) permanece pendente.
    if (!dueDateISO) return false;
    const due = String(dueDateISO).slice(0, 10);
    const today = todayISO().slice(0, 10);
    return due < today;
  }
  /* Menus contextuais "•••" das contas — restauradas do index.html original
     (commit 302acf2) que se perderam no split app.js → js/. São chamadas pelos
     onclick do renderBillItem; sem elas o botão "Mais opções" morria com
     ReferenceError e "Editar/Excluir" emitiam erro no console. */
  function closeBillMenus(){
    document.querySelectorAll('.bill-more-menu').forEach(menu => { menu.hidden = true; });
    document.querySelectorAll('.bill-more-button').forEach(button => { button.setAttribute('aria-expanded','false'); });
  }
  function toggleBillMenu(id){
    const menu = document.getElementById(`bill-more-${id}`);
    if(!menu) return;
    const wasHidden = menu.hidden;
    closeBillMenus();
    if(wasHidden){
      menu.hidden = false;
      const button = menu.parentElement?.querySelector('.bill-more-button');
      if(button) button.setAttribute('aria-expanded','true');
    }
  }
  document.addEventListener('click', (event) => {
    if(!event.target.closest('.bill-more-wrap')) closeBillMenus();
  });
  function billStatus(bill, key){
    if (billGeneratedForMonth(bill, key)) return 'Lançado';
    if (billPaidForMonth(bill, key)) return 'Pago — não lançado';
    const [year, month] = key.split('-').map(Number);
    const dueDate = billDueDateForMonth(bill, year, month - 1);
    return billIsOverdue(dueDate) ? 'Atrasado' : 'Pendente';
  }
  async function markBillPaid(id, monthKey, btn=null) {
    if(btn){ btn.disabled=true; btn.textContent='Marcando...'; }
    try {
      const bill = recurringBills.find(b => b.id === id);
      if (!bill || billGeneratedForMonth(bill, monthKey)) return;
      if (!Array.isArray(bill.paidMonths)) bill.paidMonths = [];
      if (!bill.paidMonths.includes(monthKey)) bill.paidMonths.push(monthKey);
      try {
        await persistAll();
      } catch (err) {
        bill.paidMonths = bill.paidMonths.filter(k => k !== monthKey);
        showToast('Não foi possível salvar o status pago. Tente novamente.', 'error');
      } finally {
        render(); renderBills();
      }
    } finally {
      if(btn){ btn.disabled=false; btn.textContent='Marcar pago'; }
    }
  }
  async function unmarkBillPaid(id, monthKey, btn=null) {
    if(btn){ btn.disabled=true; btn.textContent='Desmarcando...'; }
    try {
      const bill = recurringBills.find(b => b.id === id);
      if (!bill) return;
      const previous = Array.isArray(bill.paidMonths) ? bill.paidMonths.slice() : [];
      bill.paidMonths = previous.filter(k => k !== monthKey);
      try {
        await persistAll();
      } catch (err) {
        bill.paidMonths = previous;
        showToast('Não foi possível atualizar o status.', 'error');
      } finally {
        render(); renderBills();
      }
    } finally {
      if(btn){ btn.disabled=false; btn.textContent='Desmarcar pago'; }
    }
  }

  // ===== P3.1 — Valores a Receber (independente do Livro-Caixa) =====
  let editingReceivableId;

  let RECV_STATUS_LABEL = { pendente: 'Pendente', recebido: 'Recebido', cancelado: 'Cancelado' };

  function normalizeReceivableStatus(s) {
    const v = String(s || 'pendente').toLowerCase();
    return ['pendente', 'recebido', 'cancelado'].includes(v) ? v : 'pendente';
  }
  function receivableTotalsOf(list) {
    const totals = { pendingCount: 0, pendingTotal: 0, overdueCount: 0, overdueTotal: 0, receivedCount: 0, receivedTotal: 0 };
    if (!Array.isArray(list)) return totals;
    for (const item of list) {
      const status = normalizeReceivableStatus(item?.status);
      const value = Math.max(0, normalizeMoney(item?.amount));
      if (status === 'pendente') {
        totals.pendingCount += 1;
        totals.pendingTotal += value;
        if (receivableStatusClass(item) === 'overdue') {
          totals.overdueCount += 1;
          totals.overdueTotal += value;
        }
      } else if (status === 'recebido') {
        totals.receivedCount += 1;
        totals.receivedTotal += value;
      }
    }
    return totals;
  }
  function receivableStatusClass(receivable) {
    const status = normalizeReceivableStatus(receivable?.status);
    const expected = String(receivable?.expectedAt || '');
    return status === 'pendente' && expected && expected < todayISO() ? 'overdue' : '';
  }
  function openReceivableModal(id = null) {
    editingReceivableId = id;
    const item = id ? receivables.find(r => r.id === id) : null;
    document.getElementById('recvPessoa').value = item?.person || '';
    document.getElementById('recvDesc').value = item?.desc || '';
    setMoneyInput('recvValor', item?.amount || 0);
    document.getElementById('recvDataRegistro').value = item?.registeredAt || todayISO();
    document.getElementById('recvDataPrevista').value = item?.expectedAt || '';
    document.getElementById('recvStatus').value = normalizeReceivableStatus(item?.status);
    document.getElementById('recvObs').value = item?.notes || '';
    document.getElementById('panelReceivableTitle').innerHTML = `${item ? 'Editar' : 'Novo'} valor a receber <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>`;
    openModal('panelReceivable');
  }
  let receivableActiveFilter = 'all';

  function setReceivableFilter(filter) {
    const allowed = ['all', 'pendente', 'overdue', 'recebido', 'cancelado'];
    receivableActiveFilter = allowed.includes(filter) ? filter : 'all';
    renderReceivables();
  }
  window.setReceivableFilter = setReceivableFilter;

  function renderReceivables() {
    const list = document.getElementById('receivablesList');
    const summary = document.getElementById('receivablesSummary');
    if (!list || !summary || !Array.isArray(receivables)) return;

    const search = String(document.getElementById('receivableSearch')?.value || '').trim().toLocaleLowerCase('pt-BR');
    const today = todayISO();
    const isOverdue = item => normalizeReceivableStatus(item?.status) === 'pendente' && !!item?.expectedAt && String(item.expectedAt) < today;
    const matchesFilter = item => {
      const status = normalizeReceivableStatus(item.status);
      if (receivableActiveFilter === 'overdue') return isOverdue(item);
      return receivableActiveFilter === 'all' || status === receivableActiveFilter;
    };
    const rows = receivables.filter(item => {
      if (!matchesFilter(item)) return false;
      if (!search) return true;
      return [item.person, item.desc, item.notes].some(value => String(value || '').toLocaleLowerCase('pt-BR').includes(search));
    }).slice().sort((a, b) => {
      const statusA = normalizeReceivableStatus(a.status), statusB = normalizeReceivableStatus(b.status);
      const groupA = isOverdue(a) ? 0 : statusA === 'pendente' ? 1 : statusA === 'recebido' ? 2 : 3;
      const groupB = isOverdue(b) ? 0 : statusB === 'pendente' ? 1 : statusB === 'recebido' ? 2 : 3;
      if (groupA !== groupB) return groupA - groupB;
      if (groupA <= 1) {
        const dateA = String(a.expectedAt || '9999-12-31');
        const dateB = String(b.expectedAt || '9999-12-31');
        return dateA.localeCompare(dateB) || String(a.registeredAt || '').localeCompare(String(b.registeredAt || ''));
      }
      const dateA = String(a.receivedAt || a.updatedAt || a.registeredAt || '');
      const dateB = String(b.receivedAt || b.updatedAt || b.registeredAt || '');
      return dateB.localeCompare(dateA);
    });

    const totals = receivableTotalsOf(receivables);
    summary.innerHTML = `
      <article class="receivables-metric">
        <span class="receivables-metric-label">A receber</span>
        <strong class="receivables-metric-value">${fmt(totals.pendingTotal)}</strong>
        <small>${totals.pendingCount} ${totals.pendingCount === 1 ? 'registro pendente' : 'registros pendentes'}</small>
      </article>
      <article class="receivables-metric is-overdue">
        <span class="receivables-metric-label">Vencidos</span>
        <strong class="receivables-metric-value">${fmt(totals.overdueTotal)}</strong>
        <small>${totals.overdueCount} ${totals.overdueCount === 1 ? 'registro vencido' : 'registros vencidos'}</small>
      </article>
      <article class="receivables-metric is-received">
        <span class="receivables-metric-label">Recebidos</span>
        <strong class="receivables-metric-value">${fmt(totals.receivedTotal)}</strong>
        <small>${totals.receivedCount} ${totals.receivedCount === 1 ? 'registro recebido' : 'registros recebidos'}</small>
      </article>`;

    document.querySelectorAll('#viewReceivables [data-recv-filter]').forEach(button => {
      const active = button.dataset.recvFilter === receivableActiveFilter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const resultCount = document.getElementById('receivablesResultCount');
    if (resultCount) resultCount.textContent = `${rows.length} ${rows.length === 1 ? 'registro' : 'registros'}`;

    if (!rows.length) {
      const hasFilter = receivableActiveFilter !== 'all' || !!search;
      list.innerHTML = `<div class="receivables-empty"><strong>${hasFilter ? 'Nenhum resultado encontrado' : 'Nenhum valor a receber'}</strong><span>${hasFilter ? 'Tente alterar a busca ou o filtro selecionado.' : 'Cadastre um recebível para acompanhar os valores previstos.'}</span></div>`;
      return;
    }

    list.innerHTML = rows.map(item => {
      const status = normalizeReceivableStatus(item.status);
      const overdue = isOverdue(item);
      const statusLabel = overdue ? 'Vencido' : RECV_STATUS_LABEL[status];
      const expected = item.expectedAt ? escapeHTML(String(item.expectedAt).split('-').reverse().join('/')) : 'Sem vencimento';
      const registered = item.registeredAt ? escapeHTML(String(item.registeredAt).split('-').reverse().join('/')) : '—';
      const received = item.receivedAt ? escapeHTML(String(item.receivedAt).split('-').reverse().join('/')) : '';
      const safeId = escapeHTML(String(item.id || ''));
      const mainAction = status === 'pendente'
        ? '<button type="button" class="receivable-primary-action" data-recv-action="received" data-recv-id="' + safeId + '">Marcar recebido</button>'
        : '';
      const secondaryActions = status === 'pendente'
        ? '<button type="button" data-recv-action="edit" data-recv-id="' + safeId + '">Editar</button><button type="button" class="is-danger" data-recv-action="cancel" data-recv-id="' + safeId + '">Cancelar</button>'
        : '<button type="button" data-recv-action="edit" data-recv-id="' + safeId + '">Editar</button><button type="button" data-recv-action="reopen" data-recv-id="' + safeId + '">Reabrir</button>';
      const meta = status === 'recebido' ? 'Recebido em ' + (received || registered) : 'Vencimento: ' + expected;
      return `<article class="receivable-item${overdue ? ' is-overdue' : ''}">
        <div class="receivable-item-main">
          <div class="receivable-item-copy">
            <strong class="receivable-person">${escapeHTML(item.person || 'Sem pessoa')}</strong>
            <span class="receivable-description">${escapeHTML(item.desc || 'Sem descrição')}</span>
          </div>
          <div class="receivable-item-value">
            <strong>${fmt(item.amount)}</strong>
            <span class="bill-status recv-${status}${overdue ? ' overdue' : ''}">${statusLabel}</span>
          </div>
        </div>
        <div class="receivable-item-footer">
          <span class="receivable-due">${meta}</span>
          <div class="receivable-item-actions">
            ${mainAction}
            <details class="receivable-more">
              <summary aria-label="Mais ações para ${escapeHTML(item.person || 'recebível')}" title="Mais ações"><i class="fi fi-rr-menu-dots" aria-hidden="true"></i></summary>
              <div class="receivable-more-menu">${secondaryActions}</div>
            </details>
          </div>
        </div>
        ${item.notes ? '<p class="receivable-note">' + escapeHTML(item.notes) + '</p>' : ''}
      </article>`;
    }).join('');
  }
  async function saveReceivableRecord() {
    const person = document.getElementById('recvPessoa').value.trim();
    const desc = document.getElementById('recvDesc').value.trim();
    const amount = readMoneyInput('recvValor');
    const registeredAt = document.getElementById('recvDataRegistro').value || todayISO();
    const expectedAt = document.getElementById('recvDataPrevista').value || '';
    const status = normalizeReceivableStatus(document.getElementById('recvStatus').value);
    const notes = document.getElementById('recvObs').value.trim();
    if (!person || !desc) { showToast('Informe pessoa e descrição.', 'error'); return; }
    if (!(amount > 0)) { showToast('Informe um valor válido.', 'error'); return; }
    const base = {
      person: sanitizeInput(person),
      desc: sanitizeInput(desc),
      amount,
      registeredAt,
      expectedAt,
      status,
      notes: sanitizeInput(notes),
      updatedAt: new Date().toISOString()
    };
    const previousReceivables = receivables.slice();
    const action = editingReceivableId ? 'Editar' : 'Criar';
    if (editingReceivableId) {
      const idx = receivables.findIndex(r => r.id === editingReceivableId);
      if (idx >= 0) {
        const prev = receivables[idx];
        receivables[idx] = {
          ...prev,
          ...base,
          createdAt: prev.createdAt || registeredAt,
          receivedAt: status === 'recebido' ? (prev.receivedAt || todayISO()) : null,
          cancelledAt: status === 'cancelado' ? (prev.cancelledAt || todayISO()) : null,
          history: Array.isArray(prev.history) ? prev.history : []
        };
        if (prev.status !== status) {
          receivables[idx].history = [...(receivables[idx].history || []), { at: new Date().toISOString(), from: prev.status, to: status }];
        }
      } else {
        showToast('Registro não encontrado. Recarregue a página.', 'error');
        return;
      }
    } else {
      receivables.push({
        id: 'recv' + Date.now() + Math.random().toString(36).slice(2, 7),
        createdAt: registeredAt,
        receivedAt: status === 'recebido' ? todayISO() : null,
        cancelledAt: status === 'cancelado' ? todayISO() : null,
        history: [{ at: new Date().toISOString(), from: null, to: status }],
        ...base
      });
    }
    // Não cria lançamento, evento de calendário, nem altera patrimônio
      try {
        await persistAll();
        window.logEvent?.('INFO', 'Valores a Receber', action, 'Registro salvo.', { status });
        editingReceivableId = null;
        closeAllPanels();
        renderReceivables();
      } catch (err) {
        receivables = previousReceivables;
        window.logEvent?.('ERROR', 'Valores a Receber', 'Salvar', err?.message || String(err), null);
        showToast('Não foi possível salvar. Tente novamente.', 'error');
        renderReceivables();
      }
  }
  async function setReceivableStatus(id, status) {
    const idx = receivables.findIndex(r => r.id === id);
    if (idx < 0) return;
    const prev = receivables[idx];
    const next = normalizeReceivableStatus(status);
    if (normalizeReceivableStatus(prev.status) === next) return;
    receivables[idx] = {
      ...prev,
      status: next,
      updatedAt: new Date().toISOString(),
      receivedAt: next === 'recebido' ? todayISO() : null,
      cancelledAt: next === 'cancelado' ? todayISO() : null,
      history: [...(Array.isArray(prev.history) ? prev.history : []), { at: new Date().toISOString(), from: prev.status, to: next }]
    };
      try {
        await persistAll();
        window.logEvent?.('INFO', 'Valores a Receber', 'Alterar status', `${prev.status} → ${next}`, { id });
        renderReceivables();
      } catch (err) {
        receivables[idx] = prev;
        window.logEvent?.('ERROR', 'Valores a Receber', 'Alterar status', err?.message || String(err), { id });
        showToast('Não foi possível atualizar o status.', 'error');
        renderReceivables();
      }
  }
  function populateBillForm(){
    const options = banks.map(b=>`<option value="${escapeHTML(b.id)}">${escapeHTML(b.name)}</option>`).join('');
    document.getElementById('billBanco').innerHTML = `<option value="a-definir">A definir</option>${options}`;
    document.getElementById('billCategoria').innerHTML = categories.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join('');
  }
  function updateBillInstallmentFieldsVisibility(){
    const isInstallment = document.getElementById('billParcelado').value === '1';
    document.getElementById('billParcelasFields').style.display = isInstallment ? 'block' : 'none';
    document.getElementById('billFimField').style.display = isInstallment ? 'none' : '';
    if (isInstallment) document.getElementById('billTipoOcorrencia').value = 'recorrente';
  }
  function openBillModal(id=null){
    editingBillId=id; populateBillForm();
    const bill=id?recurringBills.find(x=>x.id===id):null;
    document.getElementById('billNome').value=bill?.name||'';
    document.getElementById('billTitular').value=bill?.titular||'';
    setMoneyInput('billValor', bill?.amount||0);
    document.getElementById('billTipoOcorrencia').value=bill?.recurrenceType==='nao_recorrente'?'nao_recorrente':'recorrente';
    document.getElementById('billBanco').value=bill?.bank||'a-definir';
    document.getElementById('billCategoria').value=bill?.category||categories[0]?.id||'';
    document.getElementById('billInicio').value=bill?.startDate||todayISO();
    document.getElementById('billFim').value=bill?.endDate||'';
    document.getElementById('billAtiva').value=bill?.active===false?'0':'1';
    document.getElementById('billObs').value=bill?.desc||'';
    document.getElementById('billParcelado').value=bill?.installment?'1':'0';
    document.getElementById('billParcelasTotal').value=bill?.installmentTotal||'';
    document.getElementById('billParcelaInicial').value=bill?.installmentStart||1;
    updateBillInstallmentFieldsVisibility();
    document.getElementById('panelBillTitle').innerHTML=`${bill?'Editar':'Nova'} Conta / Fatura <button type="button" class="modal-close" onclick="closeAllPanels()">×</button>`;
    document.getElementById('billSalvar').textContent=bill?'Atualizar Conta / Fatura':'Salvar Conta / Fatura';
    openModal('panelBill');
  }
  let pendingBillLaunch;

  function openBillLaunchPanel(bill, monthKey){
    if (!banks || !banks.length) { showToast('Nenhum banco cadastrado. Cadastre um banco antes de lançar.', 'error'); return; }
    pendingBillLaunch = { billId: bill.id, monthKey };
    document.getElementById('billLaunchDescription').textContent = `${bill.name} · ${fmt(bill.amount)}. O banco “A definir” é temporário; selecione o banco real antes de lançar.`;
    document.getElementById('billLaunchBank').innerHTML = banks.map(b=>`<option value="${b.id}">${escapeHTML(b.name)}</option>`).join('');
    openModal('panelBillLaunch');
  }
  async function launchBill(billId, monthKey, selectedBankId = null, btn=null){
    if(!billId || !monthKey) return;
    if(btn){ btn.disabled=true; btn.textContent='Lançando...'; }
    try {
      if(!currentUser) { showToast('Sessão expirada. Entre novamente para lançar.', 'error'); return; }
      const bill = recurringBills.find(b => b.id === billId);
      if (!bill) { showToast('Conta não encontrada.', 'error'); return; }
      if(billGeneratedForMonth(bill,monthKey)) { showToast('Esta conta já foi lançada este mês.', 'warning'); return; }
      if (bill.bank === 'a-definir' && !selectedBankId) { openBillLaunchPanel(bill, monthKey); return; }
      const confirmed = await showConfirm(`Confirmar lançamento de ${bill.name} no Livro-Caixa?`);
      if (!confirmed) return;
      const [year,month] = monthKey.split('-').map(Number);
      const date=billDueDateForMonth(bill,year,month-1);
      const bankId = selectedBankId || bill.bank;
      if (!bankId || bankId === 'a-definir') { openBillLaunchPanel(bill, monthKey); return; }
      const entry={id:'e'+Date.now()+Math.random().toString(36).slice(2,7),date,desc:bill.name,bank:bankId,category:bill.category||'',amount:Number(bill.amount)||0,type:'out',recurringBillId:bill.id};
      const previousBank = bill.bank;
      const previousGeneratedMonths = Array.isArray(bill.generatedMonths) ? bill.generatedMonths.slice() : [];
      appendEntryHistory(entry, { action: 'create', by: 'user' });
      entries.push(entry);
      bill.bank = bankId;
      bill.generatedMonths=previousGeneratedMonths.slice();
      bill.generatedMonths.push(monthKey);
      render(); renderBills();
      try {
        await persistAll();
        closeAllPanels();
        showToast(`${bill.name} lançado com sucesso`, 'success');
      } catch (err) {
        entries = entries.filter(item => item.id !== entry.id);
        bill.bank = previousBank;
        bill.generatedMonths = previousGeneratedMonths;
        showToast('Não foi possível confirmar o lançamento no servidor. A conta continua como pendente.', 'error');
        render(); renderBills();
      }
    } finally {
      if(btn){ btn.disabled=false; btn.textContent='Lançar'; }
    }
  }
  function billTitularValues() {
    const map = new Map();
    recurringBills.forEach(bill => { const value = String(bill.titular || '').trim(); if (value) { const key = value.toLocaleLowerCase('pt-BR'); if (!map.has(key)) map.set(key, value); } });
    return [...map.values()].sort((a,b) => a.localeCompare(b, 'pt-BR'));
  }
  function populateBillTitularFilter() {
    const select = document.getElementById('billTitularFilter'); if (!select) return;
    const saved = localStorage.getItem('billTitularFilter');
    const current = saved || select.value;
    const values = billTitularValues();
    select.innerHTML = '<option value="">Todos</option>' + values.map(value => `<option value="${escapeHTML(value)}">${escapeHTML(value)}</option>`).join('');
    if (values.includes(current)) select.value = current;
    else if (current) { /* saved value not in current list */ }
    select.onchange = () => { localStorage.setItem('billTitularFilter', select.value); renderBills(); };
  }
  function visibleBillsForCalendar() {
    const titular = document.getElementById('billTitularFilter')?.value || '';
    return recurringBills.filter(bill => billAppliesToMonth(bill, billViewDate.getFullYear(), billViewDate.getMonth()) && (!titular || String(bill.titular || '').trim() === titular));
  }
  function billInstallmentLabel(bill, year, month){
    if (!bill.installment || !bill.installmentTotal) return null;
    const start = new Date(bill.startDate+'T00:00:00');
    const monthsElapsed = (year - start.getFullYear())*12 + (month - start.getMonth());
    const current = (bill.installmentStart||1) + monthsElapsed;
    if (current < 1 || current > bill.installmentTotal) return null;
    return `${current}/${bill.installmentTotal}`;
  }
  function calendarBillRows() {
    const y=billViewDate.getFullYear(), m=billViewDate.getMonth(), key=billMonthKey(billViewDate);
    return visibleBillsForCalendar().map(bill => {
      const launched = billGeneratedForMonth(bill, key);
      const paidOnly = !launched && billPaidForMonth(bill, key);
      return {
        bill,
        dueDate: billDueDateForMonth(bill, y, m),
        status: billStatus(bill, key),
        launched,
        paidOnly,
        settled: launched || paidOnly,
        installmentLabel: billInstallmentLabel(bill, y, m),
        bank: bill.bank === 'a-definir' ? 'A definir' : (banks.find(x => x.id === bill.bank)?.name || 'Banco não informado')
      };
    });
  }
  function billShareText(bill) {
    const y=billViewDate.getFullYear(), m=billViewDate.getMonth();
    const due = billDueDateForMonth(bill,y,m).split('-').reverse().join('/');
    const label = billInstallmentLabel(bill,y,m);
    return `📌 HELLOUUUUUUU
— ${String(bill.titular || '').trim() || 'Olá'}
Passando pra lembrar do pagamento da ${bill.name || 'conta'}${label?` (parcela ${label})`:''} 📃

• VENCIMENTO: ${due}
VALOR: ${fmt(bill.amount)}

📤 Enviar para a chave Pix abaixo e encaminhar comprovante:

🗝️| 85981886720
🪪| ANTONIO VINICIUS P SOBRINHO
🏦| ITAU UNIBANCO S.A.`;
  }
  function openBillShare(id) { const bill = recurringBills.find(item => item.id === id); if (!bill) return; const field = document.getElementById('billShareMessage'); if (field) field.value = billShareText(bill); document.getElementById('billShareStatus').textContent = ''; openModal('panelBillShare'); }

  // Helpers de fatura no escopo global (usados por renderBills E openBillDayPanel)
  function invoiceDisplayTotalFor(row, titularFilter) {
    const tf = titularFilter != null ? titularFilter : (document.getElementById('billTitularFilter')?.value || '');
    if (tf) return (row.breakdown || []).reduce((sum, b) => sum + Number(b.total || 0), 0);
    return Number(row.invoice?.total || 0);
  }
  function invoiceSettled(row) {
    return Array.isArray(row.breakdown) && row.breakdown.length > 0 && row.breakdown.every(b => b.status === 'Pago');
  }
  function invoiceOverdue(row) {
    return !invoiceSettled(row) && String(row.dueDate) < todayISO();
  }
  function invoicePending(row) {
    return !invoiceSettled(row) && !invoiceOverdue(row);
  }

  function renderBills(){
    const y=billViewDate.getFullYear(), m=billViewDate.getMonth(), key=billMonthKey(billViewDate);
    document.getElementById('billMonthLabel').textContent=billViewDate.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
    populateBillTitularFilter();
    const titularFilter = document.getElementById('billTitularFilter')?.value || '';
    const statusFilter = document.getElementById('billsStatusFilter')?.value || '';
    const rows=calendarBillRows();
    
    // Buscar faturas do mês atual + mês anterior (para mostrar faturas vencidas que não foram pagas)
    let allInvoiceRows=[];
    try { 
      allInvoiceRows = calendarInvoiceRows(y,m); 
      // Também buscar mês anterior para faturas vencidas não pagas
      const prevM = m === 0 ? 11 : m - 1;
      const prevY = m === 0 ? y - 1 : y;
      let prevInvoiceRows = [];
      try { prevInvoiceRows = calendarInvoiceRows(prevY, prevM); } catch { prevInvoiceRows = []; }
      allInvoiceRows = [...allInvoiceRows, ...prevInvoiceRows];
    } catch { allInvoiceRows = []; }
    
    const invoiceRows=titularFilter?allInvoiceRows.map(inv=>({...inv, breakdown:inv.breakdown.filter(b=>b.titular===titularFilter)})).filter(inv=>inv.breakdown.length):allInvoiceRows;
    const invoiceDisplayTotal = (row) => {
      try { return invoiceDisplayTotalFor(row, titularFilter); } catch { return 0; }
    };

    const matchBillStatus = (row) => {
      if (!statusFilter) return true;
      if (statusFilter === 'pago') return !!row.settled;
      if (statusFilter === 'atrasado') return !row.settled && row.status === 'Atrasado';
      if (statusFilter === 'pendente') return !row.settled && row.status === 'Pendente';
      return true;
    };
    const matchInvStatus = (row) => {
      if (!statusFilter) return true;
      if (statusFilter === 'pago') return invoiceSettled(row);
      if (statusFilter === 'atrasado') return invoiceOverdue(row);
      if (statusFilter === 'pendente') return invoicePending(row);
      return true;
    };

    const openBillRows = rows.filter(r => !r.settled && matchBillStatus(r));
    const paidBillRows = rows.filter(r => r.settled && (statusFilter === '' || statusFilter === 'pago'));
    const openInvoiceRows = invoiceRows.filter(r => !invoiceSettled(r) && matchInvStatus(r));
    const paidInvoiceRows = invoiceRows.filter(r => invoiceSettled(r) && (statusFilter === '' || statusFilter === 'pago'));

    const unsettled=rows.filter(row=>!row.settled);
    const settledCount=rows.filter(row=>row.settled).length + invoiceRows.filter(invoiceSettled).length;
    const paidTotal=rows.filter(row=>row.settled).reduce((sum,row)=>sum+Number(row.bill.amount||0),0)+invoiceRows.filter(invoiceSettled).reduce((sum,row)=>sum+invoiceDisplayTotal(row),0);
    const overdueRows=unsettled.filter(row=>row.status==='Atrasado'), overdueInvoices=invoiceRows.filter(invoiceOverdue);
    const pendingRows=unsettled.filter(row=>row.status!=='Atrasado'), pendingInvoices=invoiceRows.filter(invoicePending);
    const overdueTotal=overdueRows.reduce((sum,row)=>sum+Number(row.bill.amount||0),0)+overdueInvoices.reduce((sum,row)=>sum+invoiceDisplayTotal(row),0);
    const pendingTotal=pendingRows.reduce((sum,row)=>sum+Number(row.bill.amount||0),0)+pendingInvoices.reduce((sum,row)=>sum+invoiceDisplayTotal(row),0);
    const pendingCount=pendingRows.length+pendingInvoices.length, overdueCount=overdueRows.length+overdueInvoices.length;
    document.getElementById('billsSummary').innerHTML=`<div class="bills-summary-grid">
      <div class="balance-card"><span class="label">A vencer</span><span class="amount">${fmt(pendingTotal)}</span><small>${pendingCount} compromisso(s)</small></div>
      <div class="balance-card"><span class="label">Vencido</span><span class="amount">${fmt(overdueTotal)}</span><small>${overdueCount} compromisso(s)</small></div>
      <div class="balance-card"><span class="label">Pago</span><span class="amount">${fmt(paidTotal)}</span><small>${settledCount} compromisso(s)</small></div>
    </div>`;

    if (billSelectedDate && !billSelectedDate.startsWith(`${y}-${String(m+1).padStart(2,'0')}-`)) billSelectedDate='';
    const first=new Date(y,m,1).getDay(), days=new Date(y,m+1,0).getDate(), names=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']; let html=names.map(n=>`<div class="bill-weekday">${n}</div>`).join('');
    for(let i=0;i<first;i++) html+=`<div class="bill-day muted" aria-hidden="true"></div>`;
    const today=todayISO();
    for(let d=1;d<=days;d++){
      const date=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const events=rows.filter(row=>row.dueDate===date), invEvents=invoiceRows.filter(row=>row.dueDate===date), count=events.length+invEvents.length;
      const indicators=[
        ...events.map(row=>({className:row.settled?'paid':'',title:`${escapeHTML(row.bill.name)}${row.installmentLabel?' · Parcela '+row.installmentLabel:''} · ${fmt(row.bill.amount)} · ${escapeHTML(row.status)}`})),
        ...invEvents.map(row=>({className:`card-invoice ${invoiceSettled(row)?'paid':''}`,title:`Fatura ${escapeHTML(row.card.name)} · ${fmt(invoiceDisplayTotal(row))}`}))
      ];
      const visibleIndicators=indicators.slice(0,2).map(item=>`<span class="bill-event ${item.className}" title="${item.title}"></span>`).join('');
      const hiddenCount=Math.max(0,count-2);
      const indicatorMarkup=count?`<span class="bill-day-indicators" aria-hidden="true">${visibleIndicators}${hiddenCount?`<span class="bill-event-overflow">+${hiddenCount}</span>`:''}</span>`:'';
      html+=`<button type="button" class="bill-day ${date===today?'today':''} ${date===billSelectedDate?'selected':''}" data-date="${date}" aria-pressed="${date===billSelectedDate}" aria-label="${d} de ${billViewDate.toLocaleDateString('pt-BR',{month:'long'})}, ${count} compromisso(s)" onclick="openBillDayPanel('${date}')"><span class="bill-day-num">${d}</span>${indicatorMarkup}</button>`;
    }
    document.getElementById('billCalendar').innerHTML=html;
    const agendaTitle=document.getElementById('billAgendaTitle'), agendaHint=document.getElementById('billAgendaHint'), showAll=document.getElementById('btnBillShowAll');
    if(agendaTitle) agendaTitle.textContent=billSelectedDate?'Compromissos do dia':'Agenda de vencimentos';
    if(billSelectedDate){
      const dayBills=rows.filter(row=>row.dueDate===billSelectedDate);
      const dayInvoices=invoiceRows.filter(row=>row.dueDate===billSelectedDate);
      const dayPaid=dayBills.filter(row=>row.settled).length+dayInvoices.filter(invoiceSettled).length;
      const dayCount=dayBills.length+dayInvoices.length;
      const dayLabel=new Date(billSelectedDate+'T00:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'});
      if(agendaHint) agendaHint.textContent=dayCount ? dayLabel+' · '+dayCount+' compromisso(s) · '+dayPaid+' pago(s) · '+(dayCount-dayPaid)+' em aberto' : dayLabel+' · Nenhum compromisso registrado.';
    }else if(agendaHint) agendaHint.textContent='Compromissos do mês em ordem de vencimento.';
    if(showAll) showAll.hidden=!billSelectedDate;

    const renderBillItem = (row) => {
      const b = row.bill;
      const statusClass = row.settled ? 'is-paid' : (row.status === 'Atrasado' ? 'overdue' : '');
      const statusLabel = row.status === 'Pago — não lançado' ? 'Pago' : (row.status === 'Lançado' ? 'Lançado' : row.status);
      const payBtn = row.launched ? '' : (row.paidOnly
        ? `<button type="button" class="bill-action-btn" onclick="unmarkBillPaid('${b.id}','${key}',this)">Desmarcar pago</button>`
        : `<button type="button" class="bill-action-btn" onclick="markBillPaid('${b.id}','${key}',this)">Marcar pago</button>`);
      const dueLabel = row.dueDate.split('-').reverse().join('/');
      const meta = [
        `Venc. ${dueLabel}`,
        b.recurrenceType === 'nao_recorrente' ? 'Não recorrente' : (row.installmentLabel ? 'Parcelada' : 'Recorrente'),
        'Banco: ' + escapeHTML(row.bank),
        b.titular ? 'Titular: ' + escapeHTML(b.titular) : ''
      ].filter(Boolean).join(' · ');
      return `<div class="bill-list-item commitment-card is-recurring" data-due-date="${row.dueDate}">
        <div class="commitment-card-head">
          <strong class="commitment-card-title">${escapeHTML(b.name)}${row.installmentLabel ? ` · ${escapeHTML(row.installmentLabel)}` : ''}</strong>
          <div class="bill-card-status-actions">
            <span class="bill-status ${statusClass}">${statusLabel}</span>
            <div class="bill-more-wrap">
              <button type="button" class="bill-action-btn bill-more-button" aria-label="Mais opções" aria-haspopup="true" aria-expanded="false" onclick="toggleBillMenu('${b.id}')">•••</button>
              <div class="bill-more-menu" id="bill-more-${b.id}" hidden>
                <button type="button" onclick="openBillShare('${b.id}');closeBillMenus()">Compartilhar</button>
                <button type="button" onclick="editBill('${b.id}');closeBillMenus()">Editar</button>
                <button type="button" class="bill-action-danger" onclick="deleteBill('${b.id}');closeBillMenus()">Excluir</button>
              </div>
            </div>
          </div>
          <div class="bill-list-item-amount">${fmt(b.amount)}</div>
          <div class="commitment-card-main">
            <div class="hint">${meta}</div>
          </div>
        </div>
        <div class="bill-actions commitment-actions">
          <button type="button" class="bill-action-btn primary-outline" onclick="launchBill('${b.id}','${key}',null,this)" ${row.launched ? 'disabled' : ''}>${row.launched ? 'Já lançada' : 'Lançar'}</button>
          ${payBtn}
        </div>
      </div>`;
    };

    const renderInvoiceItem = (row) => {
      const dueLabel = row.dueDate.split('-').reverse().join('/');
      const displayTotal = invoiceDisplayTotal(row);
      const settled = invoiceSettled(row);
      const statusLabel = settled ? 'Pago' : (invoiceOverdue(row) ? 'Atrasado' : 'Pendente');
      const statusClass = settled ? 'is-paid' : (invoiceOverdue(row) ? 'overdue' : '');
      const titulars = Array.isArray(row.breakdown) ? row.breakdown : [];

      const actionPair = (b) => {
        const safeTitular = escapeHTML(b.titular || '').replace(/'/g, "\\'");
        const cid = row.card.id;
        const pk = row.closingPeriodKey;
        const total = Number(b.total || 0);
        const remaining = Number(b.remaining != null ? b.remaining : b.total || 0);
        if (b.status === 'Pago' && !b.paidOnly) {
          return `
            <button type="button" class="bill-action-btn primary-outline" disabled>Já lançada</button>
            <button type="button" class="bill-action-btn" disabled>Pago</button>
            <button type="button" class="bill-action-btn" onclick="shareInvoiceTitular('${cid}','${pk}','${safeTitular}',${total})">Compartilhar</button>
            <button type="button" class="bill-action-btn bill-more-button" disabled aria-hidden="true">•••</button>`;
        }
        if (b.status === 'Pago' && b.paidOnly) {
          return `
            <button type="button" class="bill-action-btn primary-outline" onclick="recordInvoicePayment('${cid}','${pk}','${safeTitular}',${total},${total},this)">Lançar</button>
            <button type="button" class="bill-action-btn" onclick="unmarkInvoicePaidOnly('${cid}','${pk}','${safeTitular}')">Desmarcar pago</button>
            <button type="button" class="bill-action-btn" onclick="shareInvoiceTitular('${cid}','${pk}','${safeTitular}',${total})">Compartilhar</button>
            <button type="button" class="bill-action-btn bill-more-button" disabled aria-hidden="true">•••</button>`;
        }
        return `
            <button type="button" class="bill-action-btn primary-outline" onclick="recordInvoicePayment('${cid}','${pk}','${safeTitular}',${total},${remaining},this)">Lançar</button>
            <button type="button" class="bill-action-btn" onclick="markInvoicePaidOnly('${cid}','${pk}','${safeTitular}',${total})">Marcar pago</button>
            <button type="button" class="bill-action-btn" onclick="shareInvoiceTitular('${cid}','${pk}','${safeTitular}',${total})">Compartilhar</button>
            <button type="button" class="bill-action-btn bill-more-button" disabled aria-hidden="true">•••</button>`;
      };

      const carriedOut = Number(row.invoice?.carriedOut || 0);
      const carriedBadge = carriedOut > 0.004
        ? `<span class="bill-status is-carried" title="Saldo em aberto levado para a fatura seguinte">Seguinte</span>`
        : '';

      // 1 titular: idêntico à conta (sem bloco interno extra)
      if (titulars.length <= 1) {
        const b = titulars[0] || { titular: '', total: displayTotal, status: statusLabel, remaining: displayTotal, carry: 0 };
        const carryLine = Number(b.carry || 0) > 0.004
          ? `<div class="hint invoice-carry-line">Saldo anterior em aberto: <strong>${fmt(b.carry)}</strong></div>`
          : '';
        const meta = [
          `Venc. ${dueLabel}`,
          'Cartão',
          b.titular ? ('Titular: ' + escapeHTML(b.titular)) : ''
        ].filter(Boolean).join(' · ');
        return `<div class="bill-list-item commitment-card is-invoice" data-due-date="${row.dueDate}" id="invoice-detail-${escapeHTML(row.card.id)}">
          <div class="commitment-card-head">
            <strong class="commitment-card-title">Fatura ${escapeHTML(row.card.name)}</strong>
            <div class="bill-card-status-actions"><span class="bill-status ${statusClass}">${statusLabel}</span>${carriedBadge}</div>
            <div class="bill-list-item-amount">${fmt(displayTotal)}</div>
            <div class="commitment-card-main">
              ${carryLine}
              <div class="hint">${meta}</div>
            </div>
          </div>
          <div class="bill-actions commitment-actions">${actionPair(b)}</div>
        </div>`;
      }

      // N titulares: mesmo card, sublinhas só com meta + mesma grade full-width
      const blocks = titulars.map(b => {
        const carryLine = Number(b.carry || 0) > 0.004
          ? `<div class="hint invoice-carry-line">Saldo anterior em aberto: <strong>${fmt(b.carry)}</strong></div>`
          : '';
        return `<div class="commitment-subblock">
          <div class="hint"><strong>${escapeHTML(b.titular || 'Sem titular')}</strong> · ${fmt(b.total)} · ${escapeHTML(b.status)}</div>
          ${carryLine}
          <div class="bill-actions commitment-actions">${actionPair(b)}</div>
        </div>`;
      }).join('');
      return `<div class="bill-list-item commitment-card is-invoice" data-due-date="${row.dueDate}" id="invoice-detail-${escapeHTML(row.card.id)}">
        <div class="commitment-card-head">
          <strong class="commitment-card-title">Fatura ${escapeHTML(row.card.name)}</strong>
          <div class="bill-card-status-actions"><span class="bill-status ${statusClass}">${statusLabel}</span>${carriedBadge}</div>
          <div class="bill-list-item-amount">${fmt(displayTotal)}</div>
          <div class="commitment-card-main">
            <div class="hint">Venc. ${dueLabel} · Cartão · ${titulars.length} titulares</div>
          </div>
        </div>
        <div class="commitment-subblocks">${blocks}</div>
      </div>`;
    };

    const renderChronological = (billRows, invoiceList) => [
      ...billRows.map(row => ({ date: row.dueDate, html: renderBillItem(row) })),
      ...invoiceList.map(row => ({ date: row.dueDate, html: renderInvoiceItem(row) }))
    ].sort((a,b) => a.date.localeCompare(b.date)).map(item => item.html).join('');
    const allPeriodCount=rows.length+invoiceRows.length;
    const filteredPeriodCount=openBillRows.length+paidBillRows.length+openInvoiceRows.length+paidInvoiceRows.length;
    const hasPaid=paidBillRows.length+paidInvoiceRows.length>0;
    let listHtml='';
    if(statusFilter==='pago'){
      listHtml=renderChronological(paidBillRows,paidInvoiceRows);
    }else{
      listHtml=renderChronological(openBillRows,openInvoiceRows);
      if(statusFilter===''&&hasPaid){
        const paidInner=renderChronological(paidBillRows,paidInvoiceRows);
        listHtml+='<details class="bills-paid-accordion"><summary>Pagas ('+(paidBillRows.length+paidInvoiceRows.length)+')</summary><div class="bills-paid-body">'+paidInner+'</div></details>';
      }
    }
    const listEl=document.getElementById('billList');
    if(listEl){
      listEl.innerHTML=listHtml;
      listEl.querySelectorAll('[data-due-date]').forEach(item=>{if(billSelectedDate&&item.dataset.dueDate!==billSelectedDate)item.hidden=true;});
      const accordion=listEl.querySelector('.bills-paid-accordion');
      if(accordion&&billSelectedDate&&!accordion.querySelector('[data-due-date]:not([hidden])'))accordion.hidden=true;
      if(!listEl.querySelector('[data-due-date]:not([hidden])')){
        const dayTotal=billSelectedDate?(rows.filter(row=>row.dueDate===billSelectedDate).length+invoiceRows.filter(row=>row.dueDate===billSelectedDate).length):allPeriodCount;
        let emptyMessage;
        if(dayTotal===0) emptyMessage=billSelectedDate?'Nenhum compromisso registrado neste dia.':'Nenhum compromisso cadastrado neste mês.';
        else if(statusFilter&&filteredPeriodCount===0) emptyMessage='Nenhum compromisso corresponde ao filtro de estado atual.';
        else if(billSelectedDate) emptyMessage='Não há compromissos deste dia com os filtros atuais.';
        else emptyMessage='Nenhum compromisso corresponde aos filtros atuais.';
        listEl.innerHTML='<div class="empty">'+emptyMessage+'</div>';
      }
    }
  }
  function selectBillCalendarDay(date){billSelectedDate=billSelectedDate===date?'':date;renderBills();}
  function showAllBillDays(){billSelectedDate='';renderBills();}
  window.selectBillCalendarDay=selectBillCalendarDay;
  window.showAllBillDays=showAllBillDays;
  window.openBillDayPanel=openBillDayPanel;
  window.closeBillDayPanel=closeBillDayPanel;
  document.addEventListener('click',event=>{if(event.target.closest('#btnBillShowAll'))showAllBillDays();});

  function closeBillDayPanel() {
    document.getElementById('bill-day-panel')?.remove();
  }

  function openBillDayPanel(date) {
    closeBillDayPanel();
    const parts = String(date).split('-');
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;

    const billRows = calendarBillRows().filter(row => row.dueDate === date);
    
    // Buscar faturas do mês atual + mês anterior
    let allInvoices = [];
    try { 
      allInvoices = calendarInvoiceRows(y, m); 
      // Também buscar mês anterior para faturas vencidas não pagas
      const prevM = m === 0 ? 11 : m - 1;
      const prevY = m === 0 ? y - 1 : y;
      let prevInvoices = [];
      try { prevInvoices = calendarInvoiceRows(prevY, prevM); } catch { prevInvoices = []; }
      allInvoices = [...allInvoices, ...prevInvoices];
    } catch { allInvoices = []; }
    
    const titularFilter = document.getElementById('billTitularFilter')?.value || '';
    const invoiceRows = titularFilter
      ? allInvoices.map(inv => ({
          ...inv,
          breakdown: inv.breakdown.filter(b => b.titular === titularFilter)
        })).filter(inv => inv.breakdown.length)
      : allInvoices;

    const dayInvoices = invoiceRows.filter(row => row.dueDate === date);

    const dayLabel = new Date(`${date}T00:00:00`).toLocaleDateString('pt-BR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const billItems = billRows.map(row => {
      const status = row.status === 'Pago — não lançado' ? 'Pago' : row.status;
      const installment = row.installmentLabel
        ? ` · Parcela ${escapeHTML(row.installmentLabel)}`
        : '';

      return `<div class="bill-day-panel-item">
        <div>
          <strong>${escapeHTML(row.bill.name)}${installment}</strong>
          <span>${fmt(row.bill.amount)} · ${escapeHTML(status)}</span>
        </div>
        <span class="bill-day-panel-type">Conta</span>
      </div>`;
    }).join('');

    const invoiceItems = dayInvoices.map(row => {
      const settled = invoiceSettled(row);
      const status = settled
        ? 'Pago'
        : (invoiceOverdue(row) ? 'Atrasado' : 'Pendente');
      const total = invoiceDisplayTotalFor(row, titularFilter);
      const carry = titularFilter
        ? (row.breakdown || []).reduce((sum, b) => sum + Number(b.carry || 0), 0)
        : Number(row.invoice?.carry || 0);
      const carryText = carry > 0.004 ? ` · anterior ${fmt(carry)}` : '';

      return `<div class="bill-day-panel-item">
        <div>
          <strong>Fatura ${escapeHTML(row.card.name)}</strong>
          <span>${fmt(total)}${carryText} · ${status}</span>
        </div>
        <span class="bill-day-panel-type">Cartão</span>
      </div>`;
    }).join('');

    const items = billItems + invoiceItems;

    const overlay = document.createElement('div');
    overlay.id = 'bill-day-panel';
    overlay.className = 'modal-overlay open';

    overlay.innerHTML = `
      <div class="panel bill-day-panel-card open" role="dialog" aria-modal="true" aria-label="Compromissos do dia">
        <h3>
          <div>
            <span class="bill-day-panel-kicker">Contas e faturas</span>
            <div class="bill-day-panel-date">${dayLabel}</div>
          </div>
          <button type="button" class="modal-close" onclick="closeBillDayPanel()" aria-label="Fechar">×</button>
        </h3>

        <div class="bill-day-panel-body">
          ${items || '<div class="bill-day-panel-empty">Nenhuma conta ou fatura neste dia.</div>'}
        </div>
      </div>`;

    document.body.appendChild(overlay);
    overlay.onclick = (e) => { if (e.target === overlay) closeBillDayPanel(); };
  }

function billsExportRows() {
    const titularFilter = document.getElementById('billTitularFilter')?.value || '';
    const rows = calendarBillRows().map(({bill,dueDate,status,launched,bank}) => ({ 'Conta/Fatura': bill.name || '', 'Titular': bill.titular || '', 'Valor': Number(bill.amount || 0), 'Vencimento': dueDate.split('-').reverse().join('/'), 'Banco': bank, 'Status': status, 'Recorrente': bill.recurrenceType === 'nao_recorrente' ? 'Não' : 'Sim', 'Periodicidade': bill.frequency === 'once' ? 'Única' : 'Mensal', 'Observação': bill.desc || '' }));
    let invoiceRows = [];
    try { 
      invoiceRows = calendarInvoiceRows(billViewDate.getFullYear(), billViewDate.getMonth()); 
      // Também buscar mês anterior
      const y = billViewDate.getFullYear(), m = billViewDate.getMonth();
      const prevM = m === 0 ? 11 : m - 1;
      const prevY = m === 0 ? y - 1 : y;
      let prevInvoiceRows = [];
      try { prevInvoiceRows = calendarInvoiceRows(prevY, prevM); } catch { prevInvoiceRows = []; }
      invoiceRows = [...invoiceRows, ...prevInvoiceRows];
    } catch (err) { }
    invoiceRows.forEach(row => {
      const breakdown = (Array.isArray(row.breakdown) ? row.breakdown : []).filter(b => !titularFilter || String(b.titular || '').trim() === titularFilter);
      if (titularFilter && !breakdown.length) return;
      const filteredRow = { ...row, breakdown };
      const settled = invoiceSettled(filteredRow);
      const overdue = invoiceOverdue(filteredRow);
      const vencimento = String(row.dueDate || '').split('-').reverse().join('/');
      const banco = cardBankName(row.card);
      const items = breakdown.length ? breakdown : [{ titular: '', total: Number(row.invoice?.payableTotal || row.invoice?.total || 0), count: Number(row.invoice?.count || 0), carry: Number(row.invoice?.carry || 0) }];
      items.forEach(b => {
        const status = (b.status === 'Pago' || settled) ? 'Pago' : (overdue ? 'Atrasado' : (b.status || 'Pendente'));
        const obs = [];
        if (Number(b.count || 0) > 0) obs.push(`${b.count} compra(s) no período`);
        if (Number(b.carry || 0) > 0.004) obs.push(`Saldo anterior em aberto: ${fmt(b.carry)}`);
        rows.push({ 'Conta/Fatura': `Fatura ${row.card?.name || ''}`, 'Titular': b.titular || '', 'Valor': Number(b.total || 0), 'Vencimento': vencimento, 'Banco': banco, 'Status': status, 'Recorrente': 'Não', 'Periodicidade': 'Mensal', 'Observação': obs.join(' · ') });
      });
    });
    return rows;
  }
  function exportBillsXlsx() { const rows=billsExportRows(); if (!window.XLSX) { showToast('A biblioteca de Excel não está disponível.', 'error'); return; } const sheet=XLSX.utils.json_to_sheet(rows); sheet['!cols']=[{wch:24},{wch:18},{wch:13},{wch:14},{wch:22},{wch:14},{wch:12},{wch:15},{wch:36}];     const book=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book,sheet,'Calendário'); XLSX.writeFile(book,`calendario-${billMonthKey(billViewDate)}.xlsx`); }
  function exportBillsPdf() { const rows=billsExportRows(); const Pdf=window.jspdf?.jsPDF; if (!Pdf) { showToast('A biblioteca de PDF não está disponível.', 'error'); return; }     const doc=new Pdf({unit:'pt',format:'a4'}); const margin=36; let y=42; doc.setFont('helvetica','bold'); doc.setFontSize(17); doc.text('Calendário financeiro',margin,y); y+=22; doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.text(`Período: ${billViewDate.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}`,margin,y); doc.text(`Total de contas/faturas: ${rows.length} · Total previsto: ${fmt(rows.reduce((sum,row)=>sum+Number(row.Valor||0),0))}`,margin,y+14); y+=38; doc.setFontSize(8); rows.forEach(row=>{ if(y>760){doc.addPage();y=42;} const line=`${row['Vencimento']} · ${row['Conta/Fatura']} · ${row['Titular']||'Sem titular'} · ${fmt(row['Valor'])} · ${row['Status']}`; doc.text(doc.splitTextToSize(line,520),margin,y); y+=14; }); doc.save(`calendario-${billMonthKey(billViewDate)}.pdf`); }

  // Wiring de contas/faturas (extraído de 99-init.js; estado pendingBillLaunch já é local deste módulo)
  document.getElementById('billParcelado')?.addEventListener('change', updateBillInstallmentFieldsVisibility);
  window.editBill = id => openBillModal(id);
  window.deleteBill = async id => { if(!await showConfirm('Excluir esta conta/fatura? Os lançamentos já gerados no Livro-Caixa serão mantidos.')) return; const bill = recurringBills.find(b => b.id === id); recurringBills=recurringBills.filter(b=>b.id!==id); await persistAll(); window.logEvent('INFO', 'Contas', 'Excluir conta/fatura', 'Conta/fatura excluída.', { id: id, nome: bill?.name, valor: bill?.amount, tipo: bill?.type, recorrencia: bill?.recurrence, banco: bill?.bank }); renderBills(); };

  /* launchBill é função global declarada neste módulo (assinatura billId, monthKey, selectedBankId, btn).
     NÃO criar wrapper que chame window.launchBill de dentro de window.launchBill (recursão/RangeError). */
  window.launchBill = launchBill;
  document.getElementById('billLaunchConfirm')?.addEventListener('click', async () => {
    if (!pendingBillLaunch) return;
    const { billId, monthKey } = pendingBillLaunch;
    const bankId = document.getElementById('billLaunchBank').value;
    pendingBillLaunch = null;
    if (billId) await launchBill(billId, monthKey, bankId);
  });
  window.openBillShare = openBillShare;

  /* billTitularFilter: populateBillTitularFilter já atribui select.onchange (persistência + renderBills). */
  document.getElementById('billsStatusFilter')?.addEventListener('change', renderBills);
  document.getElementById('btnExportBillsPdf')?.addEventListener('click', exportBillsPdf);
  document.getElementById('btnExportBillsXlsx')?.addEventListener('click', exportBillsXlsx);
  document.getElementById('btnCopyBillShare')?.addEventListener('click', async () => { const text=document.getElementById('billShareMessage').value; try { await navigator.clipboard.writeText(text); } catch (err) { const field=document.getElementById('billShareMessage'); field.focus(); field.select(); document.execCommand('copy'); } document.getElementById('billShareStatus').textContent='Mensagem copiada. Nenhum envio foi realizado.'; });
  document.getElementById('btnNativeBillShare')?.addEventListener('click', async () => { const text=document.getElementById('billShareMessage').value; try { if (navigator.share) await navigator.share({title:'Lembrete de pagamento',text}); else { await navigator.clipboard.writeText(text); document.getElementById('billShareStatus').textContent='Compartilhamento nativo indisponível; mensagem copiada.'; } } catch (err) { if (err?.name !== 'AbortError') document.getElementById('billShareStatus').textContent='Compartilhamento cancelado ou indisponível.'; } });

  window.openBillDayPanel = openBillDayPanel;
  window.closeBillDayPanel = closeBillDayPanel;

  // Navegação de mês do calendário (extraído de 99-init.js)
  document.getElementById('btnBillPrev')?.addEventListener('click', () => { billViewDate.setDate(1); billViewDate.setMonth(billViewDate.getMonth()-1); renderBills(); });
  document.getElementById('btnBillNext')?.addEventListener('click', () => { billViewDate.setDate(1); billViewDate.setMonth(billViewDate.getMonth()+1); renderBills(); });
  document.getElementById('btnBillsToday')?.addEventListener('click', () => { billViewDate = new Date(); renderBills(); });
  window.markBillPaid = markBillPaid;
  window.unmarkBillPaid = unmarkBillPaid;

  // Salvar conta/fatura (extraído de 99-init.js)
  document.getElementById('billSalvar')?.addEventListener('click', async () => {
    const name=document.getElementById('billNome').value.trim(); const amount=readMoneyInput('billValor');
    if(!name){alert('Informe o nome da conta ou fatura.');return;}
    if(!(amount>0)){alert('Informe um valor válido.');return;}
    const isInstallment = document.getElementById('billParcelado').value === '1';
    const recurrenceType=isInstallment?'recorrente':document.getElementById('billTipoOcorrencia').value; const startDate=document.getElementById('billInicio').value||todayISO();
    let installmentTotal=null, installmentStart=null, endDate=recurrenceType==='nao_recorrente'?'':document.getElementById('billFim').value||'';
    if(isInstallment){
      installmentTotal=Number(document.getElementById('billParcelasTotal').value);
      installmentStart=Number(document.getElementById('billParcelaInicial').value)||1;
      if(!(installmentTotal>=2)){alert('Informe o número total de parcelas (mínimo 2).');return;}
      if(!(installmentStart>=1&&installmentStart<=installmentTotal)){alert('A parcela inicial deve estar entre 1 e o número total de parcelas.');return;}
      const start=new Date(startDate+'T00:00:00'); const monthsRemaining=installmentTotal-installmentStart;
      const endDateObj=new Date(start.getFullYear(), start.getMonth()+monthsRemaining, start.getDate());
      endDate=`${endDateObj.getFullYear()}-${String(endDateObj.getMonth()+1).padStart(2,'0')}-${String(endDateObj.getDate()).padStart(2,'0')}`;
    }
    const titular=document.getElementById('billTitular').value.trim(); const record={name,titular,amount,bank:document.getElementById('billBanco').value,category:document.getElementById('billCategoria').value,startDate,endDate,active:document.getElementById('billAtiva').value==='1',desc:document.getElementById('billObs').value.trim(),frequency:recurrenceType==='nao_recorrente'?'once':'monthly',recurrenceType,installment:isInstallment,installmentTotal,installmentStart};
    const action = editingBillId ? 'bill.update' : 'bill.create';
    try {
      if(editingBillId){ const idx=recurringBills.findIndex(b=>b.id===editingBillId); if(idx>=0) recurringBills[idx]={...recurringBills[idx],...record, paidMonths: Array.isArray(recurringBills[idx].paidMonths) ? recurringBills[idx].paidMonths : [], generatedMonths: Array.isArray(recurringBills[idx].generatedMonths) ? recurringBills[idx].generatedMonths : [] }; } else recurringBills.push({id:'bill'+Date.now()+Math.random().toString(36).slice(2,7),createdAt:todayISO(),generatedMonths:[],paidMonths:[],...record});
      await persistAll(); editingBillId=null; closeAllPanels(); renderBills(); simpleLog?.info?.(action, action === 'bill.update' ? 'Conta/fatura atualizada.' : 'Conta/fatura criada.', { recorrencia: recurrenceType, parcelado: isInstallment ? 'sim' : 'nao' });
    } catch (err) { simpleLog?.error?.(action, 'Falha ao salvar conta/fatura.', err); alert('Não foi possível salvar a conta/fatura.'); }
  });

  // Wiring de recebíveis (extraído de 99-init.js; estado em 25-bills)
  window.editReceivable = id => openReceivableModal(id);
  window.markReceivableReceived = id => setReceivableStatus(id, 'recebido');
  window.cancelReceivable = id => {
    if (!confirm('Cancelar este valor a receber? O registro permanece no histórico com status Cancelado.')) return;
    setReceivableStatus(id, 'cancelado');
  };
  window.reopenReceivable = id => setReceivableStatus(id, 'pendente');
  document.getElementById('recvSalvar')?.addEventListener('click', () => saveReceivableRecord());
  document.getElementById('receivableSearch')?.addEventListener('input', () => renderReceivables());
  document.getElementById('viewReceivables')?.addEventListener('click', event => {
    const filter = event.target?.closest?.('[data-recv-filter]');
    if (filter) window.setReceivableFilter?.(filter.dataset.recvFilter);
  });
  document.getElementById('receivablesList')?.addEventListener('click', event => {
    const btn = event.target?.closest?.('[data-recv-action]');
    if (!btn) return;
    const id = btn.getAttribute('data-recv-id');
    const action = btn.getAttribute('data-recv-action');
    if (action === 'received') window.markReceivableReceived(id);
    else if (action === 'cancel') window.cancelReceivable(id);
    else if (action === 'reopen') window.reopenReceivable(id);
    else if (action === 'edit') window.editReceivable(id);
  });
  document.getElementById('btnNewReceivable')?.addEventListener('click', () => openReceivableModal());
