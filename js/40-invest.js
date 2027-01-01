/* LIVRO-CAIXA · js/40-invest.js — investimentos: detalhe, workspace, rendimentos e gráficos (DOM + estado global). */

  function updateFixedIncomeFormCurrent() {
    const currentInput = document.getElementById('iValorAtualSimples');
    if (!currentInput) return;
    const item = editingInvestId ? investments.find(x => x.id === editingInvestId) : null;
    const initial = readMoneyInput('iValorSimples');
    const movements = item ? fixedIncomeMovementTotal(item) : 0;
    setMoneyInput('iValorAtualSimples', Math.max(0, initial + movements));
  }
  // crypto helpers (SATS_PER_BTC/isCryptoType/crypto*): definidos canonicamente em js/11-domain.js

  function formatMovementPeriod(y) {
    return (y.date || '').split('-').reverse().join('/');
  }

  function movementKindLabel(kind) {
    if (kind === 'aporte') return 'Aporte';
    if (kind === 'resgate') return 'Resgate';
    return 'Rendimento';
  }


  function formatQuoteUpdatedAt(value) {
    if (!value) return 'sem atualização registrada';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'atualização registrada' : date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  }

  function movementHistoryRows(targetType, targetId) {
    const item = (targetType === 'invest' ? investments : pockets).find(x => x.id === targetId);
    // Calcula o saldo auditável usando TODO o histórico e só depois aplica o período visualizado.
    // Assim, um lançamento de agosto continua mostrando corretamente o saldo anterior,
    // mesmo quando julho ou meses anteriores estiverem ocultos pela interface.
    const allItems = yieldsLog.filter(y => y.targetType === targetType && y.targetId === targetId)
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id || '').localeCompare(String(b.id || '')));
    const isCryptoTarget = !!(item && targetType === 'invest' && isCryptoType(item.type));
    let running = isCryptoTarget ? cryptoInitialUnits(item) : (item && targetType === 'invest' ? fixedIncomeInitialValue(item) : Number(item?.initial ?? item?.value ?? 0) || 0);
    const rows = [];
    allItems.forEach(y => {
      const before = running;
      /* Movimentação cripto sem 'units' não tem variação conhecida em unidades:
         somar movementDelta(y) aqui misturaria reais no saldo auditável.
         O registro continua listado, apenas sem alterar o saldo. */
      const delta = !isCryptoTarget ? movementDelta(y) : (y.units != null ? (y.kind === 'resgate' ? -1 : 1) * Number(y.units || 0) : 0);
      running += delta;
      if (periodMatchesMovement(y)) rows.push({ y, before, delta, after: running, item, isCrypto: isCryptoTarget });
    });
    return rows;
  }
  function yieldHistoryHTML(targetType, targetId) {
    const rowsData = movementHistoryRows(targetType, targetId);
    if (rowsData.length === 0) return '';
    const rows = rowsData.slice().reverse().map(({ y, before, delta, after, item, isCrypto }) => {
      const kind = y.kind || 'rendimento';
      const positive = kind !== 'resgate';
      const sign = positive ? '+' : '−';
      const label = movementKindLabel(kind);
      let description = String(y.desc || '').trim();
      const duplicateLabel = new RegExp(`^${label}\\s*[-–—:]?\\s*`, 'i');
      description = description.replace(duplicateLabel, '');
      const hasUnits = !!(isCrypto && y.units != null);
      /* Unidade conhecida: quantidade + valor aproximado. Sem unidade (registro
         legado) só há o valor a mostrar — o saldo auditável segue em unidades. */
      const valueLabel = hasUnits
        ? `${sign}${formatCryptoUnits(item.type, Math.abs(y.units), item.name)} · ≈ ${fmtPrecise(Math.abs(y.amount || 0))}`
        : `${sign}${fmtPrecise(Math.abs(y.amount || 0))}`;
      const beforeLabel = isCrypto ? formatCryptoUnits(item.type, before, item.name) : fmtPrecise(before);
      const deltaLabel = isCrypto ? `${sign}${formatCryptoUnits(item.type, Math.abs(delta), item.name)}` : `${sign}${fmtPrecise(Math.abs(delta))}`;
      const afterLabel = isCrypto ? formatCryptoUnits(item.type, after, item.name) : fmtPrecise(after);
      return `<article class="yield-row">
        <div class="history-main">
          <div class="history-head"><strong class="history-date">${escapeHTML(formatMovementPeriod(y))}</strong><span class="history-kind ${positive ? '' : 'negative'}">${escapeHTML(label)}</span></div>
          ${description ? `<div class="history-description">${escapeHTML(description)}</div>` : ''}
          <div class="history-value ${positive ? 'positive' : 'negative'}">${valueLabel}${y.price ? `<span class="history-quote">Cotação ${fmt(y.price)}</span>` : ''}</div>
          <div class="history-audit"><span><small>Saldo anterior</small><strong>${beforeLabel}</strong></span><span><small>Alteração</small><strong>${deltaLabel}</strong></span><span><small>Saldo posterior</small><strong>${afterLabel}</strong></span></div>
        </div>
        <div class="yield-actions"><button type="button" class="action-btn icon-button edit" onclick="editYield('${y.id}')" aria-label="Editar movimentação" title="Editar movimentação"></button><button type="button" class="action-btn icon-button delete" onclick="deleteYield('${y.id}')" aria-label="Excluir movimentação" title="Excluir movimentação"></button></div>
      </article>`;
    }).join('');
    return `<details class="yield-history"><summary><i class="fi fi-rr-clipboard-list" aria-hidden="true"></i> Histórico auditável (${rowsData.length})</summary><div class="yield-history-list">${rows}</div></details>`;
  }

  function rentabilityHTML(targetType, targetId, currentValue) {
    const items = yieldsLog.filter(y => y.targetType === targetType && y.targetId === targetId && periodMatchesMovement(y) && (y.kind || 'rendimento') === 'rendimento' && !y.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(y.desc || '')));
    if (items.length === 0) return '';
    const totalYield = items.reduce((s, y) => s + y.amount, 0);
    const sign = totalYield >= 0 ? '+' : '';
    if (targetType === 'pocket') {
      return `<span class="rentability-inline">${sign}${fmt(totalYield)} (Rendimento)</span>`;
    }
    const baseValue = currentValue - totalYield;
    const firstDate = items.map(y => y.date).sort()[0];
    const days = Math.max(1, Math.round((new Date(todayISO()) - new Date(firstDate)) / 86400000));
    const monthly = totalYield / (days / 30);
    const pct = baseValue > 0 ? (totalYield / baseValue * 100) : null;
    return `<div class="rentability-box">
      <span><i class="fi fi-rr-financial-health" aria-hidden="true"></i> Rendimento total: <strong class="${totalYield >= 0 ? 'yield-pos' : 'yield-neg'}">${fmt(totalYield)}</strong>${pct !== null ? ` (${pct.toFixed(2)}%)` : ''}</span>
      <span>Média: ${fmt(monthly)}/mês · desde ${firstDate.split('-').reverse().join('/')}</span>
    </div>`;
  }

  /* P2.6 — UI de histórico de cotações removida; priceHistory/upsertPriceHistory permanecem para cálculos */


  let priceChartInstances = {};


  function renderPriceCharts() {
    // P2.6: gráficos de cotação não são mais exibidos na interface de Investimentos.
    Object.keys(priceChartInstances).forEach(id => {
      try { priceChartInstances[id]?.destroy?.(); } catch (err) {}
      delete priceChartInstances[id];
    });
  }

  /* Dedupe: logInfo/logWarn gravam no Firestore, então cada render não pode
     reemitir o mesmo aviso. Limpa sozinho quando a contagem volta a zero. */
  let unitsWarningLogged = new Set();

  function investmentTypeIcon(type) {
    const t = String(type || '').toLowerCase();
    if (/cripto|bitcoin|stable|eth|sol|usdt|usdc|coin/.test(t)) return 'fi-rr-coins';
    if (/tesouro/.test(t)) return 'fi-rr-bank';
    if (/fii|im[oó]vel|fundo imobili[aá]rio/.test(t)) return 'fi-rr-building';
    if (/etf|[ií]ndice/.test(t)) return 'fi-rr-chart-pie';
    if (/renda fixa|cdb|lci|lca|deb[eê]nture|previd[eê]ncia/.test(t)) return 'fi-rr-chart-line-up';
    if (/a[cç][aã]o|stock/.test(t)) return 'fi-rr-chart-line-up';
    return 'fi-rr-chat-arrow-grow';
  }

  function investmentDisplayValueFor(inv) {
    if (inv.type === 'Renda Fixa') return fixedIncomeCurrentValue(inv);
    const v = Number(inv.value);
    if (Number.isFinite(v) && v > 0) return v;
    return cryptoValueFromUnits(inv.type, cryptoCurrentUnits(inv), inv.price || 0);
  }

  function investmentsGroupYieldTotal(list) {
    let totalYield = 0;
    (list || []).forEach(inv => {
      yieldsLog.filter(y => y.targetType === 'invest' && y.targetId === inv.id && periodMatchesMovement(y) && (y.kind || 'rendimento') === 'rendimento')
        .forEach(y => { totalYield += Number(y.amount) || 0; });
    });
    return totalYield;
  }

  function buildInvestmentCardsHTML(list) {
    return (list || []).map(inv => {
      const displayVal = investmentDisplayValueFor(inv);
      const missingUnits = isCryptoType(inv.type) ? cryptoMissingUnitsCount(inv) : 0;
      if (missingUnits > 0) {
        if (!unitsWarningLogged.has(inv.id)) {
          unitsWarningLogged.add(inv.id);
        }
      } else {
        unitsWarningLogged.delete(inv.id);
      }
      const typeShort = ({
        'Stablecoin':'STABLE', 'Bitcoin':'BTC', 'Criptomoeda':'CRIPTO', 'Ações':'AÇÕES',
        'Renda Fixa':'RF', 'FII':'FII', 'ETF':'ETF', 'Tesouro':'TESOURO'
      })[inv.type] || String(inv.type || '').slice(0, 10);
      return [
        '      <article class="invest-box asset-card" data-item-id="' + inv.id + '">',
        '        <div class="asset-card-head">',
        '          <div class="asset-card-title">',
        '            <div class="asset-card-name-row">',
        '              <strong class="asset-card-name">' + escapeHTML(inv.alias || inv.name) + '</strong>',
        '              <span class="asset-card-tag">' + escapeHTML(typeShort) + '</span>',
        '            </div>',
        '            ' + (inv.alias ? '<span class="asset-card-sub">' + escapeHTML(inv.name) + '</span>' : ''),
        '          </div>',
        '        </div>',
        '        <div class="asset-card-value">' + fmt(displayVal) + '</div>',
        '        <div class="asset-card-meta">',
        '          ' + (isCryptoType(inv.type) ? '<span>Qtd: ' + formatCryptoUnits(inv.type, cryptoCurrentUnits(inv), inv.name) + '</span>' : ''),
        '          ' + (isCryptoType(inv.type) ? '<span>' + fmt(inv.price || 0) + ' · ' + (inv.quoteSource === 'api' ? 'Auto' : 'Manual') + ' · ' + formatQuoteUpdatedAt(inv.lastQuoteAt) + '</span>' : ''),
        '          ' + (missingUnits > 0 ? '<span class="asset-card-units-warning">' + missingUnits + ' ' + (missingUnits === 1 ? 'movimentação' : 'movimentações') + ' sem quantidade não ' + (missingUnits === 1 ? 'entra' : 'entram') + ' no saldo</span>' : ''),
        '          ' + (inv.institution ? '<span>' + escapeHTML(inv.institution) + (inv.rate ? ' · ' + escapeHTML(inv.rate) : '') + '</span>' : ''),
        '          ' + investmentReferenceHTML(inv),
        '          ' + (inv.dueDate ? '<span>Venc.: ' + inv.dueDate.split('-').reverse().join('/') + '</span>' : ''),
        '        </div>',
        '        ' + rentabilityHTML('invest', inv.id, displayVal),
                '<div class="asset-card-actions item-action-row">',
        '          <button type="button" class="action-btn asset-open-detail" data-investment-open="' + escapeHTML(String(inv.id)) + '" aria-label="Abrir detalhes do investimento" title="Detalhes"><i class="fi fi-rr-angle-small-right" aria-hidden="true"></i></button>',
        '          <button type="button" class="action-btn" onclick="openInvestmentMovementModal(' + "'" + 'aporte' + "'" + ',' + "'" + inv.id + "'" + ')" aria-label="Aportar" title="Aportar"><i class="fi fi-rr-inbox-in" aria-hidden="true"></i></button>',
        '          <button type="button" class="action-btn" onclick="openInvestmentMovementModal(' + "'" + 'resgate' + "'" + ',' + "'" + inv.id + "'" + ')" aria-label="Resgatar" title="Resgatar"><i class="fi fi-rr-inbox-out" aria-hidden="true"></i></button>',
        '          <button type="button" class="action-btn reconcile-btn" onclick="openCryptoReconcileModal(' + "'" + inv.id + "'" + ')" aria-label="Conciliar saldo"><i class="fi fi-rr-money-bill-wave" aria-hidden="true"></i></button>',
        '          <button type="button" class="action-btn icon-button edit" onclick="editInvest(' + "'" + inv.id + "'" + ')" aria-label="Editar"></button>',
        '          <button type="button" class="action-btn icon-button delete" onclick="deleteInvest(' + "'" + inv.id + "'" + ')" aria-label="Excluir"></button>',
        '        </div>',
        '      </article>',
        ''
      ].join('\n');
    }).join('');
  }

  let activeInvestmentDetailId = null;
  function renderInvestmentDetail(investment) {
    const host = document.getElementById('investDetailView');
    if (!host || !investment) return;
    const balance = investmentDisplayValueFor(investment);
    const moves = yieldsLog.filter(move => move && move.targetType === 'invest' && String(move.targetId) === String(investment.id)).slice().sort((a,b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')) || String(b.id || '').localeCompare(String(a.id || '')));
    const earnings = moves.filter(move => (move.kind || 'rendimento') === 'rendimento' && !move.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(move.desc || ''))).reduce((sum,move) => sum + (Number(move.amount) || 0),0);
    const history = moves.length ? moves.map(move => {
      const kind = move.kind || 'rendimento';
      const amount = Number(move.amount) || 0;
      const negative = kind === 'resgate' || amount < 0;
      const label = movementKindLabel(kind);
      const date = investmentWorkspaceDate(move.date || move.createdAt);
      return '<article class="pocket-detail-movement">' +
        '<span class="pocket-movement-mark ' + (negative ? 'is-negative' : '') + '" aria-hidden="true"><i class="fi ' + (negative ? 'fi-rr-arrow-up-right' : 'fi-rr-arrow-down-left') + '"></i></span>' +
        '<span class="pocket-movement-copy"><strong>' + escapeHTML(label) + '</strong><small>' + escapeHTML(move.desc || 'Sem descrição') + ' · ' + escapeHTML(date) + (move.units != null ? ' · ' + formatCryptoUnits(investment.type, move.units, investment.name) : '') + '</small></span>' +
        '<strong class="pocket-movement-amount ' + (negative ? 'is-negative' : 'is-positive') + '">' + (negative ? '−' : '+') + fmtPrecise(Math.abs(amount)) + '</strong>' +
        '<span class="pocket-movement-actions"><button type="button" class="action-btn icon-button edit" onclick="editYield(\'' + escapeHTML(String(move.id)) + '\')" aria-label="Editar movimentação" title="Editar"></button><button type="button" class="action-btn icon-button delete" onclick="deleteYield(\'' + escapeHTML(String(move.id)) + '\')" aria-label="Excluir movimentação" title="Excluir"></button></span>' +
      '</article>';
    }).join('') : '<p class="pocket-detail-empty">Nenhuma movimentação registrada neste ativo.</p>';
    const due = investment.dueDate ? investmentWorkspaceDate(investment.dueDate) : 'Não informado';
    host.innerHTML = '<div class="pocket-detail-top"><button type="button" class="pocket-back-button" onclick="closeInvestmentDetail()"><span aria-hidden="true">‹</span> Minha carteira</button><div class="pocket-detail-heading"><span class="pockets-item-icon" aria-hidden="true"><i class="fi fi-rr-chart-histogram"></i></span><div><h3>' + escapeHTML(investment.alias || investment.name || 'Investimento') + '</h3><p>' + escapeHTML([investment.institution,investment.type].filter(Boolean).join(' · ') || 'Instituição não informada') + '</p></div><div class="pocket-detail-manage"><button type="button" class="action-btn icon-button edit" onclick="editInvest(\'' + escapeHTML(String(investment.id)) + '\')" aria-label="Editar investimento"></button><button type="button" class="action-btn icon-button delete" onclick="deleteInvest(\'' + escapeHTML(String(investment.id)) + '\')" aria-label="Excluir investimento"></button></div></div></div>' +
      '<section class="pocket-detail-balance invest-detail-balance"><span>Saldo atual</span><strong>' + fmt(balance) + '</strong><div class="pocket-detail-stats"><div><small>Rendimento acumulado</small><strong>' + fmt(earnings) + '</strong></div><div><small>Vencimento</small><strong>' + due + '</strong></div></div></section>' +
      '<section class="pocket-detail-history"><div class="pocket-detail-section-head"><h4>Movimentações</h4><span>' + moves.length + ' registro(s)</span></div><div class="pocket-detail-movement-list">' +
        history +
      '</div></section>';
  }
  window.openInvestmentDetail = function(id) {
    if (!investments.some(item => String(item.id) === String(id))) return;
    activeInvestmentDetailId = id; renderInvestments();
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    document.getElementById('investDetailView')?.scrollIntoView({block:'start',behavior});
    document.querySelector('#investDetailView .pocket-back-button')?.focus();
  };
  window.closeInvestmentDetail = function() {
    const id = activeInvestmentDetailId; activeInvestmentDetailId = null; renderInvestments();
    if (id) document.querySelector('#investGrid [data-investment-open="' + CSS.escape(String(id)) + '"]')?.focus();
  };

  window.closeInvestWallet = function() {
    investmentWorkspaceSection = 'overview';
    renderInvestments();
  };

  let investmentWorkspaceSection = 'overview';
  let investmentWorkspaceQuery = '';
  let investmentWorkspaceType = 'all';
  let investmentWorkspaceSort = 'value';
  let investmentActivitiesExpanded = false;

  function investmentWorkspaceDate(value) {
    const raw = String(value || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return 'Data não informada';
    return raw.split('-').reverse().join('/');
  }

  function renderInvestmentWorkspaceContent() {
    const periodInvestmentMoves = yieldsLog.filter(move => move && move.targetType === 'invest' && periodMatchesMovement(move));
    const yieldTotal = periodInvestmentMoves.filter(move => (move.kind || 'rendimento') === 'rendimento' && !move.isReconciliationAdjustment && !/^Ajuste de conciliação/.test(String(move.desc || ''))).reduce((sum, move) => sum + (Number(move.amount) || 0), 0);
    const upcoming = investments
      .filter(inv => /^\d{4}-\d{2}-\d{2}$/.test(String(inv.dueDate || '')))
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const metrics = document.getElementById('investWorkspaceMetrics');
    if (metrics) {
      metrics.innerHTML = [
        '<article class="invest-workspace-metric"><span>Rendimentos no período</span><strong class="' + (yieldTotal >= 0 ? 'positive' : 'negative') + '">' + (yieldTotal > 0 ? '+' : '') + fmt(yieldTotal) + '</strong></article>',
        '<article class="invest-workspace-metric"><span>Ativos cadastrados</span><strong>' + investments.length + '</strong></article>'
      ].join('');
    }

    const navButtons = document.querySelectorAll('#viewInvest [data-invest-view]');
    navButtons.forEach(button => {
      const active = button.getAttribute('data-invest-view') === investmentWorkspaceSection;
      if (button.closest('.invest-workspace-nav')) {
        button.classList.toggle('is-active', active);
        if (active) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      }
    });
    document.querySelectorAll('#viewInvest [data-invest-panel]').forEach(panel => {
      panel.hidden = panel.getAttribute('data-invest-panel') !== investmentWorkspaceSection;
    });
    document.body.classList.toggle('invest-wallet-open', investmentWorkspaceSection === 'wallet');

    const search = document.getElementById('investWorkspaceSearch');
    if (search && search.value !== investmentWorkspaceQuery) search.value = investmentWorkspaceQuery;
    const typeSelect = document.getElementById('investWorkspaceType');
    const filterType = document.getElementById('investFilterType');
    const sortSelect = document.getElementById('investWorkspaceSort');
    if (sortSelect) sortSelect.value = investmentWorkspaceSort;
    const types = Array.from(new Set(investments.map(inv => String(inv.type || 'Outros')).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const typeOptions = '<option value="all">Todos os tipos</option>' + types.map(type => '<option value="' + escapeHTML(type) + '">' + escapeHTML(type) + '</option>').join('');
    for (const select of [typeSelect, filterType]) {
      if (!select) continue;
      select.innerHTML = typeOptions;
      select.value = types.includes(investmentWorkspaceType) ? investmentWorkspaceType : 'all';
    }
    investmentWorkspaceType = typeSelect?.value || filterType?.value || 'all';

    const activityHost = document.getElementById('investActivityList');
    if (activityHost) {
      const assetNames = new Map(investments.map(inv => [inv.id, inv.alias || inv.name || 'Investimento']));
      const moves = periodInvestmentMoves
        .slice()
        .sort((a, b) => String(b.date || b.createdAt || '').localeCompare(String(a.date || a.createdAt || '')));
      const visibleMoves = investmentActivitiesExpanded ? moves : moves.slice(0, 5);
      activityHost.innerHTML = moves.length ? visibleMoves.map(move => {
        const kind = String(move.kind || 'rendimento');
        const labels = { aporte: 'Aporte', resgate: 'Resgate', rendimento: 'Rendimento' };
        const positive = kind !== 'resgate';
        const amount = Math.abs(Number(move.amount) || 0);
        const name = assetNames.get(move.targetId) || 'Ativo não localizado';
        const date = investmentWorkspaceDate(move.date || move.createdAt);
        return '<article class="invest-activity-row"><span class="invest-activity-symbol ' + (positive ? 'positive' : 'negative') + '"><i class="fi ' + (kind === 'aporte' ? 'fi-rr-arrow-down-left' : kind === 'resgate' ? 'fi-rr-arrow-up-right' : 'fi-rr-chart-line-up') + '" aria-hidden="true"></i></span><span class="invest-activity-copy"><strong>' + (labels[kind] || 'Movimentação') + '</strong><small>' + escapeHTML(name) + (move.desc ? ' · ' + escapeHTML(move.desc) : '') + '</small></span><span class="invest-activity-value"><strong class="' + (positive ? 'positive' : 'negative') + '">' + (positive ? '+' : '−') + fmt(amount) + '</strong><small>' + date + '</small></span></article>';
      }).join('') + (moves.length > 5 ? '<button type="button" class="invest-activity-toggle" data-invest-activity-toggle aria-expanded="' + String(investmentActivitiesExpanded) + '">' + (investmentActivitiesExpanded ? 'Mostrar menos' : 'Ver todas as ' + moves.length + ' atividades') + '</button>' : '') : '<div class="invest-workspace-empty">Nenhuma atividade registrada no período selecionado.</div>';
    }

    const maturityHost = document.getElementById('investMaturitiesList');
    if (maturityHost) {
      maturityHost.innerHTML = upcoming.length ? upcoming.map(inv => {
        const due = new Date(String(inv.dueDate) + 'T00:00:00');
        const days = Math.ceil((due.getTime() - today.getTime()) / 86400000);
        const status = days < 0 ? 'Vencido' : days === 0 ? 'Vence hoje' : days <= 30 ? 'Próximos 30 dias' : 'Agendado';
        const statusClass = days < 0 ? 'overdue' : days <= 30 ? 'soon' : '';
        return '<article class="invest-maturity-row"><span class="invest-maturity-date">' + investmentWorkspaceDate(inv.dueDate) + '</span><span class="invest-maturity-copy"><strong>' + escapeHTML(inv.alias || inv.name || 'Investimento') + '</strong><small>' + escapeHTML(inv.institution || inv.type || 'Instituição não informada') + '</small></span><span class="invest-maturity-status ' + statusClass + '">' + status + '</span><strong class="invest-maturity-value">' + fmt(investmentDisplayValueFor(inv)) + '</strong></article>';
      }).join('') : '<div class="invest-workspace-empty">Nenhum vencimento cadastrado. Quando um ativo tiver data de vencimento, ele aparecerá aqui.</div>';
    }

    const view = document.getElementById('viewInvest');
    if (view && !view.dataset.workspaceBound) {
      view.addEventListener('click', event => {
        const activityToggle = event.target.closest('[data-invest-activity-toggle]');
        if (activityToggle) { investmentActivitiesExpanded = !investmentActivitiesExpanded; renderInvestments(); return; }
        const openTarget = event.target.closest('[data-investment-open]');
        if (openTarget) { window.openInvestmentDetail(openTarget.getAttribute('data-investment-open')); return; }
        const target = event.target.closest('[data-invest-view]');
        if (target) { investmentWorkspaceSection = target.getAttribute('data-invest-view') || 'overview'; renderInvestments(); return; }
        const grid = event.target.closest('#investGrid');
        if (grid && !grid.dataset.suppressClick && !event.target.closest('button,a,input,select,textarea,.drag-handle')) {
          const card = event.target.closest('.asset-card');
          if (card?.dataset.itemId) window.openInvestmentDetail(card.dataset.itemId);
        }
      });
      
      search?.addEventListener('input', () => {
        investmentWorkspaceQuery = search.value.trim();
        renderInvestments();
      });
      const syncType = (value) => {
        investmentWorkspaceType = value;
        if (typeSelect) typeSelect.value = value;
        if (filterType) filterType.value = value;
        renderInvestments();
      };
      typeSelect?.addEventListener('change', () => syncType(typeSelect.value));
      filterType?.addEventListener('change', () => syncType(filterType.value));
      sortSelect?.addEventListener('change', () => {
        investmentWorkspaceSort = sortSelect.value;
        renderInvestments();
      });
      const filterBtn = document.getElementById('investWorkspaceFilterBtn');
      const filterPanel = document.getElementById('investWorkspaceFilters');
      filterBtn?.addEventListener('click', () => {
        if (!filterPanel) return;
        const open = filterPanel.hidden;
        filterPanel.hidden = !open;
        filterBtn.setAttribute('aria-expanded', String(open));
      });
      document.getElementById('investFilterClear')?.addEventListener('click', () => {
        investmentWorkspaceQuery = '';
        investmentWorkspaceType = 'all';
        investmentWorkspaceSort = 'value';
        if (search) search.value = '';
        if (typeSelect) typeSelect.value = 'all';
        if (filterType) filterType.value = 'all';
        if (sortSelect) sortSelect.value = 'value';
        renderInvestments();
        filterPanel.hidden = true;
        filterBtn?.setAttribute('aria-expanded', 'false');
      });
      document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !filterPanel || filterPanel.hidden) return;
        filterPanel.hidden = true;
        filterBtn?.setAttribute('aria-expanded', 'false');
      });
      document.getElementById('btnInvestNew')?.addEventListener('click', () => document.getElementById('fabAdd')?.click());
      view.dataset.workspaceBound = '1';
    }
  }

  function filteredInvestmentWorkspaceItems() {
    const query = investmentWorkspaceQuery.toLocaleLowerCase('pt-BR');
    const filtered = investments.filter(inv => {
      const type = String(inv.type || 'Outros');
      if (investmentWorkspaceType !== 'all' && type !== investmentWorkspaceType) return false;
      if (!query) return true;
      return [inv.name, inv.alias, inv.institution, inv.type, inv.rate]
        .some(value => String(value || '').toLocaleLowerCase('pt-BR').includes(query));
    });
    return filtered.sort((a, b) => {
      if (investmentWorkspaceSort === 'name') return String(a.alias || a.name || '').localeCompare(String(b.alias || b.name || ''), 'pt-BR');
      if (investmentWorkspaceSort === 'due') return String(a.dueDate || '9999-12-31').localeCompare(String(b.dueDate || '9999-12-31'));
      return investmentDisplayValueFor(b) - investmentDisplayValueFor(a);
    });
  }

  /* Interruptor local: desliga a exibição dos cards de ativo.
     O markup, as regras de estilo e os dados permanecem preservados. */
  const INVEST_ASSET_CARDS_ENABLED = true;

  function renderInvestments() {
    applyCachedQuotesToInvestments();
    const container = document.getElementById('investGrid');
    const summary = document.getElementById('investBalanceStrip');
    const total = totalInvestBalance();
    summary.innerHTML = `<div class="balance-card total"><div class="balance-card-head"><span class="label">Total investido</span><span class="balance-symbol" aria-hidden="true">${financialIcon('growth')}</span></div><span class="amount">${fmt(total)}</span></div>`;
    const filteredInvestments = filteredInvestmentWorkspaceItems();
    const resultCount = document.getElementById('investWorkspaceResultCount');
    if (resultCount) {
      const count = filteredInvestments.length;
      resultCount.textContent = count === 1 ? '1 ativo' : count + ' ativos';
    }
    const listHeading = document.querySelector('#viewInvest .invest-list-heading');
    if (listHeading) listHeading.hidden = !INVEST_ASSET_CARDS_ENABLED;
    if (container) {
      if (!INVEST_ASSET_CARDS_ENABLED) {
        container.innerHTML = '';
      } else if (investments.length === 0) {
        container.innerHTML = `<div class="empty" style="grid-column: 1 / -1;">Nenhum ativo ou investimento cadastrado. Use “Novo ativo” para começar sua carteira.</div>`;
      } else if (!filteredInvestments.length) {
        container.innerHTML = '<div class="invest-workspace-empty">Nenhum investimento corresponde à busca ou ao filtro selecionado.</div>';
      } else {
        container.innerHTML = buildInvestmentCardsHTML(filteredInvestments);
      }
    }
    const distribution = document.getElementById('investDistribution');
    if (distribution) {
      const palette = ['#5F7A43', '#C66F50', '#40916C', '#426980', '#B89034', '#593553', '#678974', '#AC5E88'];
      const byClass = new Map();
      for (const inv of investments) {
        const label = String(inv.type || 'Outros');
        byClass.set(label, (byClass.get(label) || 0) + Math.max(0, investmentDisplayValueFor(inv)));
      }
      const items = [...byClass.entries()]
        .map(([name, value]) => ({ name, value }))
        .filter(item => item.value > 0)
        .sort((a, b) => b.value - a.value);
      const sum = items.reduce((acc, item) => acc + item.value, 0);
      if (!sum) {
        distribution.innerHTML = '<div class="invest-distribution-empty">Ainda não há saldo positivo suficiente para exibir a distribuição.</div>';
        distribution.setAttribute('aria-label', 'Distribuição por classe: sem saldo');
      } else {
        distribution.innerHTML = items.map((item, index) => {
          const pct = (item.value / sum) * 100;
          const color = palette[index % palette.length];
          return '<div class="invest-distribution-row"><span class="invest-distribution-head"><span class="invest-distribution-icon" style="color:' + color + '"><i class="fi ' + investmentTypeIcon(item.name) + '" aria-hidden="true"></i></span><strong class="invest-distribution-name">' + escapeHTML(item.name) + '</strong><span class="invest-distribution-value">' + fmt(item.value) + '</span><span class="invest-distribution-pct">' + pct.toFixed(0) + '%</span></span><span class="invest-distribution-track"><i style="width:' + pct.toFixed(2) + '%;background:' + color + '"></i></span></div>';
        }).join('');
        distribution.setAttribute('aria-label', 'Distribuição por classe: ' + items.slice(0, 6).map(item => item.name + ' ' + ((item.value / sum) * 100).toFixed(0) + '%').join(', '));
      }
    }
    const walletTopCards = document.getElementById('investWalletTopCards');
    if (walletTopCards) {
      const top = investments.slice()
        .sort((a, b) => investmentDisplayValueFor(b) - investmentDisplayValueFor(a))
        .slice(0, 3);
      walletTopCards.innerHTML = top.length
        ? top.map(inv => '<span class="invest-wallet-mini"><span class="invest-wallet-mini-icon"><i class="fi ' + investmentTypeIcon(inv.type) + '" aria-hidden="true"></i></span><span class="invest-wallet-mini-copy"><span class="invest-wallet-mini-name">' + escapeHTML(inv.alias || inv.name || 'Ativo') + '</span><span class="invest-wallet-mini-inst">' + escapeHTML(inv.institution || 'Sem instituição') + '</span></span><strong class="invest-wallet-mini-value">' + fmt(investmentDisplayValueFor(inv)) + '</strong></span>').join('')
        : '<span class="invest-wallet-mini is-empty">Sem ativos</span>';
    }
    renderPriceCharts();
    renderInvestmentWorkspaceContent();
    const mainView = document.getElementById('investMainView');
    const detailView = document.getElementById('investDetailView');
    const selectedInvestment = activeInvestmentDetailId && investments.find(item => String(item.id) === String(activeInvestmentDetailId));
    if (selectedInvestment) {
      if (mainView) mainView.hidden = true;
      if (detailView) { detailView.hidden = false; renderInvestmentDetail(selectedInvestment); }
      document.getElementById('viewInvest')?.classList.add('invest-detail-open');
      document.body.classList.add('investment-detail-open');
    } else {
      activeInvestmentDetailId = null;
      if (mainView) mainView.hidden = false;
      if (detailView) detailView.hidden = true;
      document.getElementById('viewInvest')?.classList.remove('invest-detail-open');
      document.body.classList.remove('investment-detail-open');
    }
  }

  // Caixinhas: extraído para js/39-pockets.js

