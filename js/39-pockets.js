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
    strip.innerHTML = `
      <article class="balance-card total pockets-total-card">
        <div class="balance-card-head">
          <span class="label">Total em caixinhas</span>
          <span class="balance-symbol" aria-hidden="true"><i class="fi fi-rr-piggy-bank" aria-hidden="true"></i></span>
        </div>
        <span class="amount">${fmt(total)}</span>
      </article>
      <article class="pockets-metric">
        <span class="pockets-metric-icon" aria-hidden="true"><i class="fi fi-rr-arrow-down-left" aria-hidden="true"></i></span>
        <span class="pockets-metric-label">Total guardado</span>
        <strong class="pockets-metric-value">${fmt(saved)}</strong>
      </article>
      <article class="pockets-metric">
        <span class="pockets-metric-icon" aria-hidden="true"><i class="fi fi-rr-chart-line-up" aria-hidden="true"></i></span>
        <span class="pockets-metric-label">Rendimento no período</span>
        <strong class="pockets-metric-value">${fmt(earningsPeriod)}</strong>
      </article>`;
    const count = document.getElementById('pocketCount');
    if (count) count.textContent = `${pockets.length} ${pockets.length === 1 ? 'caixinha' : 'caixinhas'}`;
  }

  let activePocketDetailId = null;
  let activePocketMovementsId = null;

  function renderPocketDetail(pocket) {
    const container = document.getElementById('pocketGrid');
    if (!container) return;
    const listView = document.getElementById('pocketListView');
    const detailView = document.getElementById('pocketDetailView');
    const heading = document.getElementById('pocketsHeader');
    const overview = document.getElementById('pocketsOverview');
    const count = document.getElementById('pocketCount');
    if (count) count.textContent = `${pockets.length} ${pockets.length === 1 ? 'caixinha' : 'caixinhas'}`;
    const movementsView = document.getElementById('pocketMovementsView');
    if (listView) listView.hidden = true;
    if (heading) heading.hidden = true;
    if (overview) overview.hidden = true;
    if (detailView) detailView.hidden = false;
    if (movementsView) {
      movementsView.hidden = false;
      // Conecta a barra de período universal às movimentações da caixinha
      placePeriodSelector('#pocketMovementsPeriodHost');
    }
    // Sempre renderiza as movimentações do bolso ativo
    if (pocket && pocket.id) renderPocketMovements(pocket);
  }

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

    // 1. Always render the pocket cards grid
    if (container) {
      container.innerHTML = pockets.map((p, index) => `
        <article class="pocket-card" onclick="openPocketDetail('${p.id}')">
          <div class="pocket-card-head">
            <span class="pocket-card-name">${escapeHTML(p.name || 'Sem nome')}</span>
            <span class="pocket-card-amount">${fmt(p.current || 0)}</span>
          </div>
          <div class="pocket-card-progress">
            <div class="pocket-card-progress-bar">
              <div class="pocket-card-progress-fill" style="width:${p.current && p.goalAmount ? (p.current / p.goalAmount * 100) : 0}%;"></div>
            </div>
            <span class="pocket-card-goal">${fmt(p.goalAmount || 0)}</span>
          </div>
        </article>`).join('');
    }

    // 2. UI state management
    if (selected) {
      document.body.classList.add('pocket-detail-open');
      // Sempre mostra as movimentações — remove o toggle anterior
      if (listView) listView.hidden = true;
      if (heading) heading.hidden = true;
      if (overview) overview.hidden = true;
      if (detailView) detailView.hidden = false;
      if (movementsView) {
        movementsView.hidden = false;
        // Conecta a barra de período universal às movimentações da caixinha
        placePeriodSelector('#pocketMovementsPeriodHost');
      }
      // Sempre renderiza as movimentações do bolso ativo
      if (movementsSelected) renderPocketMovements(movementsSelected);
      else renderPocketDetail(selected);
      return;
    }
    document.body.classList.remove('pocket-detail-open');
    activePocketDetailId = null;
    activePocketMovementsId = null;
    if (listView) listView.hidden = false;
    if (heading) heading.hidden = false;
    if (overview) overview.hidden = false;
    if (detailView) detailView.hidden = true;
    if (movementsView) movementsView.hidden = true;
  }

  function openPocketDetail(id) {
    const pocket = pockets.find(p => p.id === id);
    if (!pocket) return;
    activePocketDetailId = id;
    renderPockets();
    placePeriodSelector('#pocketMovementsPeriodHost');
  }

  function closePocketDetail() {
    activePocketDetailId = null;
    renderPockets();
  }

  function openPocketMovements(id) {
    activePocketMovementsId = id;
    renderPockets();
    placePeriodSelector('#pocketMovementsPeriodHost');
    document.body.classList.add('pocket-movements-open');
  }

  function closePocketMovements() {
    activePocketMovementsId = null;
    document.body.classList.remove('pocket-movements-open');
    renderPockets();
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
    placePeriodSelector('#pocketMovementsPeriodHost');
  };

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

  function pocketMovementFullRow(y) {
    const date = y.date ? new Date(y.date) : new Date(y.createdAt);
    const formattedDate = date ? date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }) : '';
    const amount = Number(y.amount || 0);
    const kind = y.kind || '';
    const typeClass = kind === 'rendimento' ? 'pocket-movement-type-rendimento' : 'pocket-movement-type';
    return `<article class="pocket-movement-row ${typeClass}" aria-label="Movimentação ${y.id}">
      <span class="pocket-movement-date">${formattedDate}</span>
      <span class="pocket-movement-desc">${escapeHTML(y.desc || '')}</span>
      <span class="pocket-movement-amount">${fmt(amount)}</span>
    </article>`;
  }

  function periodMatchesMovement(y) {
    const periodInput = document.getElementById('periodMonthInput');
    if (!periodInput) return true;
    const selectedMonth = periodInput.value;
    if (!selectedMonth) return true;
    const yMonth = y.date ? y.date.slice(0, 7) : '';
    return yMonth === selectedMonth;
  }