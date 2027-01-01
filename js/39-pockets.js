/* LIVRO-CAIXA · js/39-pockets.js — caixinhas: saldos, lista, detalhe e movimentações (DOM + estado global). */

  function renderPocketBalances() {
    const strip = document.getElementById('pocketBalanceStrip');
    if (!strip) return;
    const moves = yieldsLog.filter(y => y && y.targetType === 'pocket');
    const periodMoves = moves.filter(periodMatchesMovement);
    const total = totalPocketBalance();
    const earningsOf = list => list.filter(y => (y.kind || 'rendimento') === 'rendimento' && !y.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(y.desc || ''))).reduce((s,y) => s + (Number(y.amount)||0), 0);
    const earnings = earningsOf(moves);
    const earningsPeriod = earningsOf(periodMoves);
    const saved = total - earnings;
    const totalClass = total >= 0 ? 'pockets-strip-total-balance is-positive' : 'pockets-strip-total-balance is-negative';
    const earningsClass = earnings >= 0 ? 'pockets-strip-earnings-value is-positive' : 'pockets-strip-earnings-value is-negative';
    strip.innerHTML = `
      <article class="pockets-strip-total">
        <p class="pockets-strip-total-label">Saldo total</p>
        <p class="${totalClass}">${fmt(total)}</p>
        <p class="pockets-strip-total-meta">Soma de todas as caixinhas</p>
      </article>
      <article class="pockets-strip-earnings">
        <span class="pockets-strip-earnings-icon" aria-hidden="true"><i class="fi fi-rr-arrow-trend-up"></i></span>
        <div class="pockets-strip-earnings-copy">
          <p class="pockets-strip-earnings-label">Rendimentos</p>
          <p class="pockets-strip-earnings-meta">Acumulado no período</p>
        </div>
        <p class="${earningsClass}">${earnings >= 0 ? '+' : '−'}${fmt(Math.abs(earnings))}</p>
      </article>`;
    const count = document.getElementById('pocketCount');
    if (count) count.textContent = `${pockets.length} ${pockets.length === 1 ? 'caixinha' : 'caixinhas'}`;
  }

  let activePocketDetailId = null;
  let activePocketMovementsId = null;

  function renderPockets() {
    const container = document.getElementById('pocketGrid');
    if (!container) return;
    const listView = document.getElementById('pocketListView');
    const detailView = document.getElementById('pocketDetailView');
    const heading = document.getElementById('pocketsHeader');
    const overview = document.getElementById('pocketsOverview');
    const count = document.getElementById('pocketCount');
    if (count) count.textContent = `${pockets.length} ${pockets.length === 1 ? 'caixinha' : 'caixinhas'}`;
    const movementsView = document.getElementById('pocketMovementsView');
    const selected = activePocketDetailId && pockets.find(p => p.id === activePocketDetailId);
    const movementsSelected = activePocketMovementsId && pockets.find(p => p.id === activePocketMovementsId);
    if (selected) {
      document.body.classList.add('pocket-detail-open');
      document.body.classList.toggle('pocket-movements-open', !!movementsSelected);
      if (listView) listView.hidden = true;
      if (heading) heading.hidden = true;
      if (overview) overview.hidden = true;
      if (detailView) detailView.hidden = !!movementsSelected;
      if (movementsView) movementsView.hidden = !movementsSelected;
      if (movementsSelected) renderPocketMovements(movementsSelected);
      else renderPocketDetail(selected);
      return;
    }
    document.body.classList.remove('pocket-detail-open');
    document.body.classList.remove('pocket-movements-open');
    activePocketDetailId = null;
    activePocketMovementsId = null;
    if (movementsView) movementsView.hidden = true;
    if (listView) listView.hidden = false;
    if (heading) heading.hidden = false;
    if (overview) overview.hidden = false;
    if (detailView) detailView.hidden = true;
    if (!pockets.length) {
      container.innerHTML = `<div class="empty pockets-empty" style="grid-column:1/-1;">
        <span class="pockets-empty-icon"><i class="fi fi-rr-piggy-bank" aria-hidden="true"></i></span>
        <strong>Nenhuma caixinha cadastrada</strong>
        <span>Comece criando uma caixinha para separar dinheiro por objetivo.</span>
        <button type="button" class="primary pockets-empty-cta" onclick="document.getElementById('fabAdd')?.click()">Criar caixinha</button>
      </div>`;
      return;
    }
    container.innerHTML = pockets.map((p,index) => {
      const current = pocketCurrentBalance(p);
      const goalAmount = Number(p.goalAmount)||0;
      const percent = goalAmount > 0 ? Math.min(100,Math.max(0,current/goalAmount*100)) : null;
      const goal = goalAmount > 0 ? `<div class="pockets-compact-goal"><span class="pockets-compact-track"><i style="width:${percent.toFixed(2)}%"></i></span><span>${percent.toFixed(0).replace('.',',')}% da meta</span></div>` : '';
      return `<article class="pockets-item" data-item-id="${escapeHTML(String(p.id))}" tabindex="0" title="Segure para mover; teclado: Alt+↑/↓">
        <div class="pockets-item-heading">
          <span class="pockets-item-icon" aria-hidden="true"><i class="fi fi-rr-piggy-bank"></i></span>
          <h4>${escapeHTML(p.name)}</h4>
          <span class="pockets-item-menu">
            <button type="button" class="action-btn icon-button edit" onclick="editPocket('${p.id}')" aria-label="Editar caixinha" title="Editar"></button>
            <button type="button" class="action-btn icon-button delete" onclick="deletePocket('${p.id}')" aria-label="Excluir caixinha" title="Excluir"></button>
          </span>
        </div>
        <strong class="pockets-item-balance">${fmt(current)}</strong>${goal}
        <div class="pockets-item-actions">
          <span class="pockets-drag-hint"><i class="fi fi-rr-grip-dots-vertical" aria-hidden="true"></i> Segure para mover</span>
          <button type="button" class="pockets-detail-link" onclick="openPocketDetail('${p.id}')">Ver caixinha <span class="pockets-detail-chevron" aria-hidden="true"></span></button>
        </div>
      </article>`;
    }).join('');
    setupDisplayCardDrag(container,'pockets');
    container.onclick = (event) => {
      if (container.dataset.suppressClick) return;
      if (event.target.closest('button,a,input,select,textarea,.pockets-drag-hint')) return;
      const card = event.target.closest('.pockets-item');
      if (card?.dataset.itemId) window.openPocketDetail(card.dataset.itemId);
    };
    container.onkeydown = (event) => {
      if (!event.altKey || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      const card = event.target.closest('.pockets-item');
      if (!card?.dataset.itemId) return;
      event.preventDefault();
      window.movePocket(card.dataset.itemId, event.key === 'ArrowUp' ? -1 : 1);
    };
  }

  function renderPocketDetail(pocket) {
    const host = document.getElementById('pocketDetailView');
    if (!host || !pocket) return;
    const current = pocketCurrentBalance(pocket);
    const goalAmount = Number(pocket.goalAmount)||0;
    const percent = goalAmount > 0 ? Math.min(100,Math.max(0,current/goalAmount*100)) : null;
    const bank = banks.find(b => b.id === pocket.sourceBankId);
    const moves = yieldsLog.filter(y => y && y.targetType === 'pocket' && y.targetId === pocket.id).slice().sort((a,b) => String(b.date||b.createdAt||'').localeCompare(String(a.date||a.createdAt||'')) || String(b.id||'').localeCompare(String(a.id||'')));
    /* Card do detalhe lista todas as movimentações do mês atual. */
    const mesAtual = typeof currentMonthYM === 'function' ? currentMonthYM() : new Date().toISOString().slice(0, 7);
    const movesDoMes = moves.filter((y) => String(y.date || y.createdAt || '').startsWith(mesAtual));
    const received = Math.max(0,Number(pocket.initial ?? pocket.value ?? 0)||0) + moves.filter(y => y.kind === 'aporte').reduce((s,y) => s+Math.abs(Number(y.amount)||0),0);
    const earnings = moves.filter(y => (y.kind||'rendimento') === 'rendimento' && !y.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(y.desc||''))).reduce((s,y) => s+(Number(y.amount)||0),0);
    const goal = goalAmount > 0 ? `<section class="pocket-detail-goal"><div class="pocket-detail-section-head"><strong>${escapeHTML(pocket.goal||'Objetivo')}</strong><span>${percent.toFixed(0).replace('.',',')}%</span></div><div class="pocket-detail-progress-track" role="progressbar" aria-label="Progresso do objetivo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent.toFixed(0)}"><i style="width:${percent.toFixed(2)}%"></i></div><div class="pocket-detail-goal-values"><span>${fmt(current)} de ${fmt(goalAmount)}</span><span>Faltam ${fmt(Math.max(0,goalAmount-current))}</span></div></section>` : (pocket.goal ? `<p class="pocket-detail-description">${escapeHTML(pocket.goal)}</p>` : '');
    const history = movesDoMes.length ? movesDoMes.map(pocketMovementPreviewRow).join('') : '<p class="pocket-detail-empty">Nenhuma movimentação neste mês.</p>';
    host.innerHTML = `<div class="pocket-detail-top">
      <button type="button" class="pocket-back-button" onclick="closePocketDetail()"><span aria-hidden="true">‹</span> Todas as caixinhas</button>
      <div class="pocket-detail-heading"><span class="pockets-item-icon" aria-hidden="true"><i class="fi fi-rr-piggy-bank"></i></span><div><h3>${escapeHTML(pocket.name)}</h3><p>${bank?'Banco de origem: '+escapeHTML(bank.name):'Banco de origem não definido'}</p></div>
      <div class="pocket-detail-manage"><button type="button" class="action-btn icon-button edit" onclick="editPocket('${pocket.id}')" aria-label="Editar caixinha" title="Editar"></button><button type="button" class="action-btn icon-button delete" onclick="deletePocket('${pocket.id}')" aria-label="Excluir caixinha" title="Excluir"></button></div></div>
    </div>
    <section class="pocket-detail-balance"><span>Saldo atual</span><strong>${fmt(current)}</strong>${goal}
      <div class="pocket-detail-stats"><div><small>Total recebido</small><strong>${fmt(received)}</strong></div><div><small>Rendimento acumulado</small><strong>${fmt(earnings)}</strong></div></div>
    </section>
    <div class="pocket-detail-operations">
      <div class="pocket-detail-section-head pocket-detail-operations-heading"><h4>Operações</h4><span>Gerenciar saldo</span></div>
      <section class="pocket-detail-actions" aria-label="Ações da caixinha">
      <button type="button" class="pocket-operation-button" onclick="openPocketMovementModal('aporte','${pocket.id}')"><i class="fi fi-rr-inbox-in" aria-hidden="true"></i> Depositar</button>
      <button type="button" class="pocket-operation-button" onclick="openPocketMovementModal('resgate','${pocket.id}')"><i class="fi fi-rr-inbox-out" aria-hidden="true"></i> Retirar</button>
      <button type="button" class="pocket-operation-button" onclick="openPocketMovementModal('rendimento','${pocket.id}')"><i class="fi fi-rr-chart-line-up" aria-hidden="true"></i> Rendimento</button>
      <button type="button" class="pocket-operation-button" onclick="openPocketReconcileModal('${pocket.id}')"><i class="fi fi-rr-refresh" aria-hidden="true"></i> Conciliar</button>
      </section>
    </div>
    <section class="pocket-detail-history"><div class="pocket-detail-section-head"><h4>Movimentações</h4><button type="button" class="pockets-detail-link" onclick="openPocketMovements('${pocket.id}')">${moves.length} registro(s) <span class="pockets-detail-chevron" aria-hidden="true"></span></button></div><div class="pocket-detail-movement-list pocket-movement-preview-list">${history}</div></section>`;
  }

  function pocketMovementDate(y) {
    const raw = String((y && (y.date || y.createdAt)) || '').slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw.split('-').reverse().join('/') : 'Sem data';
  }

  function pocketMovementPreviewRow(y) {
    const kind = y.kind || 'rendimento';
    const amount = Number(y.amount) || 0;
    const negative = kind === 'resgate' || amount < 0;
    return '<article class="pocket-movement-preview">' +
      '<span class="pocket-movement-preview-copy"><strong>' + escapeHTML(y.desc || movementKindLabel(kind)) + '</strong><small>' + escapeHTML(pocketMovementDate(y)) + '</small></span>' +
      '<strong class="pocket-movement-amount ' + (negative ? 'is-negative' : 'is-positive') + '">' + (negative ? '−' : '+') + fmtPrecise(Math.abs(amount)) + '</strong>' +
    '</article>';
  }

  function pocketMovementFullRow(y) {
    const kind = y.kind || 'rendimento';
    const amount = Number(y.amount) || 0;
    const negative = kind === 'resgate' || amount < 0;
    return `<article class="pocket-detail-movement">
      <span class="pocket-movement-mark ${negative?'is-negative':''}" aria-hidden="true"><i class="fi ${negative?'fi-rr-arrow-up-right':'fi-rr-arrow-down-left'}"></i></span>
      <span class="pocket-movement-copy"><strong>${movementKindLabel(kind)}</strong><small>${escapeHTML(y.desc||'Sem descrição')} · ${escapeHTML(pocketMovementDate(y))}</small></span>
      <strong class="pocket-movement-amount ${negative?'is-negative':'is-positive'}">${negative?'−':'+'}${fmt(Math.abs(amount))}</strong>
      <span class="pocket-movement-actions"><button type="button" class="action-btn icon-button edit" onclick="editYield('${escapeHTML(String(y.id))}')" aria-label="Editar movimentação" title="Editar"></button><button type="button" class="action-btn icon-button delete" onclick="deleteYield('${escapeHTML(String(y.id))}')" aria-label="Excluir movimentação" title="Excluir"></button></span>
    </article>`;
  }

  function renderPocketMovements(pocket) {
    const host = document.getElementById('pocketMovementsList');
    if (!host || !pocket) return;
    const moves = yieldsLog
      .filter(y => y && y.targetType === 'pocket' && y.targetId === pocket.id && periodMatchesMovement(y))
      .slice()
      .sort((a, b) => String(b.date||b.createdAt||'').localeCompare(String(a.date||a.createdAt||'')) || String(b.id||'').localeCompare(String(a.id||'')));
    const count = document.getElementById('pocketMovementsCount');
    if (count) count.textContent = moves.length + (moves.length === 1 ? ' registro' : ' registros');
    host.innerHTML = moves.length ? moves.map(pocketMovementFullRow).join('') : '<p class="pocket-detail-empty">Nenhuma movimentação no período selecionado.</p>';
  }

  window.openPocketMovements = function(id) {
    if (!pockets.some(p => p.id === id)) return;
    activePocketMovementsId = id;
    renderPockets();
    placePeriodSelector('#pocketMovementsPeriodHost');
    document.querySelector('#pocketMovementsView .pocket-back-button')?.focus();
  };

  window.closePocketMovements = function() {
    activePocketMovementsId = null;
    document.body.classList.remove('pocket-movements-open');
    renderPockets();
    placePeriodSelector('#viewPockets .pockets-header-title-row');
    document.querySelector('#pocketDetailView .pocket-back-button')?.focus();
  };

  window.openPocketDetail = function(id) {
    if (!pockets.some(p => p.id === id)) return;
    activePocketDetailId=id;
    activePocketMovementsId=null;
    renderPockets();
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    document.getElementById('pocketDetailView')?.scrollIntoView({block:'start',behavior});
  };

  window.closePocketDetail = function() {
    activePocketDetailId = null;
    activePocketMovementsId = null;
    document.body.classList.remove('pocket-detail-open');
    document.body.classList.remove('pocket-movements-open');
    renderPockets();
    placePeriodSelector('#viewPockets .pockets-header-title-row');
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    (document.getElementById('pocketsHeader') || document.getElementById('viewPockets'))?.scrollIntoView({block:'start',behavior});
  };
